/// <reference types="vite/client" />
import type { ProyectoObjetivo, ProyectoKR, ProyectoTarea, TareaColumna, TareaRecurrencia, ObjetivoEstado } from '@alsari/types';

// ── Auth / Supabase client ─────────────────────────────────────────────────────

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

// ── Proyectos (lectura desde tabla proyectos) ──────────────────────────────────

export type ProyectoRow = {
  id_ref: string;
  nombre: string;
  sociedad_tenedora: string | null;
  estado: string | null;
  fecha_inicio: string | null;
  fecha_prevista_salida: string | null;
  tipo_activo: string | null;
  ubicacion: string | null;
};

export async function getProyectos(): Promise<ProyectoRow[]> {
  const url = sbUrl('proyectos') + '?select=id_ref,nombre,sociedad_tenedora,estado,fecha_inicio,fecha_prevista_salida,tipo_activo,ubicacion&order=nombre.asc';
  return req<ProyectoRow[]>(url);
}

// ── proyecto_sociedades (propiedad parcial) ────────────────────────────────────

export type ProyectoSociedadRow = {
  proyecto_id_ref: string;
  sociedad_id_ref: string;
  porcentaje: number;
};

export async function getParticipacionesByProyecto(proyectoIdRef: string): Promise<ProyectoSociedadRow[]> {
  const url = sbUrl('proyecto_sociedades') + `?proyecto_id_ref=eq.${encodeURIComponent(proyectoIdRef)}&order=porcentaje.desc`;
  return req<ProyectoSociedadRow[]>(url);
}

export async function setParticipaciones(
  proyectoIdRef: string,
  participaciones: { sociedad_id_ref: string; porcentaje: number }[]
): Promise<void> {
  // Borra las existentes y vuelve a insertar (upsert completo)
  await req(sbUrl(`proyecto_sociedades?proyecto_id_ref=eq.${encodeURIComponent(proyectoIdRef)}`), { method: 'DELETE' });
  if (participaciones.length > 0) {
    const rows = participaciones.map(p => ({ proyecto_id_ref: proyectoIdRef, ...p }));
    await req(sbUrl('proyecto_sociedades'), {
      method: 'POST',
      body: JSON.stringify(rows),
      headers: { Prefer: 'return=minimal' },
    });
  }
}

// ── Crear / editar / eliminar proyectos ───────────────────────────────────────

export type ProyectoCreate = {
  id_ref: string;
  nombre: string;
  sociedad_tenedora?: string | null;
  tipo_activo?: string | null;
  ubicacion?: string | null;
  estado?: string;
  fecha_inicio?: string | null;
  fecha_prevista_salida?: string | null;
};

export async function createProyecto(data: ProyectoCreate): Promise<ProyectoRow> {
  const url = sbUrl('proyectos');
  const [item] = await req<ProyectoRow[]>(url, {
    method: 'POST',
    body: JSON.stringify({ estado: 'activo', ...data }),
    headers: { Prefer: 'return=representation' },
  });
  return item!;
}

export async function updateProyecto(idRef: string, data: Partial<Omit<ProyectoCreate, 'id_ref'>>): Promise<void> {
  await req(sbUrl(`proyectos?id_ref=eq.${encodeURIComponent(idRef)}`), {
    method: 'PATCH',
    body: JSON.stringify(data),
    headers: { Prefer: 'return=minimal' },
  });
}

export async function deleteProyecto(idRef: string): Promise<void> {
  await req(sbUrl(`proyectos?id_ref=eq.${encodeURIComponent(idRef)}`), { method: 'DELETE' });
}

// ── Totales presupuestarios por proyecto ──────────────────────────────────────

export type TotalesProyecto = {
  proyecto_id_ref: string;
  total_presupuestado: number;
  total_pagado: number;
  total_pendiente: number;
};

export async function getTotalesByProyecto(): Promise<TotalesProyecto[]> {
  const url = sbUrl('presupuesto_totales_por_proyecto') + '?select=*';
  return req<TotalesProyecto[]>(url);
}

// ── Objetivos OKR ─────────────────────────────────────────────────────────────

export async function getObjetivos(proyecto_id: string): Promise<ProyectoObjetivo[]> {
  const url = sbUrl('proyecto_objetivos') +
    `?proyecto_id=eq.${encodeURIComponent(proyecto_id)}&order=orden.asc,created_at.asc`;
  return req<ProyectoObjetivo[]>(url);
}

export async function createObjetivo(data: {
  proyecto_id: string;
  titulo: string;
  descripcion?: string;
  fecha_objetivo?: string;
  orden?: number;
}): Promise<ProyectoObjetivo> {
  const url = sbUrl('proyecto_objetivos');
  const [item] = await req<ProyectoObjetivo[]>(url, {
    method: 'POST',
    body: JSON.stringify(data),
    headers: { Prefer: 'return=representation' },
  });
  return item!;
}

export async function updateObjetivo(id: string, data: Partial<{
  titulo: string;
  descripcion: string;
  fecha_objetivo: string;
  estado: ObjetivoEstado;
  orden: number;
}>): Promise<void> {
  await req(sbUrl(`proyecto_objetivos?id=eq.${id}`), {
    method: 'PATCH',
    body: JSON.stringify(data),
    headers: { Prefer: 'return=minimal' },
  });
}

export async function deleteObjetivo(id: string): Promise<void> {
  await req(sbUrl(`proyecto_objetivos?id=eq.${id}`), { method: 'DELETE' });
}

// ── Key Results ───────────────────────────────────────────────────────────────

export async function getKRs(objetivo_id: string): Promise<ProyectoKR[]> {
  const url = sbUrl('proyecto_kr') +
    `?objetivo_id=eq.${objetivo_id}&order=orden.asc,created_at.asc`;
  return req<ProyectoKR[]>(url);
}

export async function getKRsByProyecto(proyecto_id: string): Promise<ProyectoKR[]> {
  const url = sbUrl('proyecto_kr') +
    `?proyecto_id=eq.${encodeURIComponent(proyecto_id)}&order=orden.asc`;
  return req<ProyectoKR[]>(url);
}

export async function createKR(data: {
  objetivo_id: string;
  proyecto_id: string;
  titulo: string;
  unidad: string;
  valor_objetivo?: number;
  valor_actual?: number;
  orden?: number;
}): Promise<ProyectoKR> {
  const [item] = await req<ProyectoKR[]>(sbUrl('proyecto_kr'), {
    method: 'POST',
    body: JSON.stringify(data),
    headers: { Prefer: 'return=representation' },
  });
  return item!;
}

export async function updateKR(id: string, data: Partial<{
  titulo: string;
  unidad: string;
  valor_objetivo: number;
  valor_actual: number;
  completado: boolean;
  orden: number;
}>): Promise<void> {
  await req(sbUrl(`proyecto_kr?id=eq.${id}`), {
    method: 'PATCH',
    body: JSON.stringify({ ...data, updated_at: new Date().toISOString() }),
    headers: { Prefer: 'return=minimal' },
  });
}

export async function deleteKR(id: string): Promise<void> {
  await req(sbUrl(`proyecto_kr?id=eq.${id}`), { method: 'DELETE' });
}

// ── Tareas Kanban ─────────────────────────────────────────────────────────────

export async function getTareas(proyecto_id: string): Promise<ProyectoTarea[]> {
  const url = sbUrl('proyecto_tareas') +
    `?proyecto_id=eq.${encodeURIComponent(proyecto_id)}&order=orden.asc,created_at.asc`;
  return req<ProyectoTarea[]>(url);
}

export async function createTarea(data: {
  proyecto_id: string;
  titulo: string;
  descripcion?: string;
  columna?: TareaColumna;
  categoria?: string;
  fecha_limite?: string;
  recurrencia?: TareaRecurrencia;
  orden?: number;
}): Promise<ProyectoTarea> {
  const [item] = await req<ProyectoTarea[]>(sbUrl('proyecto_tareas'), {
    method: 'POST',
    body: JSON.stringify(data),
    headers: { Prefer: 'return=representation' },
  });
  return item!;
}

export async function updateTarea(id: string, data: Partial<{
  titulo: string;
  descripcion: string;
  columna: TareaColumna;
  categoria: string;
  fecha_limite: string;
  recurrencia: TareaRecurrencia;
  orden: number;
}>): Promise<void> {
  await req(sbUrl(`proyecto_tareas?id=eq.${id}`), {
    method: 'PATCH',
    body: JSON.stringify({ ...data, updated_at: new Date().toISOString() }),
    headers: { Prefer: 'return=minimal' },
  });
}

export async function deleteTarea(id: string): Promise<void> {
  await req(sbUrl(`proyecto_tareas?id=eq.${id}`), { method: 'DELETE' });
}

// ── Tareas globales (todas las tareas, sin filtro de proyecto) ────────────────

export async function getAllTareas(): Promise<ProyectoTarea[]> {
  const url = sbUrl('proyecto_tareas') + '?select=*&order=proyecto_id.asc,orden.asc,created_at.asc';
  return req<ProyectoTarea[]>(url);
}

// ── Tesorería ─────────────────────────────────────────────────────────────────

export type SaldoBancario = {
  sociedad_id_ref: string;
  saldo_actual: number;
  num_movimientos: number;
  ultimo_movimiento: string | null;
};

export async function getSaldosBancarios(): Promise<SaldoBancario[]> {
  const url = sbUrl('saldo_bancario_por_sociedad') + '?select=*';
  return req<SaldoBancario[]>(url);
}

export type CompromisoTesoreria = {
  sociedad_id_ref: string | null;
  fecha: string;
  importe: number;
  tipo_flujo: string;
  concepto: string;
  origen: 'presupuesto' | 'vencimiento' | 'factura';
  fuente: 'presupuesto' | 'vencimiento' | 'factura';
  contingente: boolean;
  proyecto_nombre: string | null;
  origen_id: string;
  estado: string | null;
  es_entrada: boolean;
  presupuesto_id: string | null;
  partida_id: string | null;
  factura_id: string | null;
  vencimiento_id: string | null;
};

/**
 * Obtiene compromisos de tesorería consolidados.
 * - Sin parámetros: todos (holding consolidado).
 * - Con sociedadIds: filtra por IN; usa PostgREST in.(v1,v2).
 */
export async function getCompromisosTesoreria(
  sociedadIds?: string[]
): Promise<CompromisoTesoreria[]> {
  let url = sbUrl('compromisos_tesoreria') + '?select=*&order=fecha.asc';
  if (sociedadIds && sociedadIds.length > 0) {
    const encoded = sociedadIds.join(',');
    url += `&sociedad_id_ref=in.(${encoded})`;
  }
  return req<CompromisoTesoreria[]>(url);
}

// ── Sociedades ────────────────────────────────────────────────────────────────

export type SociedadRow = {
  id_ref: string;
  nombre: string;
};

export async function getSociedades(): Promise<SociedadRow[]> {
  const url = sbUrl('sociedades') + '?select=id_ref,nombre&order=nombre.asc';
  return req<SociedadRow[]>(url);
}

// ── Análisis financiero ───────────────────────────────────────────────────────

import type { AnalisisFinanciero } from './analisisFinanciero';
export type { AnalisisFinanciero } from './analisisFinanciero';

export async function getAnalisisFinanciero(proyectoId: string): Promise<AnalisisFinanciero | null> {
  const url = sbUrl('proyecto_analisis_financiero') + `?proyecto_id=eq.${encodeURIComponent(proyectoId)}&limit=1`;
  const rows = await req<AnalisisFinanciero[]>(url);
  return rows[0] ?? null;
}

// Columnas añadidas en migración 003 — si no están aplicadas, se omiten del payload
const M003_FIELDS = [
  'horizonte_analisis_anios', 'valor_residual_estimado',
  'metodo_valor_residual', 'fecha_inicio_explotacion',
] as const;

export async function upsertAnalisisFinanciero(data: AnalisisFinanciero): Promise<AnalisisFinanciero> {
  const url = sbUrl('proyecto_analisis_financiero') + '?on_conflict=proyecto_id';
  const opts: RequestInit = {
    method: 'POST',
    body: JSON.stringify(data),
    headers: { Prefer: 'return=representation,resolution=merge-duplicates' },
  };
  try {
    const [row] = await req<AnalisisFinanciero[]>(url, opts);
    return row!;
  } catch (e) {
    // Migración 003 no aplicada: reintentar sin los campos nuevos de horizonte
    const msg = e instanceof Error ? e.message : String(e);
    const esMigration003 = M003_FIELDS.some(f => msg.includes(f));
    if (esMigration003) {
      const compat = { ...data } as Record<string, unknown>;
      for (const f of M003_FIELDS) delete compat[f];
      const [row] = await req<AnalisisFinanciero[]>(url, { ...opts, body: JSON.stringify(compat) });
      return row!;
    }
    throw e;
  }
}
