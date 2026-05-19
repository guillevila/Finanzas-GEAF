import * as XLSX from 'xlsx';

export type SociedadRow = {
  id_ref: string;
  nombre: string;
  cif: string | null;
  holding_principal: string | null;
  pct_pavier: number | null;
  pct_armia: number | null;
  estado: string | null;
  parent_sociedad_id: string | null;
  pct_en_sociedad_padre: number | null;
};

export type ProyectoRow = {
  id_ref: string;
  nombre: string;
  sociedad_tenedora: string | null;
  estado: string | null;
};

export type KpisSocRow = {
  id_ref: string;
  nombre: string | null;
  tipo: string | null;
  caja_disponible: number | null;
  deuda_bancaria_cp: number | null;
  deuda_bancaria_lp: number | null;
  deuda_bancaria: number | null;
  deuda_socios: number | null;
  deuda_financiera_neta: number | null;
  activo_corriente: number | null;
  activo_no_corriente: number | null;
  activo_total: number | null;
  pasivo_corriente: number | null;
  pasivo_no_corriente: number | null;
  pasivo_total: number | null;
  fondo_maniobra: number | null;
  patrimonio_neto: number | null;
  fecha_actualizacion: string | null;
};

export type KpisProjRow = {
  id_ref: string;
  nombre: string | null;
  tipo: string | null;
  sociedad_tenedora: string | null;
  presupuesto: number | null;
  inversion_inicial: number | null;
  recapex_acumulado: number | null;
  capital_expuesto: number | null;
  deuda: number | null;
  beneficio_acumulado_bruto: number | null;
  opex_acumulado: number | null;
  valoracion: number | null;
  margen_latente_salida: number | null;
  margen_latente_salida_pct: number | null;
  fecha_actualizacion: string | null;
};

export type MaestroParseResult = {
  sociedades: SociedadRow[];
  proyectos: ProyectoRow[];
  kpisSoc: KpisSocRow[];
  kpisProj: KpisProjRow[];
};

function toId(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return String(Math.round(v));
  return String(v).trim() || null;
}

function toStr(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s || null;
}

function toNum(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number' && isFinite(v)) return v;
  const n = parseFloat(String(v).replace(',', '.'));
  return isFinite(n) ? n : null;
}

function toDate(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'number') {
    const d = XLSX.SSF.parse_date_code(v);
    if (d) return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
  }
  return null;
}

function rows(ws: XLSX.WorkSheet): unknown[][] {
  return (XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true, defval: null }) as unknown[][]).slice(1);
}

export function parseMaestroDB(buffer: ArrayBuffer): MaestroParseResult {
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true });

  // ── Sociedades ────────────────────────────────────────────────────────────
  const sociedades: SociedadRow[] = [];
  for (const r of rows(wb.Sheets['Sociedades'] ?? wb.Sheets['sociedades'] ?? {})) {
    const id = toId(r[0]);
    const nombre = toStr(r[1]);
    if (!id || !nombre) continue;
    sociedades.push({ id_ref: id, nombre, cif: toStr(r[2]), holding_principal: toStr(r[3]), pct_pavier: toNum(r[4]), pct_armia: toNum(r[5]), estado: toStr(r[6]), parent_sociedad_id: null, pct_en_sociedad_padre: null });
  }

  // ── Proyectos ─────────────────────────────────────────────────────────────
  const proyectos: ProyectoRow[] = [];
  for (const r of rows(wb.Sheets['Proyectos'] ?? wb.Sheets['proyectos'] ?? {})) {
    const id = toId(r[0]);
    const nombre = toStr(r[1]);
    if (!id || !nombre) continue;
    proyectos.push({ id_ref: id, nombre, sociedad_tenedora: toId(r[2]), estado: toStr(r[3]) });
  }

  // Mapa id_ref → sociedad para enriquecer kpis_proyectos
  const socMap = Object.fromEntries(proyectos.map(p => [p.id_ref, p.sociedad_tenedora]));

  // ── KPIs Sociedades ───────────────────────────────────────────────────────
  const kpisSoc: KpisSocRow[] = [];
  for (const r of rows(wb.Sheets['Datos_Financieros_Sociedades'] ?? {})) {
    const id = toId(r[0]);
    const nombre = toStr(r[1]);
    if (!id || !nombre) continue;
    kpisSoc.push({ id_ref: id, nombre, tipo: toStr(r[2]), caja_disponible: toNum(r[3]), deuda_bancaria_cp: toNum(r[4]), deuda_bancaria_lp: toNum(r[5]), deuda_bancaria: toNum(r[6]), deuda_socios: toNum(r[7]), deuda_financiera_neta: toNum(r[8]), activo_corriente: toNum(r[9]), activo_no_corriente: toNum(r[10]), activo_total: toNum(r[11]), pasivo_corriente: toNum(r[12]), pasivo_no_corriente: toNum(r[13]), pasivo_total: toNum(r[14]), fondo_maniobra: toNum(r[15]), patrimonio_neto: toNum(r[16]), fecha_actualizacion: toDate(r[17]) });
  }

  // ── KPIs Proyectos ────────────────────────────────────────────────────────
  const kpisProj: KpisProjRow[] = [];
  for (const r of rows(wb.Sheets['Datos_Financieros_Proyectos'] ?? {})) {
    const id = toId(r[0]);
    const nombre = toStr(r[1]);
    if (!id || !nombre) continue;
    kpisProj.push({ id_ref: id, nombre, tipo: toStr(r[2]), sociedad_tenedora: socMap[id] ?? null, presupuesto: toNum(r[3]), inversion_inicial: toNum(r[4]), recapex_acumulado: toNum(r[5]), capital_expuesto: toNum(r[6]), deuda: toNum(r[7]), beneficio_acumulado_bruto: toNum(r[8]), opex_acumulado: toNum(r[9]), valoracion: toNum(r[10]), margen_latente_salida: toNum(r[11]), margen_latente_salida_pct: toNum(r[12]), fecha_actualizacion: toDate(r[13]) });
  }

  return { sociedades, proyectos, kpisSoc, kpisProj };
}
