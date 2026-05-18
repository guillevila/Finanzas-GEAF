import type { SociedadRow, ProyectoRow, KpisSocRow, KpisProjRow, MaestroParseResult } from './maestroParser';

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

// ── KPIs por sociedad ─────────────────────────────────────────────────────────

export async function getKpisSociedad(idRef: string, nombre: string): Promise<KpisSocRow | null> {
  // intenta por id_ref; si no hay, cae al nombre (cubre discrepancias históricas como S-002 vs S-006)
  const r1 = await req('GET', `kpis_sociedades?id_ref=eq.${encodeURIComponent(idRef)}&limit=1`);
  const d1 = await r1.json() as KpisSocRow[];
  if (d1.length) return d1[0] ?? null;
  const r2 = await req('GET', `kpis_sociedades?nombre=ilike.${encodeURIComponent(nombre)}&limit=1`);
  const d2 = await r2.json() as KpisSocRow[];
  return d2.length ? (d2[0] ?? null) : null;
}

export async function saveKpisSociedad(data: KpisSocRow): Promise<void> {
  await fetch(`${SB_URL}/rest/v1/kpis_sociedades`, {
    method: 'POST',
    headers: h({ Prefer: 'resolution=merge-duplicates' }),
    body: JSON.stringify(data),
  }).then(async r => { if (!r.ok) throw new Error(`saveKpis: ${r.status} — ${(await r.text()).slice(0, 200)}`); });
}

// ── KPIs por proyecto ─────────────────────────────────────────────────────────

export async function getKpisProyecto(idRef: string): Promise<KpisProjRow | null> {
  const r = await req('GET', `kpis_proyectos?id_ref=eq.${encodeURIComponent(idRef)}&limit=1`);
  const d = await r.json() as KpisProjRow[];
  return d.length ? (d[0] ?? null) : null;
}

export async function saveKpisProyecto(data: KpisProjRow): Promise<void> {
  await fetch(`${SB_URL}/rest/v1/kpis_proyectos`, {
    method: 'POST',
    headers: h({ Prefer: 'resolution=merge-duplicates' }),
    body: JSON.stringify(data),
  }).then(async r => { if (!r.ok) throw new Error(`saveKpisProj: ${r.status} — ${(await r.text()).slice(0, 200)}`); });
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
