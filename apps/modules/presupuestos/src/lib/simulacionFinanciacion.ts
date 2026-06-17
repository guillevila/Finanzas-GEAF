// ── simulacionFinanciacion.ts ──────────────────────────────────────────────────
// "¿Merece la pena financiar?" — simulador what-if de apalancamiento por proyecto.
//
// Para un proyecto sin financiación (comprado 100% con equity), genera 3 niveles
// de deuda (conservadora / moderada / agresiva) y compara contra la base sin
// financiar. La idea de fondo es el APALANCAMIENTO POSITIVO: si la rentabilidad
// del activo sobre coste supera el tipo de interés de la deuda, financiar dispara
// la rentabilidad del equity y libera capital; si no, la deuda resta valor.
//
// Es exploratorio (depende de supuestos editables) → se calcula en cliente, no se
// persiste. Reutiliza los cálculos canónicos de analisisFinanciero.ts.

import {
  type AnalisisFinanciero,
  calcKpisRentaExtended,
  calcKpisCV,
  calcularCuadroAmortizacion,
  calcularTirRentaConValorResidual,
} from './analisisFinanciero';

// ── Supuestos de financiación editables ───────────────────────────────────────

export type SupuestosFinanciacion = {
  tipoInteresPct: number;   // tipo nominal anual, en %  (ej. 3.5)
  plazoAnios: number;       // plazo de amortización en años (solo renta)
};

export const SUPUESTOS_DEFAULT_RENTA: SupuestosFinanciacion = { tipoInteresPct: 3.5, plazoAnios: 20 };
export const SUPUESTOS_DEFAULT_CV:    SupuestosFinanciacion = { tipoInteresPct: 5.0, plazoAnios: 2 };

// ── Niveles de apalancamiento (LTV sobre el coste/valor de referencia) ────────

export type NivelFinanciacion = 'sin' | 'conservadora' | 'moderada' | 'agresiva';

const NIVELES: { id: NivelFinanciacion; label: string; ltv: number }[] = [
  { id: 'sin',          label: 'Sin financiación', ltv: 0    },
  { id: 'conservadora', label: 'Conservadora',     ltv: 0.50 },
  { id: 'moderada',     label: 'Moderada',         ltv: 0.60 },
  { id: 'agresiva',     label: 'Agresiva',         ltv: 0.70 },
];

// ── Resultado por opción ──────────────────────────────────────────────────────

export type OpcionFinanciacion = {
  id: NivelFinanciacion;
  label: string;
  ltv: number;                         // 0-1
  deuda: number;                       // importe financiado
  equity: number;                      // capital propio necesario
  equityLiberado: number;              // equity ahorrado vs. "sin financiación"
  cuotaMensual: number | null;         // servicio de deuda mensual
  servicioDeudaAnual: number | null;
  costeFinancieroTotal: number | null; // intereses totales del periodo (CV) / vida (renta)
  dscr: number | null;                 // solo renta: NOI / servicio deuda
  rentabilidadEquity: number | null;   // cash-on-cash (renta) o TIR equity (CV), decimal
  moic: number | null;                 // solo CV
  tir: number | null;                  // TIR con apalancamiento (renta: con residual; CV: equity)
};

export type ResultadoSimulacion = {
  aplica: boolean;                     // tipo de análisis soportado y con datos
  tipo: 'renta' | 'compra_venta' | null;
  yaFinanciado: boolean;               // el proyecto ya tiene deuda registrada
  inversionTotal: number | null;
  baseReferenciaLtv: number | null;    // base sobre la que se aplica el LTV
  rentabilidadActivo: number | null;   // yield neto s/coste (renta) o ROI anual (CV), decimal
  tipoInteres: number;                 // decimal
  apalancamientoPositivo: boolean | null;
  opciones: OpcionFinanciacion[];      // incluye "sin financiación" como primera
  motivoNoAplica: string | null;
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function tirDosFlujos(equity: number, retornoNeto: number, anos: number): number | null {
  if (equity <= 0 || retornoNeto <= 0 || anos <= 0) return null;
  return (retornoNeto / equity) ** (1 / anos) - 1;
}

// ── Simulación para RENTA patrimonial ─────────────────────────────────────────

function simularRenta(
  a: AnalisisFinanciero,
  fechaInicio: string | null,
  fechaSalida: string | null,
  sup: SupuestosFinanciacion,
): ResultadoSimulacion {
  const k = calcKpisRentaExtended(a, fechaInicio, fechaSalida);
  const inversionTotal = k.inversionTotal;
  const noi = k.noIAnual;

  const baseVacia: ResultadoSimulacion = {
    aplica: false, tipo: 'renta', yaFinanciado: false, inversionTotal: null,
    baseReferenciaLtv: null, rentabilidadActivo: null, tipoInteres: sup.tipoInteresPct / 100,
    apalancamientoPositivo: null, opciones: [], motivoNoAplica:
      'Completa el análisis de renta (precio de adquisición y renta mensual) para simular la financiación.',
  };
  if (inversionTotal == null || inversionTotal <= 0 || noi == null) return baseVacia;

  const interes        = sup.tipoInteresPct / 100;
  const plazoMeses     = Math.max(1, Math.round(sup.plazoAnios * 12));
  const horizonte      = k.horizonteUsado ?? 10;
  const tasa           = a.tasa_descuento ?? 0.08;
  const valorResidual  = k.valorResidualUsado;
  // Base del LTV: el banco presta sobre el menor de coste/valor; usamos el valor
  // actual si existe, si no el coste total.
  const baseRef        = a.valoracion_actual && a.valoracion_actual > 0 ? a.valoracion_actual : inversionTotal;
  const yieldNetoCoste = noi / inversionTotal;
  const yaFinanciado   = (a.deuda_hipotecaria ?? 0) > 0 || (a.cuota_hipoteca_mensual ?? 0) > 0;

  const equitySin = inversionTotal;

  const opciones: OpcionFinanciacion[] = NIVELES.map(n => {
    const deuda  = Math.min(baseRef * n.ltv, inversionTotal);
    const equity = Math.max(inversionTotal - deuda, 0);

    if (n.id === 'sin') {
      return {
        id: n.id, label: n.label, ltv: 0, deuda: 0, equity: inversionTotal,
        equityLiberado: 0, cuotaMensual: null, servicioDeudaAnual: null,
        costeFinancieroTotal: null, dscr: null,
        rentabilidadEquity: inversionTotal > 0 ? noi / inversionTotal : null,
        moic: null, tir: k.tirConResidual,
      };
    }

    const cuadro = calcularCuadroAmortizacion(deuda, interes, plazoMeses, 'frances');
    const cuotaMensual = cuadro[0]?.cuota ?? 0;
    const servicio = cuotaMensual * 12;
    const costeFinancieroTotal = cuadro.reduce((s, c) => s + c.interes, 0);
    const mesSalida = Math.min(Math.max(1, Math.round(horizonte * 12)), plazoMeses);
    const deudaPendienteSalida = cuadro[mesSalida - 1]?.capitalPendiente ?? 0;
    const dscr = servicio > 0 ? noi / servicio : null;
    const cashOnCash = equity > 0 ? (noi - servicio) / equity : null;
    const tir = (valorResidual != null)
      ? calcularTirRentaConValorResidual(equity, noi, servicio, valorResidual, deudaPendienteSalida, horizonte, tasa)
      : null;

    return {
      id: n.id, label: n.label, ltv: n.ltv, deuda, equity,
      equityLiberado: equitySin - equity,
      cuotaMensual, servicioDeudaAnual: servicio, costeFinancieroTotal,
      dscr, rentabilidadEquity: cashOnCash, moic: null, tir,
    };
  });

  return {
    aplica: true, tipo: 'renta', yaFinanciado, inversionTotal,
    baseReferenciaLtv: baseRef, rentabilidadActivo: yieldNetoCoste,
    tipoInteres: interes, apalancamientoPositivo: yieldNetoCoste > interes,
    opciones, motivoNoAplica: null,
  };
}

// ── Simulación para COMPRA-VENTA (préstamo promotor tipo bullet) ──────────────

function simularCompraVenta(
  a: AnalisisFinanciero,
  fechaInicio: string | null,
  fechaSalida: string | null,
  sup: SupuestosFinanciacion,
): ResultadoSimulacion {
  const k = calcKpisCV(a, fechaInicio, fechaSalida, a.superficie_arrendable_m2 ?? null);
  const inversionTotal = k.inversionTotal;
  const margenBruto    = k.margenBruto;
  const anos           = k.anosUsados;

  const baseVacia: ResultadoSimulacion = {
    aplica: false, tipo: 'compra_venta', yaFinanciado: false, inversionTotal: null,
    baseReferenciaLtv: null, rentabilidadActivo: null, tipoInteres: sup.tipoInteresPct / 100,
    apalancamientoPositivo: null, opciones: [], motivoNoAplica:
      'Completa el análisis de compra-venta (coste, precio de venta y plazo de la operación) para simular la financiación.',
  };
  if (inversionTotal == null || inversionTotal <= 0 || margenBruto == null || anos == null || anos <= 0) {
    return baseVacia;
  }

  const interes      = sup.tipoInteresPct / 100;
  const isPct        = (a.impuesto_sociedades_pct ?? 26) / 100;
  const baseRef      = inversionTotal;
  // Rentabilidad del activo (ROI) anualizada, para comparar con el tipo de interés.
  const roiAnual     = (margenBruto / inversionTotal) / anos;
  const yaFinanciado = (a.deuda_promotora ?? 0) > 0;
  const equitySin    = inversionTotal;

  const opciones: OpcionFinanciacion[] = NIVELES.map(n => {
    const deuda  = Math.min(baseRef * n.ltv, inversionTotal);
    const equity = Math.max(inversionTotal - deuda, 0);

    // Préstamo promotor: tipo bullet, intereses se acumulan y se devuelve principal
    // a la venta. Coste financiero = deuda × tipo × años de operación.
    const costeFinanciero = n.id === 'sin' ? 0 : deuda * interes * anos;
    const margenApalancado = margenBruto - costeFinanciero;
    const is = Math.max(margenApalancado, 0) * isPct;
    const beneficioNeto = margenApalancado - is;
    const retornoNeto = equity + beneficioNeto;
    const tir = tirDosFlujos(equity, retornoNeto, anos);
    const moic = equity > 0 ? retornoNeto / equity : null;

    if (n.id === 'sin') {
      return {
        id: n.id, label: n.label, ltv: 0, deuda: 0, equity: inversionTotal,
        equityLiberado: 0, cuotaMensual: null, servicioDeudaAnual: null,
        costeFinancieroTotal: null, dscr: null,
        rentabilidadEquity: tir, moic, tir,
      };
    }

    return {
      id: n.id, label: n.label, ltv: n.ltv, deuda, equity,
      equityLiberado: equitySin - equity,
      cuotaMensual: null, servicioDeudaAnual: null,
      costeFinancieroTotal: costeFinanciero, dscr: null,
      rentabilidadEquity: tir, moic, tir,
    };
  });

  return {
    aplica: true, tipo: 'compra_venta', yaFinanciado, inversionTotal,
    baseReferenciaLtv: baseRef, rentabilidadActivo: roiAnual,
    tipoInteres: interes, apalancamientoPositivo: roiAnual > interes,
    opciones, motivoNoAplica: null,
  };
}

// ── Punto de entrada ──────────────────────────────────────────────────────────

export function simularFinanciacion(
  a: AnalisisFinanciero,
  fechaInicio: string | null,
  fechaSalida: string | null,
  sup: SupuestosFinanciacion,
): ResultadoSimulacion {
  if (a.tipo_analisis === 'renta')        return simularRenta(a, fechaInicio, fechaSalida, sup);
  if (a.tipo_analisis === 'compra_venta') return simularCompraVenta(a, fechaInicio, fechaSalida, sup);
  return {
    aplica: false, tipo: null, yaFinanciado: false, inversionTotal: null,
    baseReferenciaLtv: null, rentabilidadActivo: null, tipoInteres: sup.tipoInteresPct / 100,
    apalancamientoPositivo: null, opciones: [],
    motivoNoAplica: 'La simulación de financiación solo aplica a proyectos en renta o compra-venta.',
  };
}
