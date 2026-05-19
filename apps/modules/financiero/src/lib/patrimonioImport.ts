import type { PersonaPatrimonio, ActivoPatrimonio } from '@alsari/types';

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

// ── Personas ──────────────────────────────────────────────────────────────────

export async function getPersonas(): Promise<PersonaPatrimonio[]> {
  const res = await req('GET', 'personas_patrimonio?select=*&order=nombre');
  return res.json() as Promise<PersonaPatrimonio[]>;
}

// ── Activos ───────────────────────────────────────────────────────────────────

export async function getActivos(): Promise<ActivoPatrimonio[]> {
  const res = await req('GET', 'activos_patrimonio?select=*&order=categoria,nombre');
  return res.json() as Promise<ActivoPatrimonio[]>;
}

export async function getActivosByPersona(personaId: string): Promise<ActivoPatrimonio[]> {
  const res = await req('GET', `activos_patrimonio?titular_persona_id=eq.${encodeURIComponent(personaId)}&select=*&order=categoria,nombre`);
  return res.json() as Promise<ActivoPatrimonio[]>;
}

export async function getActivosBySociedad(sociedadId: string): Promise<ActivoPatrimonio[]> {
  const res = await req('GET', `activos_patrimonio?titular_sociedad_id=eq.${encodeURIComponent(sociedadId)}&select=*&order=categoria,nombre`);
  return res.json() as Promise<ActivoPatrimonio[]>;
}

export async function insertActivo(data: Omit<ActivoPatrimonio, 'id' | 'created_at' | 'updated_at' | 'titular_nombre'>): Promise<ActivoPatrimonio> {
  const res = await fetch(`${SB_URL}/rest/v1/activos_patrimonio`, {
    method: 'POST',
    headers: h({ Prefer: 'return=representation' }),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`insertActivo: ${res.status} — ${(await res.text()).slice(0, 200)}`);
  const rows = await res.json() as ActivoPatrimonio[];
  if (!rows[0]) throw new Error('insertActivo: respuesta vacía');
  return rows[0];
}

export async function updateActivo(id: string, data: Partial<Omit<ActivoPatrimonio, 'id' | 'created_at' | 'updated_at' | 'titular_nombre'>>): Promise<void> {
  await req('PATCH', `activos_patrimonio?id=eq.${encodeURIComponent(id)}`, { ...data, updated_at: new Date().toISOString() });
}

export async function deleteActivo(id: string): Promise<void> {
  await req('DELETE', `activos_patrimonio?id=eq.${encodeURIComponent(id)}`);
}
