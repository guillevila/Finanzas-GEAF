// ── Tipos ─────────────────────────────────────────────────────────────────────

export type TipoAnalisis = 'compra_venta' | 'renta' | 'alternativo';

export type AnalisisFinanciero = {
  id?: string;
  proyecto_id: string;
  tipo_analisis: TipoAnalisis;
  porcentaje_equity?: number;     // 0-100, % del coste total que pone Alsari
  valoracion_actual?: number | null;
  tasa_descuento?: number;
  // Compra/Venta
  precio_adquisicion?: number | null;
  gastos_adquisicion?: number | null;
  presupuesto_obra?: number | null;
  gastos_venta?: number | null;
  precio_venta_previsto?: number | null;
  deuda_promotora?: number | null;
  coste_financiero_deuda?: number | null;
  // Renta
  renta_mensual_bruta?: number | null;
  gastos_operativos_anuales?: number | null;
  capex_inicial?: number | null;
  deuda_hipotecaria?: number | null;
  cuota_hipoteca_mensual?: number | null;
  // Alternativo
  descripcion_operacion?: string | null;
  retorno_previsto_total?: number | null;
};

// ── Semáforo TIR / Yield ──────────────────────────────────────────────────────
// < 8% rojo · 8-10% ámbar · > 10% verde  (definido por Guille)

export type Semaforo = 'verde' | 'ambar' | 'rojo' | 'neutro';

export function semaforoTir(tir: number | null): Semaforo {
  if (tir === null) return 'neutro';
  if (tir > 0.10) return 'verde';
  if (tir >= 0.08) return 'ambar';
  return 'rojo';
}

export function semaforoYield(y: number | null): Semaforo {
  if (y === null) return 'neutro';
  if (y > 0.10) return 'verde';
  if (y >= 0.08) return 'ambar';
  return 'rojo';
}

export const SEMAFORO_COLORS: Record<Semaforo, string> = {
  verde:  'text-emerald-400',
  ambar:  'text-amber-400',
  rojo:   'text-red-400',
  neutro: 'text-zinc-400',
};

export const SEMAFORO_BG: Record<Semaforo, string> = {
  verde:  'bg-emerald-500/10 border-emerald-500/20',
  ambar:  'bg-amber-500/10  border-amber-500/20',
  rojo:   'bg-red-500/10    border-red-500/20',
  neutro: 'bg-zinc-800/40   border-white/[0.06]',
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function duracionAnos(inicio: string | null, salida: string | null): number | null {
  if (!inicio || !salida) return null;
  const d = (new Date(salida).getTime() - new Date(inicio).getTime()) / (365.25 * 86400000);
  return d > 0 ? d : null;
}

// TIR simplificada para 2 flujos: equity out en t0, retorno neto en tn
// TIR = (retorno / equity)^(1/años) - 1
function tirDosFlujosAnual(equity: number, retornoNeto: number, anos: number): number | null {
  if (equity <= 0 || retornoNeto <= 0 || anos <= 0) return null;
  return (retornoNeto / equity) ** (1 / anos) - 1;
}

// ── KPIs Compra/Venta ─────────────────────────────────────────────────────────

export type KpisCompraVenta = {
  inversionTotal: number | null;
  margenBruto: number | null;
  margenPct: number | null;
  moic: number | null;
  tirEquity: number | null;
  van: number | null;
  ltv: number | null;
  costeM2: number | null;
};

export function calcKpisCV(a: AnalisisFinanciero, fechaInicio: string | null, fechaSalida: string | null, superficieM2: number | null, gastoRealAcumulado?: number): KpisCompraVenta {
  const compra    = a.precio_adquisicion ?? 0;
  const gastosAdq = a.gastos_adquisicion ?? 0;
  const obra      = gastoRealAcumulado ?? (a.presupuesto_obra ?? 0);
  const gastosVta = a.gastos_venta ?? 0;
  const costeFin  = a.coste_financiero_deuda ?? 0;
  const venta     = a.precio_venta_previsto ?? 0;
  const tasa      = a.tasa_descuento ?? 0.08;
  const pctEquity = (a.porcentaje_equity ?? 100) / 100;

  if (!compra && !obra && !venta) return { inversionTotal: null, margenBruto: null, margenPct: null, moic: null, tirEquity: null, van: null, ltv: null, costeM2: null };

  const inversionTotal = compra + gastosAdq + obra + gastosVta + costeFin;
  const equity         = inversionTotal * pctEquity;
  const deuda          = inversionTotal * (1 - pctEquity);
  const margenBruto    = venta > 0 ? venta - inversionTotal : null;
  const margenPct      = venta > 0 && margenBruto !== null ? margenBruto / venta : null;
  const moic           = equity > 0 && venta > 0 ? venta / equity : null;
  const retornoEquity  = venta - deuda;
  const anos           = duracionAnos(fechaInicio, fechaSalida);
  const tirEquity      = equity > 0 && anos ? tirDosFlujosAnual(equity, retornoEquity, anos) : null;
  const van            = equity > 0 && anos ? (retornoEquity / (1 + tasa) ** anos) - equity : null;
  const ltv            = deuda > 0 && (compra + (a.presupuesto_obra ?? 0)) > 0 ? deuda / (compra + (a.presupuesto_obra ?? 0)) : null;
  const costeM2        = superficieM2 && superficieM2 > 0 ? inversionTotal / superficieM2 : null;

  return { inversionTotal, margenBruto, margenPct, moic, tirEquity, van, ltv, costeM2 };
}

// ── KPIs Renta ────────────────────────────────────────────────────────────────

export type KpisRenta = {
  inversionTotal: number | null;
  noIAnual: number | null;
  yieldBruto: number | null;
  yieldNeto: number | null;
  cashOnCash: number | null;
  dscr: number | null;
  paybackAnos: number | null;
  margenLatente: number | null;
  ltv: number | null;
};

export function calcKpisRenta(a: AnalisisFinanciero, ingresoRealAnual?: number): KpisRenta {
  const compra      = a.precio_adquisicion ?? 0;
  const gastosAdq   = a.gastos_adquisicion ?? 0;
  const capex       = a.capex_inicial ?? 0;
  const rentaMes    = ingresoRealAnual ? ingresoRealAnual / 12 : (a.renta_mensual_bruta ?? 0);
  const gastosAnual = a.gastos_operativos_anuales ?? 0;
  const pctEquity   = (a.porcentaje_equity ?? 100) / 100;
  const hipotecaMes = a.cuota_hipoteca_mensual ?? 0;
  const deudaHip    = a.deuda_hipotecaria ?? 0;
  const valoracion  = a.valoracion_actual;

  if (!compra && !rentaMes) return { inversionTotal: null, noIAnual: null, yieldBruto: null, yieldNeto: null, cashOnCash: null, dscr: null, paybackAnos: null, margenLatente: null, ltv: null };

  const inversionTotal = compra + gastosAdq + capex;
  const equity         = inversionTotal * pctEquity;
  const rentaAnual     = rentaMes * 12;
  const noIAnual       = rentaAnual - gastosAnual;
  const yieldBruto     = compra > 0 ? rentaAnual / compra : null;
  const yieldNeto      = inversionTotal > 0 ? noIAnual / inversionTotal : null;
  const servDeudaAnual = hipotecaMes * 12;
  const cashOnCash     = equity > 0 ? (noIAnual - servDeudaAnual) / equity : null;
  const dscr           = servDeudaAnual > 0 ? noIAnual / servDeudaAnual : null;
  const cashflowAnual  = noIAnual - servDeudaAnual;
  const paybackAnos    = equity > 0 && cashflowAnual > 0 ? equity / cashflowAnual : null;
  const margenLatente  = valoracion != null ? valoracion - inversionTotal : null;
  const ltv            = deudaHip > 0 && valoracion ? deudaHip / valoracion : null;

  return { inversionTotal, noIAnual, yieldBruto, yieldNeto, cashOnCash, dscr, paybackAnos, margenLatente, ltv };
}

// ── KPIs Alternativo ──────────────────────────────────────────────────────────

export type KpisAlternativo = {
  moic: number | null;
  tirEquity: number | null;
  van: number | null;
  margenLatente: number | null;
};

export function calcKpisAlternativo(a: AnalisisFinanciero, fechaInicio: string | null, fechaSalida: string | null, cobrosRealesAcumulados?: number): KpisAlternativo {
  // Para alternativo: precio_adquisicion = capital invertido por Alsari (sin deuda)
  const equity   = a.precio_adquisicion ?? 0;
  const retorno  = cobrosRealesAcumulados ?? (a.retorno_previsto_total ?? 0);
  const tasa     = a.tasa_descuento ?? 0.08;
  const anos     = duracionAnos(fechaInicio, fechaSalida);
  const valoracion = a.valoracion_actual;

  if (!equity) return { moic: null, tirEquity: null, van: null, margenLatente: null };

  const moic       = retorno > 0 ? retorno / equity : null;
  const tirEquity  = anos ? tirDosFlujosAnual(equity, retorno, anos) : null;
  const van        = anos && retorno > 0 ? (retorno / (1 + tasa) ** anos) - equity : null;
  const margenLatente = valoracion != null ? valoracion - equity : null;

  return { moic, tirEquity, van, margenLatente };
}

export { duracionAnos };
