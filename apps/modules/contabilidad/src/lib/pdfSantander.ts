// ─────────────────────────────────────────────────────────────────────────────
// PR F.1 — Parser de extractos Santander en PDF (fallback, sin OCR).
//
// LÓGICA PURA y testeable: opera sobre items de texto YA extraídos (con sus
// coordenadas x,y), no sobre el PDF. La extracción con pdfjs vive en `pdfExtract.ts`.
//
// Por qué por coordenadas y no por texto plano: el PDF de Santander se maqueta
// POR COLUMNAS (pinta toda la columna de fechas, luego conceptos, etc.), así que
// el orden del texto es engañoso. Las columnas, en cambio, tienen una X estable:
//   · Fecha operación  → x ≈ 25   (patrón DD/MM/YYYY)
//   · "F. Valor" + fecha valor → x ≈ 25 (etiqueta) y x ≈ 65 (fecha)
//   · Concepto         → x ≈ 135  (se parte en 1-2 líneas)
//   · Importe          → borde derecho (x+ancho) ≈ 470  (alineado a la derecha)
//   · Saldo            → borde derecho ≈ 570
// Cada movimiento ocupa un bloque vertical delimitado por dos fechas de operación
// consecutivas. Tras parsear, se valida el SALDO ENCADENADO como red de seguridad.
// ─────────────────────────────────────────────────────────────────────────────
import type { MovimientoCsvRaw } from '@alsari/types';

// ── Tipos ────────────────────────────────────────────────────────────────────
export type PdfTextItem = {
  str: string;
  x: number; // origen del texto (izquierda), en puntos PDF
  y: number; // base del texto (abajo), en puntos PDF (mayor y = más arriba)
  w: number; // ancho del fragmento en puntos
};

/** Documento ya extraído: una lista de items por página. */
export type PdfDoc = { pages: PdfTextItem[][] };

export type MetaExtractoPdf = {
  titular: string | null;
  iban: string | null;        // normalizado sin espacios
  periodoDesde: string | null; // ISO yyyy-mm-dd
  periodoHasta: string | null; // ISO yyyy-mm-dd
  fechaGeneracion: string | null; // ISO yyyy-mm-dd
  banco: 'santander';
};

export type ValidacionSaldo = {
  ok: boolean;
  /** índice (0-based) del movimiento donde se rompe la cadena, si falla */
  filaFallo?: number;
  /** diferencia detectada en euros, si falla */
  diferencia?: number;
};

export type ResultadoParsePdf = {
  meta: MetaExtractoPdf;
  movimientos: MovimientoCsvRaw[];
  validacion: ValidacionSaldo;
};

export class PdfSantanderError extends Error {
  code: 'no_santander' | 'sin_movimientos' | 'validacion_saldo';
  filaFallo?: number;
  constructor(code: PdfSantanderError['code'], message: string, filaFallo?: number) {
    super(message);
    this.name = 'PdfSantanderError';
    this.code = code;
    if (filaFallo !== undefined) this.filaFallo = filaFallo;
  }
}

// ── Constantes de geometría (puntos PDF, medidas del formato real) ────────────
const X_FECHA_OP_MIN = 18;
const X_FECHA_OP_MAX = 45;
const X_FVALOR_MIN = 55;
const X_FVALOR_MAX = 85;
const X_CONCEPTO_MIN = 120;
const X_CONCEPTO_MAX = 405;
const BORDE_IMPORTE = 470; // borde derecho de la columna Importe
const BORDE_SALDO = 570;   // borde derecho de la columna Saldo
const BANDA = 18;          // tolerancia horizontal alrededor del borde
const Y_TOL = 2;           // tolerancia vertical para items en la misma línea del anchor

const TOLERANCIA_SALDO = 0.01; // 1 céntimo (requisito de Guille)

const RE_FECHA = /^\d{2}\/\d{2}\/\d{4}$/;
const RE_IMPORTE = /^-?\d{1,3}(?:\.\d{3})*,\d{2}(?:\s*EUR)?$/;
const RE_PERIODO = /Movimientos desde el (\d{2})-(\d{2})-(\d{4}) hasta el (\d{2})-(\d{2})-(\d{4})/i;
const RE_GENERACION = /(\d{2})\/(\d{2})\/(\d{4})\s*\|\s*\d{2}:\d{2}:\d{2}/;
const RE_IBAN = /\bES\d{2}[\s\d]{18,}/i;

// ── Helpers puros ────────────────────────────────────────────────────────────
function bordeDerecho(it: PdfTextItem): number {
  return it.x + it.w;
}

function esFechaOp(it: PdfTextItem): boolean {
  return it.x >= X_FECHA_OP_MIN && it.x <= X_FECHA_OP_MAX && RE_FECHA.test(it.str.trim());
}

function esFechaValor(it: PdfTextItem): boolean {
  return it.x >= X_FVALOR_MIN && it.x <= X_FVALOR_MAX && RE_FECHA.test(it.str.trim());
}

function esImporteCol(it: PdfTextItem): boolean {
  return RE_IMPORTE.test(it.str.trim()) && Math.abs(bordeDerecho(it) - BORDE_IMPORTE) <= BANDA;
}

function esSaldoCol(it: PdfTextItem): boolean {
  return RE_IMPORTE.test(it.str.trim()) && Math.abs(bordeDerecho(it) - BORDE_SALDO) <= BANDA;
}

function esConcepto(it: PdfTextItem): boolean {
  const s = it.str.trim();
  if (!s) return false;
  if (it.x < X_CONCEPTO_MIN || it.x > X_CONCEPTO_MAX) return false;
  if (RE_FECHA.test(s)) return false;
  if (RE_IMPORTE.test(s)) return false;
  return true;
}

/** "DD/MM/YYYY" → "YYYY-MM-DD". Devuelve '' si no parsea. */
export function fechaEsAIso(s: string): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s.trim());
  if (!m) return '';
  return `${m[3]}-${m[2]}-${m[1]}`;
}

/** "1.234,56 EUR" / "-230.000,00" → número. NaN si no parsea. */
export function importeEurANumero(s: string): number {
  const limpio = s.replace(/EUR/i, '').replace(/\s/g, '');
  if (!/^-?\d{1,3}(?:\.\d{3})*,\d{2}$/.test(limpio)) return NaN;
  const n = limpio.replace(/\./g, '').replace(',', '.');
  return parseFloat(n);
}

// ── Detección de formato Santander ───────────────────────────────────────────
function todosLosItems(doc: PdfDoc): PdfTextItem[] {
  return doc.pages.flat();
}

function ibanNormalizado(doc: PdfDoc): string | null {
  for (const it of todosLosItems(doc)) {
    const m = RE_IBAN.exec(it.str);
    if (m) {
      const iban = m[0].replace(/\s/g, '').toUpperCase();
      if (iban.length >= 20) return iban;
    }
  }
  return null;
}

export function detectarSantander(doc: PdfDoc): boolean {
  const items = todosLosItems(doc);
  const textos = items.map(i => i.str.trim());

  const iban = ibanNormalizado(doc);
  const entidadSantander = !!iban && iban.slice(4, 8) === '0049';

  const tieneCabeceras =
    textos.includes('Fecha') && textos.includes('Concepto') &&
    textos.includes('Importe') && textos.includes('Saldo');

  const tienePeriodo = textos.some(t => RE_PERIODO.test(t));
  const tieneFValor = textos.some(t => /^F\.\s*Valor$/i.test(t));

  return entidadSantander && tieneCabeceras && tienePeriodo && tieneFValor;
}

// ── Extracción de metadatos ──────────────────────────────────────────────────
export function extraerMeta(doc: PdfDoc): MetaExtractoPdf {
  const items = todosLosItems(doc);
  const iban = ibanNormalizado(doc);

  // Titular: item a la misma altura que el IBAN, a su derecha.
  let titular: string | null = null;
  const ibanItem = items.find(it => RE_IBAN.test(it.str));
  if (ibanItem) {
    const mismaLinea = items
      .filter(it => Math.abs(it.y - ibanItem.y) <= Y_TOL && it.x > ibanItem.x + 5)
      .sort((a, b) => a.x - b.x);
    titular = mismaLinea[0]?.str.trim() ?? null;
  }

  let periodoDesde: string | null = null;
  let periodoHasta: string | null = null;
  let fechaGeneracion: string | null = null;
  for (const it of items) {
    const mp = RE_PERIODO.exec(it.str);
    if (mp && !periodoDesde) {
      periodoDesde = `${mp[3]}-${mp[2]}-${mp[1]}`;
      periodoHasta = `${mp[6]}-${mp[5]}-${mp[4]}`;
    }
    const mg = RE_GENERACION.exec(it.str);
    if (mg && !fechaGeneracion) {
      fechaGeneracion = `${mg[3]}-${mg[2]}-${mg[1]}`;
    }
  }

  return { titular, iban, periodoDesde, periodoHasta, fechaGeneracion, banco: 'santander' };
}

// ── Parseo de movimientos (por bloques entre fechas de operación) ─────────────
function parsearPagina(items: PdfTextItem[]): MovimientoCsvRaw[] {
  const anchors = items.filter(esFechaOp).sort((a, b) => b.y - a.y); // arriba → abajo
  const movs: MovimientoCsvRaw[] = [];

  for (let k = 0; k < anchors.length; k++) {
    const anchor = anchors[k]!;
    const yTop = anchor.y;
    const yBot = k + 1 < anchors.length ? anchors[k + 1]!.y : -Infinity;
    const bloque = items.filter(it => it.y <= yTop + Y_TOL && it.y > yBot);

    const fecha = fechaEsAIso(anchor.str);

    const fvItem = bloque.find(esFechaValor);
    const fechaValor = fvItem ? fechaEsAIso(fvItem.str) : '';

    const concepto = bloque
      .filter(esConcepto)
      .sort((a, b) => b.y - a.y || a.x - b.x)
      .map(it => it.str.trim())
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    const impItem = bloque.find(esImporteCol);
    const saldoItem = bloque.find(esSaldoCol);
    const importe = impItem ? importeEurANumero(impItem.str) : NaN;
    const saldo = saldoItem ? importeEurANumero(saldoItem.str) : NaN;

    const mov: MovimientoCsvRaw = {
      fecha,
      concepto,
      importe,
      ...(fechaValor ? { fecha_valor: fechaValor } : {}),
      ...(Number.isNaN(saldo) ? {} : { saldo }),
    };
    movs.push(mov);
  }
  return movs;
}

/** Parsea todos los movimientos del documento, en orden (más reciente primero). */
export function parsearMovimientos(doc: PdfDoc): MovimientoCsvRaw[] {
  return doc.pages.flatMap(parsearPagina);
}

// ── Validación de saldo encadenado (red de seguridad) ─────────────────────────
// Movimientos en orden "más reciente primero": saldo[i] - importe[i] ≈ saldo[i+1].
export function validarSaldoEncadenado(
  movs: MovimientoCsvRaw[],
  tolerancia = TOLERANCIA_SALDO,
): ValidacionSaldo {
  for (let i = 0; i < movs.length - 1; i++) {
    const a = movs[i]!;
    const b = movs[i + 1]!;
    if (a.saldo === undefined || b.saldo === undefined || Number.isNaN(a.importe)) {
      return { ok: false, filaFallo: i };
    }
    const esperado = a.saldo - a.importe;
    const diferencia = Math.abs(esperado - b.saldo);
    // redondeo a céntimos para evitar ruido de coma flotante
    if (Math.round(diferencia * 100) / 100 > tolerancia) {
      return { ok: false, filaFallo: i, diferencia };
    }
  }
  return { ok: true };
}

// ── Orquestación ─────────────────────────────────────────────────────────────
/**
 * Detecta Santander, parsea y valida. Lanza `PdfSantanderError` si:
 *  - no es un extracto Santander estructurado;
 *  - no se detecta ningún movimiento;
 *  - la validación de saldo encadenado falla.
 */
export function parseSantanderDoc(doc: PdfDoc): ResultadoParsePdf {
  if (!detectarSantander(doc)) {
    throw new PdfSantanderError(
      'no_santander',
      'El PDF no parece un extracto de Santander estructurado. Importa el CSV, XLSX o el fichero Norma 43 del banco.',
    );
  }

  const meta = extraerMeta(doc);
  const movimientos = parsearMovimientos(doc);

  if (movimientos.length === 0) {
    throw new PdfSantanderError(
      'sin_movimientos',
      'No se detectaron movimientos en el PDF. Importa el CSV, XLSX o el fichero Norma 43 del banco.',
    );
  }

  const validacion = validarSaldoEncadenado(movimientos);
  if (!validacion.ok) {
    const fila = (validacion.filaFallo ?? 0) + 1;
    throw new PdfSantanderError(
      'validacion_saldo',
      `La validación de saldos falló en el movimiento ${fila}: el extracto no cuadra. ` +
        'Por seguridad no se importará. Usa el CSV, XLSX o Norma 43 del banco.',
      validacion.filaFallo,
    );
  }

  return { meta, movimientos, validacion };
}
