// cashflowHoldingApi.ts
// Lee cashflow_consolidado: flujos de proyectos + vencimientos distribuidos
// por sociedad según vencimiento_sociedades.porcentaje

const SB_URL  = 'https://swtyxysvnfcfxziclteq.supabase.co';
const SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3dHl4eXN2bmZjZnh6aWNsdGVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0MzA4NzMsImV4cCI6MjA5MjAwNjg3M30.aSHBdsXyT-TAdA7rv79qZFbLyMjVd25kX1E0GwBZTQ8';

export type FuenteFlujoHolding = 'flujo_manual' | 'presupuesto_pago' | 'factura_recibida' | 'vencimiento';

export type FlujoHolding = {
  proyecto_id_ref: string | null;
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
  sociedadId?:  string;          // una sola sociedad (legacy)
  sociedadIds?: string[];        // varias sociedades — usa in.()
  desde?: string;
  hasta?: string;
  soloReales?: boolean;
  soloPendientes?: boolean;
  limit?: number;
};

export async function getFlujosHolding(
  filtros: FiltrosFlujoHolding = {}
): Promise<FlujoHolding[]> {
  const params = new URLSearchParams();
  params.set('order', 'fecha.asc');
  params.set('limit', String(filtros.limit ?? 1500));

  const ids = filtros.sociedadIds?.length
    ? filtros.sociedadIds
    : filtros.sociedadId
      ? [filtros.sociedadId]
      : [];

  if (ids.length === 1) {
    params.set('sociedad_id_ref', `eq.${ids[0]}`);
  } else if (ids.length > 1) {
    params.set('sociedad_id_ref', `in.(${ids.join(',')})`);
  }

  if (filtros.desde) params.set('fecha', `gte.${filtros.desde}`);
  if (filtros.soloReales)     params.set('es_real', 'eq.true');
  if (filtros.soloPendientes) params.set('es_real', 'eq.false');

  const rows = await req<FlujoHolding[]>(`cashflow_consolidado?${params.toString()}`);

  // Filtro 'hasta' en cliente (PostgREST no permite gte+lte sobre el mismo campo
  // en una sola request sin RPC)
  return filtros.hasta ? rows.filter(r => r.fecha <= filtros.hasta!) : rows;
}

// ── Fetch de sociedades disponibles para el selector ─────────────────────────

export type SociedadOpcion = { id_ref: string; nombre: string };

export async function getSociedadesCashflow(): Promise<SociedadOpcion[]> {
  return req<SociedadOpcion[]>('sociedades?select=id_ref,nombre&order=nombre.asc');
}
