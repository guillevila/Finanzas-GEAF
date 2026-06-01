/// <reference types="vite/client" />
// Helper de escenarios financieros por proyecto.
// Cada escenario almacena parámetros modificados + KPIs calculados en JSONB.

import type { EscenarioFinanciero, EscenarioTipo } from '@alsari/types';
import type { AnalisisFinanciero, TipoAnalisis } from './analisisFinanciero';
import {
  calcKpisCV, calcKpisRentaExtended, calcKpisAlternativo,
  calcKpisExplotacion, calcKpisPrestamo, calcKpisCapexInterno,
} from './analisisFinanciero';

// ── Auth / Supabase client ─────────────────────────────────────────────────────

const SB_URL = 'https://swtyxysvnfcfxziclteq.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3dHl4eXN2bmZjZnh6aWNsdGVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0MzA4NzMsImV4cCI6MjA5MjAwNjg3M30.aSHBdsXyT-TAdA7rv79qZFbLyMjVd25kX1E0GwBZTQ8';

function getJwt(): string {
  const key = (import.meta.env?.['VITE_SUPABASE_ANON_KEY'] as string | undefined) ?? SB_KEY;
  const w = typeof window !== 'undefined' ? (window as Window & { alsariToken?: string }) : null;
  if (w?.alsariToken) return w.alsariToken;
  try {
    const base = (import.meta.env?.['VITE_SUPABASE_URL'] as string | undefined) ?? SB_URL;
    const ref  = new URL(base).hostname.split('.')[0] ?? '';
    const s = localStorage.getItem(`sb-${ref}-auth-token`);
    if (s) { const p = JSON.parse(s) as { access_token?: string }; if (p.access_token) return p.access_token; }
  } catch { /* ignore */ }
  return key;
}

function sbUrl(path: string): string {
  return `${(import.meta.env?.['VITE_SUPABASE_URL'] as string | undefined) ?? SB_URL}/rest/v1/${path}`;
}

function hdrs(extra?: Record<string, string>): HeadersInit {
  const key = (import.meta.env?.['VITE_SUPABASE_ANON_KEY'] as string | undefined) ?? SB_KEY;
  return { apikey: key, Authorization: `Bearer ${getJwt()}`, 'Content-Type': 'application/json', ...extra };
}

async function req<T>(url: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(url, { ...opts, headers: hdrs(opts.headers as Record<string, string> | undefined) });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : []) as T;
}

// ── Generación local de escenarios ────────────────────────────────────────────

type EscenarioDelta = Partial<AnalisisFinanciero>;

function applyDelta(base: AnalisisFinanciero, delta: EscenarioDelta): AnalisisFinanciero {
  const merged = { ...base };
  for (const [k, v] of Object.entries(delta)) {
    if (v !== undefined) (merged as Record<string, unknown>)[k] = v;
  }
  return merged;
}

function pct(val: number | null | undefined, d: number): number | null {
  return val != null ? val * (1 + d) : null;
}

function calcResultado(a: AnalisisFinanciero, fechaInicio: string | null, fechaSalida: string | null): Record<string, unknown> {
  const tipo = a.tipo_analisis;
  if (tipo === 'compra_venta') {
    const k = calcKpisCV(a, fechaInicio, fechaSalida, a.superficie_arrendable_m2 ?? null);
    return { inversionTotal: k.inversionTotal, margenBruto: k.margenBruto, margenPct: k.margenPct, moic: k.moic, tirEquity: k.tirEquity, van: k.van };
  }
  if (tipo === 'renta') {
    const k = calcKpisRentaExtended(a, fechaInicio, fechaSalida);
    return { noIAnual: k.noIAnual, yieldNetoCoste: k.yieldNetoCoste, yieldNetoValorActual: k.yieldNetoValorActual, cashOnCash: k.cashOnCash, dscr: k.dscr, tirConResidual: k.tirConResidual, valorReversion: k.valorReversion };
  }
  if (tipo === 'explotacion') {
    const k = calcKpisExplotacion(a);
    return { ebitdaAnual: k.ebitdaAnual, margenEbitda: k.margenEbitda, fcfAnual: k.fcfAnual, paybackOperativo: k.paybackOperativo, breakEvenIngresos: k.breakEvenIngresos };
  }
  if (tipo === 'prestamo') {
    const k = calcKpisPrestamo(a);
    return { cuotaMensual: k.cuotaMensual, interesTotales: k.interesTotales, perdidaEsperada: k.perdidaEsperada, tirInstrumento: k.tirInstrumento };
  }
  if (tipo === 'capex_interno') {
    const k = calcKpisCapexInterno(a);
    return { paybackCapex: k.paybackCapex, vanCapex: k.vanCapex, tirCapex: k.tirCapex, depreciacionAnual: k.depreciacionAnual, valorResidual: k.valorResidual };
  }
  if (tipo === 'alternativo') {
    const k = calcKpisAlternativo(a, fechaInicio, fechaSalida);
    return { moic: k.moic, tirEquity: k.tirEquity, van: k.van, margenLatente: k.margenLatente };
  }
  return {};
}

export type EscenarioGenerado = {
  escenario: EscenarioTipo;
  nombre: string;
  parametros: AnalisisFinanciero;
  resultado: Record<string, unknown>;
};

export function generarEscenariosDesdeAnalisis(
  a: AnalisisFinanciero,
  fechaInicio: string | null = null,
  fechaSalida: string | null = null,
): EscenarioGenerado[] {
  const tipo = a.tipo_analisis;
  let deltaConservador: EscenarioDelta;
  let deltaOptimista:   EscenarioDelta;

  const n = (v: number | null | undefined, fn: (x: number) => number): number | null =>
    v != null ? fn(v) : null;

  if (tipo === 'renta') {
    deltaConservador = {
      renta_mensual_bruta:          pct(a.renta_mensual_bruta, -0.10),
      gastos_operativos_anuales:    pct(a.gastos_operativos_anuales, 0.10),
      tasa_ocupacion_prevista_pct:  n(a.tasa_ocupacion_prevista_pct, v => Math.max(0, v - 5)),
      valoracion_actual:            pct(a.valoracion_actual, -0.10),
      cap_rate_salida_pct:          n(a.cap_rate_salida_pct, v => v + 0.5),
    };
    deltaOptimista = {
      renta_mensual_bruta:          pct(a.renta_mensual_bruta, 0.10),
      tasa_ocupacion_prevista_pct:  n(a.tasa_ocupacion_prevista_pct, v => Math.min(100, v + 3)),
      valoracion_actual:            pct(a.valoracion_actual, 0.10),
      cap_rate_salida_pct:          n(a.cap_rate_salida_pct, v => Math.max(0.5, v - 0.25)),
    };
  } else if (tipo === 'compra_venta') {
    deltaConservador = {
      precio_venta_previsto:        pct(a.precio_venta_previsto, -0.10),
      presupuesto_obra:             pct(a.presupuesto_obra, 0.10),
      gastos_venta:                 pct(a.gastos_venta, 0.05),
      plazo_ejecucion_obra_meses:   n(a.plazo_ejecucion_obra_meses, v => v + 6),
    };
    deltaOptimista = {
      precio_venta_previsto:        pct(a.precio_venta_previsto, 0.07),
      plazo_ejecucion_obra_meses:   n(a.plazo_ejecucion_obra_meses, v => Math.max(0, v - 3)),
    };
  } else if (tipo === 'explotacion') {
    deltaConservador = {
      ingresos_anuales_previstos:   pct(a.ingresos_anuales_previstos, -0.15),
      costes_variables_pct:         n(a.costes_variables_pct, v => v + 5),
      costes_fijos_anuales:         pct(a.costes_fijos_anuales, 0.10),
      tasa_crecimiento_anual_pct:   0,
    };
    deltaOptimista = {
      ingresos_anuales_previstos:   pct(a.ingresos_anuales_previstos, 0.15),
      costes_variables_pct:         n(a.costes_variables_pct, v => Math.max(0, v - 2)),
      tasa_crecimiento_anual_pct:   a.tasa_crecimiento_anual_pct != null ? a.tasa_crecimiento_anual_pct + 2 : 2,
    };
  } else if (tipo === 'prestamo') {
    deltaConservador = {
      probabilidad_impago_pct:      n(a.probabilidad_impago_pct, v => v * 2),
      lgd_pct:                      n(a.lgd_pct, v => Math.min(100, v + 10)),
    };
    deltaOptimista = {
      probabilidad_impago_pct:      n(a.probabilidad_impago_pct, v => v * 0.70),
      lgd_pct:                      n(a.lgd_pct, v => Math.max(0, v - 10)),
    };
  } else if (tipo === 'capex_interno') {
    deltaConservador = {
      beneficio_esperado_anual:     pct(a.beneficio_esperado_anual, -0.20),
      vida_util_activo_anios:       n(a.vida_util_activo_anios, v => Math.max(1, v - 1)),
      precio_adquisicion:           pct(a.precio_adquisicion, 0.10),
    };
    deltaOptimista = {
      beneficio_esperado_anual:     pct(a.beneficio_esperado_anual, 0.20),
      vida_util_activo_anios:       n(a.vida_util_activo_anios, v => v + 1),
    };
  } else {
    // alternativo
    deltaConservador = { retorno_previsto_total: pct(a.retorno_previsto_total, -0.20) };
    deltaOptimista   = { retorno_previsto_total: pct(a.retorno_previsto_total, 0.15) };
  }

  const paramBase         = { ...a };
  const paramConservador  = applyDelta(a, deltaConservador);
  const paramOptimista    = applyDelta(a, deltaOptimista);

  return [
    { escenario: 'conservador', nombre: 'Conservador', parametros: paramConservador, resultado: calcResultado(paramConservador, fechaInicio, fechaSalida) },
    { escenario: 'base',        nombre: 'Base',         parametros: paramBase,        resultado: calcResultado(paramBase, fechaInicio, fechaSalida) },
    { escenario: 'optimista',   nombre: 'Optimista',    parametros: paramOptimista,   resultado: calcResultado(paramOptimista, fechaInicio, fechaSalida) },
  ];
}

// ── API remota ────────────────────────────────────────────────────────────────

export async function getEscenariosProyecto(
  proyectoId: string,
  tipoAnalisis: TipoAnalisis
): Promise<EscenarioFinanciero[]> {
  const url = sbUrl('proyecto_escenarios_financieros') +
    `?proyecto_id_ref=eq.${encodeURIComponent(proyectoId)}&tipo_analisis=eq.${tipoAnalisis}&order=escenario.asc`;
  return req<EscenarioFinanciero[]>(url);
}

export async function upsertEscenarioProyecto(
  proyectoId: string,
  tipoAnalisis: TipoAnalisis,
  escenario: EscenarioTipo,
  nombre: string,
  parametros: Record<string, unknown>,
  resultado: Record<string, unknown>
): Promise<EscenarioFinanciero> {
  const url = sbUrl('proyecto_escenarios_financieros');
  const payload = { proyecto_id_ref: proyectoId, tipo_analisis: tipoAnalisis, escenario, nombre, parametros, resultado, updated_at: new Date().toISOString() };
  const rows = await req<EscenarioFinanciero[]>(url, {
    method: 'POST',
    body: JSON.stringify(payload),
    headers: { Prefer: 'return=representation,resolution=merge-duplicates' },
  });
  if (!rows[0]) throw new Error('No se pudo guardar el escenario');
  return rows[0];
}

export async function deleteEscenariosProyecto(
  proyectoId: string,
  tipoAnalisis: TipoAnalisis
): Promise<void> {
  await req(
    sbUrl(`proyecto_escenarios_financieros?proyecto_id_ref=eq.${encodeURIComponent(proyectoId)}&tipo_analisis=eq.${tipoAnalisis}`),
    { method: 'DELETE' }
  );
}
