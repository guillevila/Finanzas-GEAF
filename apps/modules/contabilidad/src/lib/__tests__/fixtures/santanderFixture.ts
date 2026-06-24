// ─────────────────────────────────────────────────────────────────────────────
// Fixture ANONIMIZADO para los tests de pdfSantander.
//
// Reproduce la ESTRUCTURA TÉCNICA real de un extracto Santander en PDF (medida con
// pdfjs sobre un extracto real) pero con datos 100% FICTICIOS. NO contiene datos
// bancarios reales: IBAN ficticio (conserva la entidad 0049 para que la detección
// funcione), titular ficticio, conceptos ficticios e importes/saldos inventados.
//
// Estructura preservada del original:
//   · 31 movimientos en 2 páginas (27 + 4)
//   · cada movimiento = bloque de 2 líneas; concepto partido en 1-2 líneas
//   · columnas con la misma geometría: fecha x≈25, "F. Valor"+fecha x≈25/65,
//     concepto x≈135, importe borde-derecho≈470, saldo borde-derecho≈570
//   · importes positivos y negativos, varios movimientos "grandes" (>100.000)
//   · saldo encadenado coherente (saldo[i] - importe[i] = saldo[i+1]) por construcción
// ─────────────────────────────────────────────────────────────────────────────
import type { PdfDoc, PdfTextItem } from '../../pdfSantander';

// Valores esperados (ficticios) que los tests asertan:
export const IBAN_FIXTURE = 'ES1200490000000000000001';
export const TITULAR_FIXTURE = 'SOCIEDAD EJEMPLO SL';
export const PERIODO_DESDE_FIXTURE = '2026-03-08';
export const PERIODO_HASTA_FIXTURE = '2026-06-05';
export const GENERACION_FIXTURE = '2026-06-05';

// ── Geometría (puntos PDF, medida del formato real) ──────────────────────────
const X_FECHA = 25;
const X_FVALOR_LABEL = 25;
const X_FVALOR_DATE = 65;
const X_CONCEPTO = 135;
const RIGHT_IMPORTE = 470;
const RIGHT_SALDO = 570;
const AMT_W = 45; // ancho fijo del item de importe/saldo (borde derecho = x + w)
const ROW_PITCH = 24;
const PAGE1_TOP = 682;
const PAGE2_TOP = 780;

// ── Datos sintéticos: 31 importes (más reciente primero) ─────────────────────
// Mezcla de signos y varios movimientos grandes (>100.000), como el real.
const IMPORTES = [
  -100.0, -200.5, 1500.0, -640.0, -420.0, -1100.0, -60.0, 1500.0, -700.0, -75.0,
  -140.0, -80.0, -300.0, -425.0, 90.0, 95.0, -200.0, 2800.0, -2900.0, -90.0,
  -250000.0, 180000.0, 1500.0, -900.0, -500.0, -400.0, -240000.0, 300000.0,
  -300000.0, -85.0, 290000.0,
];
const SALDO_MAS_ANTIGUO = 1500.0; // saldo del movimiento más antiguo (índice 30)

const N_PAGINA_1 = 27; // 27 en la página 1, 4 en la página 2

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// Cadena válida por construcción: saldo[i] = saldo[i+1] + importe[i].
function computarSaldos(importes: number[], saldoMasAntiguo: number): number[] {
  const n = importes.length;
  const saldos = new Array<number>(n);
  saldos[n - 1] = saldoMasAntiguo;
  for (let i = n - 2; i >= 0; i--) {
    saldos[i] = round2(saldos[i + 1]! + importes[i]!);
  }
  return saldos;
}

const SALDOS = computarSaldos(IMPORTES, SALDO_MAS_ANTIGUO);

// Fechas sintéticas descendentes (no son PII; el periodo viene de la cabecera).
function fechaIdx(i: number): string {
  const base = Date.UTC(2026, 5, 2); // 02/06/2026
  const d = new Date(base - i * 24 * 3600 * 1000);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getUTCFullYear()}`;
}

// Conceptos ficticios; uno de cada tres se parte en 2 líneas (multilínea).
function conceptoIdx(i: number): string[] {
  if (i % 3 === 0) {
    return [
      `Recibo Proveedor Ejemplo ${i + 1} Nº Recibo 0049 0000 111 Aaaa Ref.`,
      `Mandato 0000000${String(i).padStart(3, '0')}, De`,
    ];
  }
  if (i % 3 === 1) {
    return [`Transferencia Recibida Cliente Ejemplo ${i + 1} Concepto Alquiler`];
  }
  return [`Pago Servicios Ejemplo ${i + 1}`];
}

export const EXPECTED_IMPORTES = IMPORTES.slice();
export const EXPECTED_SALDOS = SALDOS.slice();
/** Concepto esperado del primer movimiento (multilínea unido), para el test de join. */
export const EXPECTED_CONCEPTO_0 = conceptoIdx(0).join(' ');

// ── Formateo a la española: "1.234,56 EUR" / "-250.000,00 EUR" ───────────────
function formatEur(n: number): string {
  const neg = n < 0;
  const abs = Math.abs(n);
  const [ent, dec] = abs.toFixed(2).split('.');
  const entMiles = ent!.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${neg ? '-' : ''}${entMiles},${dec} EUR`;
}

function amountItem(rightEdge: number, y: number, value: number): PdfTextItem {
  return { str: formatEur(value), x: rightEdge - AMT_W, y, w: AMT_W };
}

// ── Construcción del documento ───────────────────────────────────────────────
function cabeceraPagina1(): PdfTextItem[] {
  return [
    { str: 'Cuenta', x: 200, y: 811.8, w: 27 },
    { str: 'Titular', x: 330, y: 811.8, w: 25 },
    { str: IBAN_FIXTURE.replace(/(.{4})(.{4})(.{4})(.{2})(.{10})/, '$1 $2 $3 $4 $5'), x: 200, y: 796.8, w: 126 },
    { str: TITULAR_FIXTURE, x: 330, y: 796.8, w: 99 },
    { str: 'Movimientos desde el 08-03-2026 hasta el 05-06-2026', x: 25, y: 714.9, w: 192 },
    { str: '05/06/2026 | 11:58:29', x: 483, y: 713.8, w: 87 },
    ...cabeceraColumnas(696.8),
  ];
}

function cabeceraPagina2(): PdfTextItem[] {
  return [
    { str: 'Movimientos desde el 08-03-2026 hasta el 05-06-2026', x: 25, y: 812.9, w: 192 },
    { str: '05/06/2026 | 11:58:29', x: 483, y: 811.8, w: 87 },
    ...cabeceraColumnas(794.8),
  ];
}

function cabeceraColumnas(y: number): PdfTextItem[] {
  return [
    { str: 'Fecha', x: 25, y, w: 23 },
    { str: 'Concepto', x: 135, y, w: 37 },
    { str: 'Importe', x: 438.7, y, w: 31 },
    { str: 'Saldo', x: 548.1, y, w: 22 },
  ];
}

type Corrupcion = { idx: number; delta: number };

function bloqueMovimiento(globalIdx: number, top: number, corrupcion?: Corrupcion): PdfTextItem[] {
  const conceptoLineas = conceptoIdx(globalIdx);
  const fecha = fechaIdx(globalIdx);
  const importe = IMPORTES[globalIdx]!;
  let saldo = SALDOS[globalIdx]!;
  if (corrupcion && corrupcion.idx === globalIdx) saldo = round2(saldo + corrupcion.delta);

  const items: PdfTextItem[] = [
    { str: fecha, x: X_FECHA, y: top, w: 41 },
    { str: conceptoLineas[0]!, x: X_CONCEPTO, y: top, w: 220 },
    amountItem(RIGHT_IMPORTE, top - 5, importe),
    amountItem(RIGHT_SALDO, top - 5, saldo),
    { str: 'F. Valor', x: X_FVALOR_LABEL, y: top - 12, w: 25 },
    { str: fecha, x: X_FVALOR_DATE, y: top - 12, w: 41 },
  ];
  if (conceptoLineas[1]) {
    items.push({ str: conceptoLineas[1], x: X_CONCEPTO, y: top - 12, w: 98 });
  }
  return items;
}

function construir(corrupcion?: Corrupcion): PdfDoc {
  const pagina1: PdfTextItem[] = [...cabeceraPagina1()];
  for (let i = 0; i < N_PAGINA_1; i++) {
    pagina1.push(...bloqueMovimiento(i, PAGE1_TOP - i * ROW_PITCH, corrupcion));
  }
  pagina1.push({ str: '1', x: 570.5, y: 23.6, w: 4.4 }); // número de página (debe ignorarse)

  const pagina2: PdfTextItem[] = [...cabeceraPagina2()];
  for (let i = N_PAGINA_1; i < IMPORTES.length; i++) {
    const localIdx = i - N_PAGINA_1;
    pagina2.push(...bloqueMovimiento(i, PAGE2_TOP - localIdx * ROW_PITCH, corrupcion));
  }
  pagina2.push({ str: '2', x: 570.5, y: 23.6, w: 4.4 });

  return { pages: [pagina1, pagina2] };
}

/** Extracto Santander válido (31 movimientos, cadena de saldos coherente). */
export const docSantanderValido: PdfDoc = construir();

/** Igual pero con el saldo del movimiento 10 descuadrado: la validación debe abortar. */
export const docSantanderDescuadrado: PdfDoc = construir({ idx: 10, delta: 100 });

/** Documento que NO es Santander (entidad 0182 = BBVA, sin cabeceras ni "F. Valor"). */
export const docNoSantander: PdfDoc = {
  pages: [
    [
      { str: 'Extracto de cuenta', x: 25, y: 800, w: 80 },
      { str: 'ES2101820000000000000099', x: 200, y: 780, w: 126 },
      { str: '01/06/2026', x: 25, y: 700, w: 41 },
      { str: 'Pago tarjeta', x: 135, y: 700, w: 60 },
      { str: '-50,00 EUR', x: 425, y: 700, w: 45 },
    ],
  ],
};
