/// <reference types="vite/client" />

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

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const init: RequestInit = { method, headers: headers() };
  if (body !== undefined) init.body = JSON.stringify(body);
  const res = await fetch(sbUrl(path), init);
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`${method} ${path}: HTTP ${res.status} — ${txt.slice(0, 200)}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ── Facturas disponibles para vincular a un pago ──────────────────────────────

export type FacturaParaVincular = {
  id: string;
  proveedor_nombre: string;
  numero_factura: string | null;
  fecha_factura: string;
  concepto: string | null;
  total_a_pagar: number;
  presupuesto_pago_id: string | null;
  estado: string;
};

export async function searchFacturasParaVincular(): Promise<FacturaParaVincular[]> {
  return req<FacturaParaVincular[]>(
    'GET',
    'facturas_recibidas?select=id,proveedor_nombre,numero_factura,fecha_factura,concepto,total_a_pagar,presupuesto_pago_id,estado&estado=in.(borrador_ocr,revision_javi,pendiente_pago)&order=fecha_factura.desc&limit=200',
  );
}

export async function vincularPagoAFactura(pagoId: string, facturaId: string): Promise<void> {
  await Promise.all([
    req('PATCH', `presupuesto_pagos?id=eq.${pagoId}`, { factura_recibida_id: facturaId }),
    req('PATCH', `facturas_recibidas?id=eq.${facturaId}`, {
      presupuesto_pago_id: pagoId,
      updated_at: new Date().toISOString(),
    }),
  ]);
}

// ── Mini-ficha de factura para mostrar en el pago ─────────────────────────────

export type FacturaMini = {
  id: string;
  proveedor_nombre: string;
  numero_factura: string | null;
  fecha_factura: string;
  total_a_pagar: number;
  estado: string;
};

export async function getFacturasMini(ids: string[]): Promise<Map<string, FacturaMini>> {
  if (ids.length === 0) return new Map();
  const rows = await req<FacturaMini[]>(
    'GET',
    `facturas_recibidas?select=id,proveedor_nombre,numero_factura,fecha_factura,total_a_pagar,estado&id=in.(${ids.join(',')})`,
  );
  return new Map(rows.map(f => [f.id, f]));
}

export async function desvincularPago(pagoId: string): Promise<void> {
  // Read current factura_recibida_id to also clear the inverse FK
  const rows = await req<Array<{ factura_recibida_id: string | null }>>('GET', `presupuesto_pagos?id=eq.${pagoId}&select=factura_recibida_id`);
  const facturaId = rows[0]?.factura_recibida_id ?? null;
  const ops: Promise<unknown>[] = [
    req('PATCH', `presupuesto_pagos?id=eq.${pagoId}`, { factura_recibida_id: null }),
  ];
  if (facturaId) {
    ops.push(req('PATCH', `facturas_recibidas?id=eq.${facturaId}`, {
      presupuesto_pago_id: null,
      updated_at: new Date().toISOString(),
    }));
  }
  await Promise.all(ops);
}
