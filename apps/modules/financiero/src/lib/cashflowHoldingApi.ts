// cashflowHoldingApi.ts
// Queries flujos_proyecto_consolidados a nivel holding (sin filtro por proyecto).
// Usa el auth bridge window.alsariToken para respetar RLS del usuario autenticado.

const SB_URL  = 'https://swtyxysvnfcfxziclteq.supabase.co';
const SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3dHl4eXN2bmZjZnh6aWNsdGVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0MzA4NzMsImV4cCI6MjA5MjAwNjg3M30.aSHBdsXyT-TAdA7rv79qZFbLyMjVd25kX1E0GwBZTQ8';

export type FuenteFlujoHolding = 'flujo_manual' | 'presupuesto_pago' | 'factura_recibida';

export type FlujoHolding = {
  proyecto_id_ref: string;
  sociedad_id_ref: string | null;
  fecha: string;
  importe: number;
  tipo_flujo: string;
  concepto: string | null;
  fuente: FuenteFlujoHolding;
  estado: string | null;
  es_real: boolean;
  es_previsto: boolean;
};

function getJwt(): string {
  const winToken = (typeof window !== 'undefined')
    && (window as Window & { alsariToken?: string }).alsariToken;
  if (winToken) return winToken;
  return SB_ANON;
}

async function req<T>(path: string): Promise<T> {
  const res = await fetch(`${SB_URL}/rest/v1/${path}`, {
    headers: {
      apikey: SB_ANON,
      Authorization: `Bearer ${getJwt()}`,
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : []) as T;
}

export type FiltrosFlujoHolding = {
  sociedadId?: string;      // filtra por sociedad; undefined = holding consolidado
  soloReales?: boolean;
  soloPendientes?: boolean;
  limit?: number;
};

export async function getFlujosHolding(
  filtros: FiltrosFlujoHolding = {}
): Promise<FlujoHolding[]> {
  const params = new URLSearchParams();
  params.set('order', 'fecha.desc');
  params.set('limit', String(filtros.limit ?? 600));

  if (filtros.sociedadId) {
    params.set('sociedad_id_ref', `eq.${filtros.sociedadId}`);
  }
  if (filtros.soloReales) {
    params.set('es_real', 'eq.true');
  }
  if (filtros.soloPendientes) {
    params.set('es_real', 'eq.false');
  }

  return req<FlujoHolding[]>(`flujos_proyecto_consolidados?${params.toString()}`);
}
