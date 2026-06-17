// ── rentaInsights.ts ───────────────────────────────────────────────────────────
// Capa de "lectura ejecutiva" para análisis de renta patrimonial:
//   · Veredicto automático (Atractivo / Defensivo / Agresivo / Revisar)
//   · Calidad del dato (Alta / Media / Baja + desglose completos/estimados/faltantes)
// Es una ayuda interna de análisis, NO una recomendación de inversión definitiva.

import type { AnalisisFinanciero } from './analisisFinanciero';
import type { KpisRentaExtended } from './analisisFinanciero';

// ── Veredicto ─────────────────────────────────────────────────────────────────

export type VeredictoTipo = 'Atractivo' | 'Defensivo' | 'Agresivo' | 'Revisar';

export type Veredicto = {
  tipo: VeredictoTipo;
  motivo: string;       // una línea en lenguaje simple
  bullets: string[];    // 3-5 razones
};

export function evaluarVeredictoRenta(
  a: AnalisisFinanciero,
  k: KpisRentaExtended,
  calidadScore: number,
  faltantesCriticos: string[],
): Veredicto {
  const tasa      = k.tasaDescuentoUsada ?? a.tasa_descuento ?? 0.08;
  const tieneDeuda = (a.deuda_hipotecaria ?? 0) > 0;
  const tir       = k.tirConResidual;
  const van       = k.van;
  const dscr      = k.dscr;
  const cashflow  = k.noIAnual != null ? k.noIAnual - (k.servicioDeudaAnual ?? 0) : null;
  const ltv       = k.ltv;
  const yieldNeto = k.yieldNetoCoste;

  const bullets: string[] = [];

  // ── Señales de "Revisar" (bloqueantes) ──────────────────────────────────────
  const motivosRevisar: string[] = [];
  if (van != null && van < 0) motivosRevisar.push('El VAN es negativo: no crea valor por encima de la tasa exigida.');
  if (cashflow != null && cashflow < 0) motivosRevisar.push('La caja anual es negativa: el activo no se autofinancia.');
  if (tieneDeuda && dscr != null && dscr < 1.1) motivosRevisar.push('El DSCR es bajo: la renta apenas cubre la cuota de deuda.');
  if (faltantesCriticos.length > 0) motivosRevisar.push(`Faltan datos clave: ${faltantesCriticos.slice(0, 3).join(', ')}.`);
  if (k.tirSinDatos) motivosRevisar.push('No hay datos suficientes (horizonte o valor residual) para una TIR fiable.');
  // Valor residual demasiado determinante: el residual pesa > 60% del valor de la TIR
  const residualDeterminante = k.valorResidualUsado != null && k.inversionTotal != null
    && k.valorResidualUsado > k.inversionTotal * 1.6;

  if (motivosRevisar.length > 0 || calidadScore < 45) {
    return {
      tipo: 'Revisar',
      motivo: motivosRevisar[0] ?? 'Faltan datos importantes para fiarse del análisis.',
      bullets: [
        ...motivosRevisar.slice(0, 4),
        ...(calidadScore < 45 ? [`Calidad del dato baja (${calidadScore}%): completa el análisis antes de decidir.`] : []),
      ].slice(0, 5),
    };
  }

  // ── Clasificación entre Atractivo / Defensivo / Agresivo ────────────────────
  const tirSuperaTasa = tir != null && tir > tasa;
  const vanPositivo   = van != null && van > 0;
  const cashflowOk    = cashflow != null && cashflow >= 0;
  const dscrHolgado   = !tieneDeuda || (dscr != null && dscr >= 1.3);
  const ltvAlto       = ltv != null && ltv > 0.7;
  const dscrAjustado  = tieneDeuda && dscr != null && dscr >= 1.1 && dscr < 1.3;

  // Agresivo: retorno bueno pero apoyado en deuda alta / DSCR ajustado / residual determinante
  if (tirSuperaTasa && (ltvAlto || dscrAjustado || residualDeterminante)) {
    if (ltvAlto) bullets.push(`Apalancamiento alto (LTV ${(ltv! * 100).toFixed(0)}%): amplifica retorno y riesgo.`);
    if (dscrAjustado) bullets.push(`DSCR ajustado (${dscr!.toFixed(2)}x): poco margen ante imprevistos.`);
    if (residualDeterminante) bullets.push('La rentabilidad depende mucho del valor residual estimado.');
    if (tir != null) bullets.push(`TIR ${(tir * 100).toFixed(1)}% por encima de la tasa exigida (${(tasa * 100).toFixed(1)}%).`);
    if (cashflowOk) bullets.push('La caja anual es positiva.');
    return { tipo: 'Agresivo', motivo: 'Buen retorno, pero depende de apalancamiento o de supuestos exigentes.', bullets: bullets.slice(0, 5) };
  }

  // Atractivo: TIR > tasa, VAN > 0, caja positiva y DSCR holgado
  if (tirSuperaTasa && vanPositivo && cashflowOk && dscrHolgado) {
    if (tir != null) bullets.push(`TIR ${(tir * 100).toFixed(1)}% supera la tasa exigida (${(tasa * 100).toFixed(1)}%).`);
    if (van != null) bullets.push(`VAN positivo (${Math.round(van).toLocaleString('es-ES')} €): crea valor.`);
    bullets.push('La caja anual es positiva: el activo se autofinancia.');
    if (tieneDeuda && dscr != null) bullets.push(`DSCR holgado (${dscr.toFixed(2)}x): la renta cubre la deuda con margen.`);
    if (yieldNeto != null) bullets.push(`Rentabilidad neta sobre coste del ${(yieldNeto * 100).toFixed(1)}%.`);
    return { tipo: 'Atractivo', motivo: 'Rentabilidad por encima del umbral exigido, con caja sana.', bullets: bullets.slice(0, 5) };
  }

  // Defensivo: rentabilidad moderada, bajo riesgo, poca o ninguna deuda, caja estable
  bullets.push(yieldNeto != null ? `Rentabilidad neta moderada (${(yieldNeto * 100).toFixed(1)}% sobre coste).` : 'Rentabilidad moderada.');
  bullets.push(tieneDeuda ? (ltv != null ? `Apalancamiento contenido (LTV ${(ltv * 100).toFixed(0)}%).` : 'Apalancamiento contenido.') : 'Sin deuda: riesgo financiero bajo.');
  if (cashflowOk) bullets.push('Caja anual estable y positiva.');
  if (van != null) bullets.push(van >= 0 ? 'VAN en torno a cero o positivo.' : 'VAN ligeramente negativo a la tasa exigida.');
  return { tipo: 'Defensivo', motivo: 'Perfil conservador: rentabilidad moderada y riesgo bajo.', bullets: bullets.slice(0, 5) };
}

// ── Calidad del dato ──────────────────────────────────────────────────────────

export type CalidadNivel = 'Alta' | 'Media' | 'Baja';

export type CampoCalidad = { label: string; estado: 'completo' | 'estimado' | 'faltante'; critico: boolean };

export type CalidadDato = {
  score: number;            // 0-100
  nivel: CalidadNivel;
  campos: CampoCalidad[];
  completos: string[];
  estimados: string[];
  faltantes: string[];
  faltantesCriticos: string[];
};

// Definición de los campos que componen la calidad del análisis de renta.
// `peso` pondera su importancia; `critico` marca los que, si faltan, impiden
// fiarse del análisis.
type DefCampo = {
  label: string;
  peso: number;
  critico?: boolean;
  estado: (a: AnalisisFinanciero) => 'completo' | 'estimado' | 'faltante';
};

const tiene = (v: number | null | undefined) => v != null && v !== 0;

export function evaluarCalidadRenta(a: AnalisisFinanciero): CalidadDato {
  const tieneDeuda = (a.deuda_hipotecaria ?? 0) > 0;

  const defs: DefCampo[] = [
    { label: 'Coste de compra',            peso: 3, critico: true,  estado: a => tiene(a.precio_adquisicion) ? 'completo' : 'faltante' },
    { label: 'Gastos de adquisición',      peso: 1,                 estado: a => tiene(a.gastos_adquisicion) ? 'completo' : 'faltante' },
    { label: 'CAPEX inicial',              peso: 1,                 estado: a => tiene(a.capex_inicial) ? 'completo' : 'faltante' },
    { label: 'Valor actual estimado',      peso: 2,                 estado: a => tiene(a.valoracion_actual) ? 'completo' : 'faltante' },
    { label: 'Renta mensual',              peso: 3, critico: true,  estado: a => tiene(a.renta_mensual_bruta) ? 'completo' : 'faltante' },
    { label: 'Ocupación',                  peso: 1,                 estado: a => a.tasa_ocupacion_prevista_pct != null ? 'completo' : 'estimado' },
    { label: 'Gastos operativos',          peso: 2,                 estado: a => tiene(a.gastos_operativos_anuales) ? 'completo' : 'faltante' },
    { label: 'IBI',                        peso: 1,                 estado: a => tiene(a.ibi_anual) ? 'completo' : 'faltante' },
    { label: 'Seguro',                     peso: 1,                 estado: a => tiene(a.seguro_anual) ? 'completo' : 'faltante' },
    { label: 'CAPEX de mantenimiento',     peso: 1,                 estado: a => tiene(a.capex_mantenimiento_anual) ? 'completo' : 'faltante' },
    { label: 'Estructura de capital (deuda)', peso: 1,               estado: a => a.deuda_hipotecaria != null ? 'completo' : 'estimado' },
    { label: 'Tasa de descuento',          peso: 2, critico: true,  estado: a => a.tasa_descuento != null ? 'completo' : 'estimado' },
    { label: 'Horizonte de análisis',      peso: 2,                 estado: a => a.horizonte_analisis_anios != null ? 'completo' : 'estimado' },
    { label: 'Método de valor residual',   peso: 2, critico: true,  estado: a => a.metodo_valor_residual != null ? 'completo' : 'estimado' },
    { label: 'Superficie (m²)',            peso: 1,                 estado: a => tiene(a.superficie_arrendable_m2) ? 'completo' : 'faltante' },
  ];

  // Campos de deuda solo cuentan si hay deuda registrada
  if (tieneDeuda) {
    defs.push(
      { label: 'Cuota / servicio de deuda', peso: 2, critico: true, estado: a => tiene(a.cuota_hipoteca_mensual) || tiene(a.tipo_interes_deuda_pct) ? 'completo' : 'faltante' },
      { label: 'Tipo de interés de deuda',  peso: 1,                estado: a => tiene(a.tipo_interes_deuda_pct) ? 'completo' : 'estimado' },
      { label: 'Plazo restante',            peso: 1,                estado: a => tiene(a.plazo_restante_anios) ? 'completo' : 'estimado' },
    );
  }

  // Fiscalidad: si está activada, sus campos suman; si no, no penaliza
  if (a.aplicar_fiscalidad === true) {
    defs.push(
      { label: 'Tipo de IS',                peso: 1, estado: a => tiene(a.impuesto_sociedades_pct) ? 'completo' : 'estimado' },
      { label: 'Amortización fiscal',       peso: 1, estado: a => tiene(a.amortizacion_fiscal_anual) ? 'completo' : 'faltante' },
      { label: 'Costes de venta',           peso: 1, estado: a => tiene(a.costes_venta_pct) ? 'completo' : 'estimado' },
    );
  }

  const campos: CampoCalidad[] = defs.map(d => ({ label: d.label, estado: d.estado(a), critico: !!d.critico }));

  // Puntuación: completo = peso, estimado = 60% del peso, faltante = 0
  const pesoTotal = defs.reduce((s, d) => s + d.peso, 0);
  const pesoObtenido = defs.reduce((s, d) => {
    const e = d.estado(a);
    return s + (e === 'completo' ? d.peso : e === 'estimado' ? d.peso * 0.6 : 0);
  }, 0);
  const score = pesoTotal > 0 ? Math.round((pesoObtenido / pesoTotal) * 100) : 0;
  const nivel: CalidadNivel = score >= 80 ? 'Alta' : score >= 55 ? 'Media' : 'Baja';

  const completos = campos.filter(c => c.estado === 'completo').map(c => c.label);
  const estimados = campos.filter(c => c.estado === 'estimado').map(c => c.label);
  const faltantes = campos.filter(c => c.estado === 'faltante').map(c => c.label);
  const faltantesCriticos = campos.filter(c => c.estado === 'faltante' && c.critico).map(c => c.label);

  return { score, nivel, campos, completos, estimados, faltantes, faltantesCriticos };
}
