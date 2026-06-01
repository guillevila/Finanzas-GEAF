/// <reference types="vite/client" />
// ── metricasProyectoApi.ts ─────────────────────────────────────────────────────
// Helper de lectura/escritura para el módulo de métricas por proyecto.
// Todas las queries se hacen directamente a Supabase REST API.

import type { FlujoProyectoConsolidado, MetricasProyectoResumen } from '@alsari/types';
import type { AnalisisFinanciero } from './analisisFinanciero';

// ── Auth / Supabase client ─────────────────────────────────────────────────────
// Nota: bloque de auth duplicado de proyectosApi.ts — deuda técnica conocida.
// Migrar a @alsari/supabase-client cuando esté disponible el cliente tipado.

const SB_URL = 'https://swtyxysvnfcfxziclteq.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3dHl4eXN2bmZjZnh6aWNsdGVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0MzA4NzMsImV4cCI6MjA5MjAwNjg3M30.aSHBdsXyT-TAdA7rv79qZFbLyMjVd25kX1E0GwBZTQ8';

function getJwt(): string {
  const key = (import.meta.env?.['VITE_SUPABASE_ANON_KEY'] as string | undefined) ?? SB_KEY;
  const winToken = (typeof window !== 'undefined')
    && (window as Window & { alsariToken?: string }).alsariToken;
  if (winToken) return winToken;
  try {
    const base = (import.meta.env?.['VITE_SUPABASE_URL'] as string | undefined) ?? SB_URL;
    const ref  = new URL(base).hostname.split('.')[0] ?? '';
    const stored = localStorage.getItem(`sb-${ref}-auth-token`);
    if (stored) {
      const parsed = JSON.parse(stored) as { access_token?: string };
      if (parsed.access_token) return parsed.access_token;
    }
  } catch { /* ignore */ }
  return key;
}

function sbUrl(path: string): string {
  const base = (import.meta.env?.['VITE_SUPABASE_URL'] as string | undefined) ?? SB_URL;
  return `${base}/rest/v1/${path}`;
}

function headers(extra?: Record<string, string>): HeadersInit {
  const key = (import.meta.env?.['VITE_SUPABASE_ANON_KEY'] as string | undefined) ?? SB_KEY;
  return {
    apikey: key,
    Authorization: `Bearer ${getJwt()}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

async function req<T>(url: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(url, { ...opts, headers: headers(opts.headers as Record<string, string> | undefined) });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : []) as T;
}

// ── API pública ───────────────────────────────────────────────────────────────

/**
 * Devuelve las métricas resumen de un proyecto (vista metricas_proyecto_resumen).
 * Retorna null si el proyecto no existe o no tiene datos.
 */
export async function getMetricasProyectoResumen(
  proyectoId: string
): Promise<MetricasProyectoResumen | null> {
  const url = sbUrl('metricas_proyecto_resumen') +
    `?proyecto_id_ref=eq.${encodeURIComponent(proyectoId)}&limit=1`;
  const rows = await req<MetricasProyectoResumen[]>(url);
  return rows[0] ?? null;
}

/**
 * Devuelve los flujos consolidados de un proyecto (vista flujos_proyecto_consolidados).
 * Opciones de filtrado: soloReales, soloPendientes, fuente.
 */
export async function getFlujosProyectoConsolidados(
  proyectoId: string,
  opciones?: {
    soloReales?: boolean;
    soloPendientes?: boolean;
    fuente?: 'flujo_manual' | 'presupuesto_pago' | 'factura_recibida';
  }
): Promise<FlujoProyectoConsolidado[]> {
  let url = sbUrl('flujos_proyecto_consolidados') +
    `?proyecto_id_ref=eq.${encodeURIComponent(proyectoId)}&order=fecha.asc`;
  if (opciones?.soloReales)     url += '&es_real=eq.true';
  if (opciones?.soloPendientes) url += '&es_previsto=eq.true';
  if (opciones?.fuente)         url += `&fuente=eq.${opciones.fuente}`;
  return req<FlujoProyectoConsolidado[]>(url);
}

/**
 * Devuelve el análisis financiero parametrizado de un proyecto.
 * Retorna null si no existe registro para ese proyecto.
 */
export async function getAnalisisFinancieroProyecto(
  proyectoId: string
): Promise<AnalisisFinanciero | null> {
  const url = sbUrl('proyecto_analisis_financiero') +
    `?proyecto_id=eq.${encodeURIComponent(proyectoId)}&limit=1`;
  const rows = await req<AnalisisFinanciero[]>(url);
  return rows[0] ?? null;
}

/**
 * Crea o actualiza el análisis financiero de un proyecto (upsert por proyecto_id).
 * Retorna el registro guardado con todos sus campos.
 */
export async function upsertAnalisisFinancieroProyecto(
  proyectoId: string,
  data: Partial<AnalisisFinanciero>
): Promise<AnalisisFinanciero> {
  const url = sbUrl('proyecto_analisis_financiero') + '?on_conflict=proyecto_id';
  const payload = { ...data, proyecto_id: proyectoId };
  const rows = await req<AnalisisFinanciero[]>(url, {
    method: 'POST',
    body: JSON.stringify(payload),
    headers: { Prefer: 'return=representation,resolution=merge-duplicates' },
  });
  if (!rows[0]) throw new Error('No se pudo guardar el análisis financiero');
  return rows[0];
}
