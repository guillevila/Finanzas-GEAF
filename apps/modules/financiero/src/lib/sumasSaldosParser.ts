import * as XLSX from 'xlsx';

export type BalanceLine = {
  cuenta: string;
  descripcion: string;
  debe: number;
  haber: number;
  saldo_deudor: number;
  saldo_acreedor: number;
};

export type DerivedKpis = {
  caja_disponible: number;
  deuda_bancaria_lp: number;
  deuda_bancaria_cp: number;
  deuda_bancaria: number;
  deuda_socios: number;
  deuda_financiera_neta: number;
  patrimonio_neto: number;
  activo_corriente: number;
  activo_no_corriente: number;
  activo_total: number;
  pasivo_corriente: number;
  pasivo_no_corriente: number;
  pasivo_total: number;
  fondo_maniobra: number;
};

export type BalanceParseResult = {
  lines: BalanceLine[];
  kpis: DerivedKpis;
  sheetUsed: string;
};

// ── Parseo numérico ───────────────────────────────────────────────────────────

function parseNum(v: unknown): number {
  if (typeof v === 'number') return isNaN(v) ? 0 : v;
  if (typeof v === 'string') {
    const s = v.trim().replace(/\s/g, '');
    if (!s || s === '-' || s === '—') return 0;
    if (s.includes(',') && s.includes('.')) {
      // Spanish "1.234,56" vs American "1,234.56"
      return s.lastIndexOf(',') > s.lastIndexOf('.')
        ? parseFloat(s.replace(/\./g, '').replace(',', '.')) || 0
        : parseFloat(s.replace(/,/g, '')) || 0;
    }
    if (s.includes(',')) return parseFloat(s.replace(',', '.')) || 0;
    return parseFloat(s.replace(/,/g, '')) || 0;
  }
  return 0;
}

// ── Detección de columnas ─────────────────────────────────────────────────────

function norm(v: unknown): string {
  if (typeof v !== 'string' && typeof v !== 'number') return '';
  return String(v)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}

type ColMap = {
  cuenta: number;
  desc: number;
  debe: number;
  haber: number;
  saldo_deudor: number;
  saldo_acreedor: number;
};

function detectHeader(rows: unknown[][]): { rowIdx: number; cols: ColMap } | null {
  for (let i = 0; i < Math.min(rows.length, 25); i++) {
    const cells = (rows[i] ?? []).map(norm);

    const cuentaIdx = cells.findIndex(c =>
      c === 'cuenta' || c === 'cta' || c === 'cod' || c === 'codigo' ||
      c.startsWith('cta.') || c.startsWith('cod.')
    );
    if (cuentaIdx < 0) continue;

    const descIdx = cells.findIndex(c =>
      c.includes('desc') || c.includes('denominac') || c === 'nombre'
    );
    const debeIdx = cells.findIndex(c =>
      c === 'debe' || (c.includes('debe') && (c.includes('mov') || c.includes('total') || c.includes('acum')))
    );
    const haberIdx = cells.findIndex(c =>
      c === 'haber' || (c.includes('haber') && (c.includes('mov') || c.includes('total') || c.includes('acum')))
    );
    // "Saldo Final Deudor" / "Saldo Deudor" / "S.Deudor" / "SD"
    const sdIdx = cells.findIndex(c =>
      (c.includes('deudor') && (c.includes('saldo') || c.includes('final') || c.includes('sdo'))) ||
      c === 'sd' || c === 's.deudor' || c === 'saldo d'
    );
    const saIdx = cells.findIndex(c =>
      (c.includes('acreedor') && (c.includes('saldo') || c.includes('final') || c.includes('sdo'))) ||
      c === 'sa' || c === 's.acreedor' || c === 'saldo a'
    );

    if (debeIdx < 0 && sdIdx < 0) continue; // need at least one numeric column

    return {
      rowIdx: i,
      cols: {
        cuenta: cuentaIdx,
        desc: descIdx >= 0 ? descIdx : -1,
        debe: debeIdx >= 0 ? debeIdx : -1,
        haber: haberIdx >= 0 ? haberIdx : -1,
        saldo_deudor: sdIdx >= 0 ? sdIdx : -1,
        saldo_acreedor: saIdx >= 0 ? saIdx : -1,
      },
    };
  }
  return null;
}

// ── Validación de fila de cuenta ─────────────────────────────────────────────

function isAccountRow(row: unknown[], cuentaCol: number): boolean {
  const val = String(row[cuentaCol] ?? '').trim().replace(/\.$/, '');
  return /^\d{3,10}$/.test(val);
}

// ── Parser principal ──────────────────────────────────────────────────────────

export function parseSumasSaldos(buffer: ArrayBuffer): BalanceParseResult {
  const wb = XLSX.read(buffer, { type: 'array' });

  // Elegir la hoja más probable
  let sheetName = wb.SheetNames[0] ?? '';
  for (const name of wb.SheetNames) {
    const n = norm(name);
    if (n.includes('sumas') || n.includes('saldos') || n.includes('balance') || n.includes('mayor')) {
      sheetName = name;
      break;
    }
  }

  const ws = wb.Sheets[sheetName];
  if (!ws) throw new Error('El archivo no contiene hojas válidas.');

  const raw = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
  const found = detectHeader(raw);

  if (!found) {
    throw new Error(
      'No se pudo detectar el formato del balance.\n' +
      'El archivo debe tener columnas: Cuenta | Descripción | Debe | Haber | Saldo Deudor | Saldo Acreedor.\n' +
      'Exporta el balance de sumas y saldos en formato Excel desde tu software contable.'
    );
  }

  const { rowIdx, cols } = found;
  const lines: BalanceLine[] = [];

  for (let i = rowIdx + 1; i < raw.length; i++) {
    const row = raw[i] ?? [];
    if (!isAccountRow(row, cols.cuenta)) continue;

    const cuenta = String(row[cols.cuenta] ?? '').trim().replace(/\.$/, '');
    const descripcion = cols.desc >= 0 ? String(row[cols.desc] ?? '').trim() : '';
    const debe = cols.debe >= 0 ? parseNum(row[cols.debe]) : 0;
    const haber = cols.haber >= 0 ? parseNum(row[cols.haber]) : 0;

    let saldo_deudor: number;
    let saldo_acreedor: number;

    if (cols.saldo_deudor >= 0 && cols.saldo_acreedor >= 0) {
      saldo_deudor = parseNum(row[cols.saldo_deudor]);
      saldo_acreedor = parseNum(row[cols.saldo_acreedor]);
    } else {
      const net = debe - haber;
      saldo_deudor = net > 0 ? net : 0;
      saldo_acreedor = net < 0 ? -net : 0;
    }

    lines.push({ cuenta, descripcion, debe, haber, saldo_deudor, saldo_acreedor });
  }

  if (lines.length === 0) {
    throw new Error(
      'No se encontraron líneas de cuenta válidas.\n' +
      'Comprueba que los códigos de cuenta son numéricos (ej. 570, 17200).'
    );
  }

  return { lines, kpis: deriveKpis(lines), sheetUsed: sheetName };
}

// ── Derivación de KPIs desde PGC ─────────────────────────────────────────────

function deriveKpis(rows: BalanceLine[]): DerivedKpis {
  const pre = (prefixes: string[]) =>
    rows.filter(r => prefixes.some(p => r.cuenta.startsWith(p)));

  const sumD = (rs: BalanceLine[]) => rs.reduce((s, r) => s + r.saldo_deudor, 0);
  const sumA = (rs: BalanceLine[]) => rs.reduce((s, r) => s + r.saldo_acreedor, 0);
  const netA = (rs: BalanceLine[]) => rs.reduce((s, r) => s + (r.saldo_acreedor - r.saldo_deudor), 0);

  // Tesorería: 57x
  const caja_disponible = sumD(pre(['570', '571', '572', '573', '574', '575', '576']));

  // Deuda bancaria LP: 17x
  const deuda_bancaria_lp = sumA(pre(['170', '171', '172', '173', '174', '175', '176', '177']));

  // Deuda bancaria CP: 520-527
  const deuda_bancaria_cp = sumA(
    pre(['520', '521', '522', '523', '524', '525', '526', '527'])
  );
  const deuda_bancaria = deuda_bancaria_lp + deuda_bancaria_cp;

  // Deuda socios: 550-553, 555
  const deuda_socios = sumA(pre(['550', '551', '552', '553', '555']));

  const deuda_financiera_neta = deuda_bancaria - caja_disponible;

  // Patrimonio neto: grupos 10-14 (crédito neto)
  const patrimonio_neto = netA(pre(['10', '11', '12', '13', '14']));

  // Activo no corriente: grupo 2
  const activo_no_corriente = rows
    .filter(r => /^2/.test(r.cuenta))
    .reduce((s, r) => s + Math.max(0, r.saldo_deudor - r.saldo_acreedor), 0);

  // Activo corriente: grupos 3, 4, 5 (posición deudora)
  const activo_corriente = rows
    .filter(r => /^[345]/.test(r.cuenta))
    .reduce((s, r) => s + Math.max(0, r.saldo_deudor - r.saldo_acreedor), 0);

  const activo_total = activo_no_corriente + activo_corriente;

  // Pasivo no corriente: 15x, 16x, 17x, 18x (posición acreedora)
  const pasivo_no_corriente = rows
    .filter(r => /^1[5678]/.test(r.cuenta))
    .reduce((s, r) => s + Math.max(0, r.saldo_acreedor - r.saldo_deudor), 0);

  // Pasivo corriente: grupos 4, 5 excepto 57x (posición acreedora)
  const pasivo_corriente = rows
    .filter(r => /^[45]/.test(r.cuenta) && !r.cuenta.startsWith('57'))
    .reduce((s, r) => s + Math.max(0, r.saldo_acreedor - r.saldo_deudor), 0);

  const pasivo_total = pasivo_no_corriente + pasivo_corriente;
  const fondo_maniobra = activo_corriente - pasivo_corriente;

  return {
    caja_disponible,
    deuda_bancaria_lp,
    deuda_bancaria_cp,
    deuda_bancaria,
    deuda_socios,
    deuda_financiera_neta,
    patrimonio_neto,
    activo_corriente,
    activo_no_corriente,
    activo_total,
    pasivo_corriente,
    pasivo_no_corriente,
    pasivo_total,
    fondo_maniobra,
  };
}
