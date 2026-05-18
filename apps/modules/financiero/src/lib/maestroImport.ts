import type { SociedadRow, ProyectoRow, MaestroParseResult } from './maestroParser';

const SB_URL = 'https://swtyxysvnfcfxziclteq.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3dHl4eXN2bmZjZnh6aWNsdGVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0MzA4NzMsImV4cCI6MjA5MjAwNjg3M30.aSHBdsXyT-TAdA7rv79qZFbLyMjVd25kX1E0GwBZTQ8';

function h(extra?: Record<string, string>): HeadersInit {
  return { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json', ...extra };
}

async function req(method: string, path: string, body?: unknown): Promise<Response> {
  const init: RequestInit = { method, headers: h() };
  if (body !== undefined) init.body = JSON.stringify(body);
  const res = await fetch(`${SB_URL}/rest/v1/${path}`, init);
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`${method} ${path}: HTTP ${res.status} — ${txt.slice(0, 200)}`);
  }
  return res;
}

// ── Lecturas ──────────────────────────────────────────────────────────────────

export async function getSociedades(): Promise<SociedadRow[]> {
  const res = await req('GET', 'sociedades?select=*&order=id_ref');
  return res.json() as Promise<SociedadRow[]>;
}

export async function getProyectos(): Promise<ProyectoRow[]> {
  const res = await req('GET', 'proyectos?select=*&order=id_ref');
  return res.json() as Promise<ProyectoRow[]>;
}

// ── CRUD Sociedades ───────────────────────────────────────────────────────────

export async function insertSociedad(data: SociedadRow): Promise<void> {
  await req('POST', 'sociedades', data);
}

export async function updateSociedad(idRef: string, data: Partial<Omit<SociedadRow, 'id_ref'>>): Promise<void> {
  await req('PATCH', `sociedades?id_ref=eq.${encodeURIComponent(idRef)}`, data);
}

export async function deleteSociedad(idRef: string): Promise<void> {
  await req('DELETE', `sociedades?id_ref=eq.${encodeURIComponent(idRef)}`);
}

// ── CRUD Proyectos ────────────────────────────────────────────────────────────

export async function insertProyecto(data: ProyectoRow): Promise<void> {
  await req('POST', 'proyectos', data);
}

export async function updateProyecto(idRef: string, data: Partial<Omit<ProyectoRow, 'id_ref'>>): Promise<void> {
  await req('PATCH', `proyectos?id_ref=eq.${encodeURIComponent(idRef)}`, data);
}

export async function deleteProyecto(idRef: string): Promise<void> {
  await req('DELETE', `proyectos?id_ref=eq.${encodeURIComponent(idRef)}`);
}

// ── Sincronización desde Excel (upsert bulk) ──────────────────────────────────

async function upsert(table: string, rows: unknown[]): Promise<void> {
  if (!rows.length) return;
  const CHUNK = 200;
  for (let i = 0; i < rows.length; i += CHUNK) {
    await fetch(`${SB_URL}/rest/v1/${table}`, {
      method: 'POST',
      headers: h({ Prefer: 'resolution=merge-duplicates' }),
      body: JSON.stringify(rows.slice(i, i + CHUNK)),
    }).then(async r => {
      if (!r.ok) throw new Error(`upsert ${table}: ${r.status} — ${(await r.text()).slice(0, 200)}`);
    });
  }
}

export async function syncFromExcel(parsed: MaestroParseResult): Promise<{ sociedades: number; proyectos: number; kpisSoc: number; kpisProj: number }> {
  await upsert('sociedades',      parsed.sociedades);
  await upsert('proyectos',       parsed.proyectos);
  await upsert('kpis_sociedades', parsed.kpisSoc);
  await upsert('kpis_proyectos',  parsed.kpisProj);
  return { sociedades: parsed.sociedades.length, proyectos: parsed.proyectos.length, kpisSoc: parsed.kpisSoc.length, kpisProj: parsed.kpisProj.length };
}
