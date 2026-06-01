const SB_URL  = 'https://swtyxysvnfcfxziclteq.supabase.co';
const SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3dHl4eXN2bmZjZnh6aWNsdGVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0MzA4NzMsImV4cCI6MjA5MjAwNjg3M30.aSHBdsXyT-TAdA7rv79qZFbLyMjVd25kX1E0GwBZTQ8';

function getJwt(): string {
  const winToken = (typeof window !== 'undefined')
    && (window as Window & { alsariToken?: string }).alsariToken;
  if (winToken) return winToken;
  return SB_ANON;
}

export type TipoFlujo =
  | 'inversion' | 'recapex' | 'venta'
  | 'dividendo' | 'ingreso_operativo' | 'gasto_operativo' | 'otro';

export type FlujoCaja = {
  id: string;
  proyecto_id: string;
  fecha: string;
  importe: number;
  tipo_flujo: TipoFlujo;
  concepto: string | null;
};

export type FlujoCajaInput = Omit<FlujoCaja, 'id'>;

function h(): HeadersInit {
  return {
    apikey: SB_ANON,
    Authorization: `Bearer ${getJwt()}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };
}

async function req<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(`${SB_URL}/rest/v1/${path}`, { headers: h(), ...opts });
  if (!res.ok) throw new Error(`Supabase ${path}: HTTP ${res.status}`);
  const text = await res.text();
  return text ? (JSON.parse(text) as T) : ([] as unknown as T);
}

export async function getFlujos(proyectoId?: string): Promise<FlujoCaja[]> {
  const filter = proyectoId ? `&proyecto_id=eq.${proyectoId}` : '';
  return req<FlujoCaja[]>(`flujos_caja_proyectos?select=*&order=fecha.asc${filter}`);
}

export async function insertFlujo(data: FlujoCajaInput): Promise<FlujoCaja> {
  const rows = await req<FlujoCaja[]>('flujos_caja_proyectos', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return rows[0]!;
}

export async function deleteFlujo(id: string): Promise<void> {
  await req(`flujos_caja_proyectos?id=eq.${id}`, { method: 'DELETE' });
}
