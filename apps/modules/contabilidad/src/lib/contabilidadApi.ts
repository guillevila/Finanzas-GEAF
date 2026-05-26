/// <reference types="vite/client" />
import type {
  MovimientoBancario, FacturaRecibida, FacturaEmitida,
  AsientoBorrador, AsientoOficial, PlanCuenta,
  ReglaCategorizacion, ReconciliacionItem,
  EstadoFacturaRecibida, ConfiguracionContabilidad,
  Contacto, SociedadContabilidad, CuentaBancariaSociedad,
} from '@alsari/types';

// ── Supabase client ───────────────────────────────────────────────────────────

const SB_URL = 'https://swtyxysvnfcfxziclteq.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3dHl4eXN2bmZjZnh6aWNsdGVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0MzA4NzMsImV4cCI6MjA5MjAwNjg3M30.aSHBdsXyT-TAdA7rv79qZFbLyMjVd25kX1E0GwBZTQ8';

function getJwt(): string {
  const key = (import.meta.env?.['VITE_SUPABASE_ANON_KEY'] as string | undefined) ?? SB_KEY;
  // 1. Token expuesto por el host (AppShell) — fuente más fiable
  const winToken = (typeof window !== 'undefined')
    && (window as Window & { alsariToken?: string }).alsariToken;
  if (winToken) return winToken;
  // 2. Fallback: localStorage (Supabase JS SDK clásico)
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

function url(path: string): string {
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
  const res = await fetch(url(path), init);
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`${method} ${path}: HTTP ${res.status} — ${txt.slice(0, 200)}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(url(path), {
    method: 'POST',
    headers: headers({ Prefer: 'return=representation' }),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${path}: ${res.status} — ${(await res.text()).slice(0, 200)}`);
  const rows = await res.json() as T[];
  if (!Array.isArray(rows) || !rows[0]) throw new Error(`POST ${path}: respuesta vacía`);
  return rows[0];
}

// ── Movimientos bancarios ─────────────────────────────────────────────────────

export async function getMovimientos(params?: {
  sociedad?: string;
  desde?: string;
  hasta?: string;
  categoria?: string;
  revisado?: boolean;
  limit?: number;
}): Promise<MovimientoBancario[]> {
  const q: string[] = ['select=*', 'order=fecha.desc'];
  if (params?.sociedad)  q.push(`sociedad_id_ref=eq.${encodeURIComponent(params.sociedad)}`);
  if (params?.desde)     q.push(`fecha=gte.${params.desde}`);
  if (params?.hasta)     q.push(`fecha=lte.${params.hasta}`);
  if (params?.categoria) q.push(`categoria=eq.${encodeURIComponent(params.categoria)}`);
  if (params?.revisado !== undefined) q.push(`revisado=eq.${params.revisado}`);
  if (params?.limit)     q.push(`limit=${params.limit}`);
  return req<MovimientoBancario[]>('GET', `movimientos_bancarios?${q.join('&')}`);
}

export async function insertMovimientos(
  items: Omit<MovimientoBancario, 'id' | 'importado_at' | 'created_at'>[],
): Promise<MovimientoBancario[]> {
  const res = await fetch(url('movimientos_bancarios'), {
    method: 'POST',
    headers: headers({ Prefer: 'return=representation' }),
    body: JSON.stringify(items),
  });
  if (!res.ok) throw new Error(`insertMovimientos: ${res.status} — ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<MovimientoBancario[]>;
}

export async function updateMovimiento(
  id: string,
  data: Partial<Pick<MovimientoBancario, 'categoria' | 'subcategoria' | 'revisado' | 'notas' | 'entidad_contraparte' | 'es_intragrupo' | 'proyecto_id_ref'>>,
): Promise<void> {
  await req<void>('PATCH', `movimientos_bancarios?id=eq.${encodeURIComponent(id)}`, data);
}

export async function deleteMovimiento(id: string): Promise<void> {
  await req<void>('DELETE', `movimientos_bancarios?id=eq.${encodeURIComponent(id)}`);
}

// ── Facturas recibidas ────────────────────────────────────────────────────────

export async function getFacturasRecibidas(sociedad?: string): Promise<FacturaRecibida[]> {
  const q = sociedad
    ? `select=*&sociedad_id_ref=eq.${encodeURIComponent(sociedad)}&order=fecha_factura.desc`
    : 'select=*&order=fecha_factura.desc';
  return req<FacturaRecibida[]>('GET', `facturas_recibidas?${q}`);
}

export async function insertFacturaRecibida(
  data: Omit<FacturaRecibida, 'id' | 'created_at' | 'updated_at'>,
): Promise<FacturaRecibida> {
  return post<FacturaRecibida>('facturas_recibidas', data);
}

export async function updateFacturaRecibida(
  id: string,
  data: Partial<Omit<FacturaRecibida, 'id' | 'created_at' | 'updated_at'>>,
): Promise<void> {
  await req<void>('PATCH', `facturas_recibidas?id=eq.${encodeURIComponent(id)}`,
    { ...data, updated_at: new Date().toISOString() });
}

export async function deleteFacturaRecibida(id: string, presupuestoPagoId?: string | null): Promise<void> {
  if (presupuestoPagoId) {
    await req('DELETE', `presupuesto_pagos?id=eq.${encodeURIComponent(presupuestoPagoId)}`).catch(() => {});
  }
  await req<void>('DELETE', `facturas_recibidas?id=eq.${encodeURIComponent(id)}`);
}

// ── Sociedades (ficha completa) ───────────────────────────────────────────────

export async function getSociedadesContabilidad(): Promise<SociedadContabilidad[]> {
  const rows = await req<Array<{
    id_ref: string; nombre: string; cif: string | null;
    domicilio: string | null; localidad: string | null;
    codigo_postal: string | null; pais: string | null;
    email: string | null; telefono: string | null; logo_url: string | null;
  }>>('GET', 'sociedades?select=id_ref,nombre,cif,domicilio,localidad,codigo_postal,pais,email,telefono,logo_url&order=nombre');
  return rows.map(r => ({
    id: r.id_ref,
    nombre: r.nombre,
    cif: r.cif,
    domicilio: r.domicilio,
    localidad: r.localidad,
    codigo_postal: r.codigo_postal,
    pais: r.pais,
    email: r.email,
    telefono: r.telefono,
    logo_url: r.logo_url,
  }));
}

export async function updateSociedad(
  idRef: string,
  data: Partial<Pick<SociedadContabilidad, 'nombre' | 'cif' | 'domicilio' | 'localidad' | 'codigo_postal' | 'pais' | 'email' | 'telefono' | 'logo_url'>>,
): Promise<void> {
  await req<void>('PATCH', `sociedades?id_ref=eq.${encodeURIComponent(idRef)}`, data);
}

// ── Cuentas bancarias por sociedad ────────────────────────────────────────────

export async function getCuentasBancarias(sociedadIdRef: string): Promise<CuentaBancariaSociedad[]> {
  return req<CuentaBancariaSociedad[]>(
    'GET',
    `cuentas_bancarias_sociedad?sociedad_id_ref=eq.${encodeURIComponent(sociedadIdRef)}&activa=eq.true&order=alias`,
  );
}

export async function createCuentaBancaria(
  data: Omit<CuentaBancariaSociedad, 'id' | 'created_at'>,
): Promise<CuentaBancariaSociedad> {
  return post<CuentaBancariaSociedad>('cuentas_bancarias_sociedad', data);
}

export async function deleteCuentaBancaria(id: string): Promise<void> {
  await req<void>('DELETE', `cuentas_bancarias_sociedad?id=eq.${encodeURIComponent(id)}`);
}

// ── Facturas emitidas ─────────────────────────────────────────────────────────

export async function getFacturasEmitidas(sociedad?: string): Promise<FacturaEmitida[]> {
  const q = sociedad
    ? `select=*&sociedad_id_ref=eq.${encodeURIComponent(sociedad)}&order=fecha_factura.desc`
    : 'select=*&order=fecha_factura.desc';
  return req<FacturaEmitida[]>('GET', `facturas_emitidas?${q}`);
}

export async function insertFacturaEmitida(
  data: Omit<FacturaEmitida, 'id' | 'created_at' | 'updated_at'>,
): Promise<FacturaEmitida> {
  return post<FacturaEmitida>('facturas_emitidas', data);
}

export async function updateFacturaEmitida(
  id: string,
  data: Partial<Omit<FacturaEmitida, 'id' | 'created_at' | 'updated_at'>>,
): Promise<void> {
  await req<void>('PATCH', `facturas_emitidas?id=eq.${encodeURIComponent(id)}`,
    { ...data, updated_at: new Date().toISOString() });
}

// ── Asientos borrador ─────────────────────────────────────────────────────────

export async function getAsientosBorrador(sociedad?: string, desde?: string, hasta?: string): Promise<AsientoBorrador[]> {
  const q: string[] = ['select=*', 'order=fecha.desc'];
  if (sociedad) q.push(`sociedad_id_ref=eq.${encodeURIComponent(sociedad)}`);
  if (desde) q.push(`fecha=gte.${desde}`);
  if (hasta) q.push(`fecha=lte.${hasta}`);
  return req<AsientoBorrador[]>('GET', `asientos_borrador?${q.join('&')}`);
}

export async function insertAsientoBorrador(
  data: Omit<AsientoBorrador, 'id' | 'created_at' | 'updated_at'>,
): Promise<AsientoBorrador> {
  return post<AsientoBorrador>('asientos_borrador', data);
}

export async function updateAsientoBorrador(
  id: string,
  data: Partial<Pick<AsientoBorrador, 'estado' | 'lineas' | 'total_debe' | 'total_haber' | 'concepto'>>,
): Promise<void> {
  await req<void>('PATCH', `asientos_borrador?id=eq.${encodeURIComponent(id)}`,
    { ...data, updated_at: new Date().toISOString() });
}

// ── Asientos oficiales ────────────────────────────────────────────────────────

export async function getAsientosOficiales(sociedad?: string, desde?: string, hasta?: string): Promise<AsientoOficial[]> {
  const q: string[] = ['select=*', 'order=fecha.desc'];
  if (sociedad) q.push(`sociedad_id_ref=eq.${encodeURIComponent(sociedad)}`);
  if (desde) q.push(`fecha=gte.${desde}`);
  if (hasta) q.push(`fecha=lte.${hasta}`);
  return req<AsientoOficial[]>('GET', `asientos_oficiales?${q.join('&')}`);
}

export async function insertAsientosOficiales(
  items: Omit<AsientoOficial, 'id' | 'created_at'>[],
): Promise<AsientoOficial[]> {
  const res = await fetch(url('asientos_oficiales'), {
    method: 'POST',
    headers: headers({ Prefer: 'return=representation' }),
    body: JSON.stringify(items),
  });
  if (!res.ok) throw new Error(`insertAsientosOficiales: ${res.status} — ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<AsientoOficial[]>;
}

// ── Plan de cuentas ───────────────────────────────────────────────────────────

export async function getPlanCuentas(sociedad: string): Promise<PlanCuenta[]> {
  return req<PlanCuenta[]>('GET', `plan_cuentas?sociedad_id_ref=eq.${encodeURIComponent(sociedad)}&select=*&order=codigo`);
}

export async function insertCuenta(data: Omit<PlanCuenta, 'id' | 'created_at'>): Promise<PlanCuenta> {
  return post<PlanCuenta>('plan_cuentas', data);
}

// ── Reglas de categorización ──────────────────────────────────────────────────

export async function getReglas(): Promise<ReglaCategorizacion[]> {
  return req<ReglaCategorizacion[]>('GET', 'reglas_categorizacion?select=*&activa=eq.true&order=prioridad.desc');
}

export async function incrementarConfirmaciones(id: string, confirmaciones: number): Promise<void> {
  await req<void>('PATCH', `reglas_categorizacion?id=eq.${encodeURIComponent(id)}`, { confirmaciones });
}

// ── Reconciliación ────────────────────────────────────────────────────────────

export async function getReconciliacion(sociedad: string, periodo: string): Promise<ReconciliacionItem[]> {
  return req<ReconciliacionItem[]>('GET',
    `reconciliacion_log?sociedad_id_ref=eq.${encodeURIComponent(sociedad)}&periodo=eq.${periodo}&select=*&order=created_at.desc`);
}

export async function insertReconciliacionItems(
  items: Omit<ReconciliacionItem, 'id' | 'created_at'>[],
): Promise<void> {
  await fetch(url('reconciliacion_log'), {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(items),
  });
}

export async function resolverItem(id: string, notas: string): Promise<void> {
  await req<void>('PATCH', `reconciliacion_log?id=eq.${encodeURIComponent(id)}`,
    { resuelto: true, resolucion_notas: notas });
}

// ── OCR + Workflow ────────────────────────────────────────────────────────────

export async function procesarFacturaPdf(
  file: File,
  sociedadId: string,
): Promise<FacturaRecibida> {
  const base = (import.meta.env?.['VITE_SUPABASE_URL'] as string | undefined) ?? SB_URL;
  const key  = (import.meta.env?.['VITE_SUPABASE_ANON_KEY'] as string | undefined) ?? SB_KEY;

  const form = new FormData();
  form.append('file', file);
  form.append('sociedad_id', sociedadId);

  const res = await fetch(`${base}/functions/v1/procesar-factura`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    body: form,
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`procesarFactura: ${res.status} — ${txt.slice(0, 300)}`);
  }
  const data = await res.json() as { factura: FacturaRecibida };
  return data.factura;
}

export async function avanzarEstadoFactura(
  id: string,
  nuevoEstado: EstadoFacturaRecibida,
  updates?: Partial<Omit<FacturaRecibida, 'id' | 'created_at' | 'updated_at'>>,
): Promise<void> {
  await req<void>('PATCH', `facturas_recibidas?id=eq.${encodeURIComponent(id)}`, {
    ...updates,
    estado: nuevoEstado,
    updated_at: new Date().toISOString(),
  });
}

// ── Configuración ─────────────────────────────────────────────────────────────

export async function getConfiguracion(): Promise<ConfiguracionContabilidad> {
  const rows = await req<ConfiguracionContabilidad[]>('GET', 'configuracion_contabilidad?id=eq.default&select=*');
  if (!rows[0]) throw new Error('No hay configuración en BD');
  return rows[0];
}

export async function updateConfiguracion(
  data: Partial<Omit<ConfiguracionContabilidad, 'id' | 'updated_at'>>,
): Promise<void> {
  await req<void>('PATCH', 'configuracion_contabilidad?id=eq.default', {
    ...data,
    updated_at: new Date().toISOString(),
  });
}

// ── Aprendizaje OCR ───────────────────────────────────────────────────────────

export async function registrarCorreccionOcr(
  campo: string,
  esCorrecta: boolean,
): Promise<void> {
  await fetch(url('rpc/registrar_correccion_ocr'), {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ p_campo: campo, p_correcta: esCorrecta }),
  });
}

// ── Contactos ─────────────────────────────────────────────────────────────────

export async function getContactos(tipo?: Contacto['tipo']): Promise<Contacto[]> {
  const q = tipo
    ? `select=*&tipo=eq.${encodeURIComponent(tipo)}&order=nombre`
    : 'select=*&order=nombre';
  return req<Contacto[]>('GET', `contactos?${q}`);
}

export async function insertContacto(
  data: Omit<Contacto, 'id' | 'created_at' | 'updated_at'>,
): Promise<Contacto> {
  return post<Contacto>('contactos', data);
}

export async function updateContacto(
  id: string,
  data: Partial<Omit<Contacto, 'id' | 'created_at' | 'updated_at'>>,
): Promise<void> {
  await req<void>('PATCH', `contactos?id=eq.${encodeURIComponent(id)}`,
    { ...data, updated_at: new Date().toISOString() });
}

export async function deleteContacto(id: string): Promise<void> {
  await req<void>('DELETE', `contactos?id=eq.${encodeURIComponent(id)}`);
}

// ── Vinculación factura → partida de presupuesto ──────────────────────────────
// Flujo: seleccionar partida → crear pago automático → enlazar FKs

export type PartidaParaVincular = {
  id: string;
  presupuesto_id: string;
  capitulo_id: string;
  descripcion: string;
  importe_presupuestado: number;
  tipo_iva: number;
  proveedor_esperado: string | null;
  presupuesto_nombre: string;
  proyecto_nombre: string | null;
  capitulo_nombre: string;
};

export async function searchPartidasPresupuesto(query?: string): Promise<PartidaParaVincular[]> {
  const [partidas, capitulos, presupuestos] = await Promise.all([
    req<Array<{
      id: string; presupuesto_id: string; capitulo_id: string;
      descripcion: string; importe_presupuestado: number;
      tipo_iva: number; proveedor_esperado: string | null;
    }>>('GET', 'presupuesto_partidas?select=id,presupuesto_id,capitulo_id,descripcion,importe_presupuestado,tipo_iva,proveedor_esperado&order=created_at.asc&limit=500'),
    req<Array<{ id: string; nombre: string }>>('GET', 'presupuesto_capitulos?select=id,nombre'),
    req<Array<{ id: string; nombre: string; proyecto_nombre: string | null }>>('GET', 'presupuestos?select=id,nombre,proyecto_nombre'),
  ]);

  const capMap    = new Map(capitulos.map(c => [c.id, c]));
  const presupMap = new Map(presupuestos.map(p => [p.id, p]));

  const results = partidas.map(r => ({
    id: r.id,
    presupuesto_id: r.presupuesto_id,
    capitulo_id: r.capitulo_id,
    descripcion: r.descripcion,
    importe_presupuestado: r.importe_presupuestado,
    tipo_iva: r.tipo_iva,
    proveedor_esperado: r.proveedor_esperado,
    presupuesto_nombre: presupMap.get(r.presupuesto_id)?.nombre ?? '—',
    proyecto_nombre: presupMap.get(r.presupuesto_id)?.proyecto_nombre ?? null,
    capitulo_nombre: capMap.get(r.capitulo_id)?.nombre ?? '—',
  }));

  if (!query) return results;
  const q = query.toLowerCase();
  return results.filter(r =>
    r.presupuesto_nombre.toLowerCase().includes(q) ||
    r.descripcion.toLowerCase().includes(q) ||
    r.capitulo_nombre.toLowerCase().includes(q) ||
    (r.proyecto_nombre?.toLowerCase().includes(q) ?? false) ||
    (r.proveedor_esperado?.toLowerCase().includes(q) ?? false),
  );
}

export type PagoCreado = { id: string };

export async function crearPagoDesdeFactura(
  partida: PartidaParaVincular,
  factura: { id: string; base_imponible: number; tipo_iva: number; fecha_factura: string; fecha_vencimiento: string | null; numero_factura: string | null; proveedor_nombre: string; estado: string },
): Promise<PagoCreado> {
  const fechaPago = factura.fecha_vencimiento ?? factura.fecha_factura;
  const descripcion = factura.numero_factura
    ? `Fra. ${factura.numero_factura} — ${factura.proveedor_nombre}`
    : factura.proveedor_nombre;
  const estadoPago = factura.estado === 'pagada' ? 'pagado' : 'pendiente';

  // Crear pago
  const res = await fetch(url('presupuesto_pagos'), {
    method: 'POST',
    headers: headers({ Prefer: 'return=representation' }),
    body: JSON.stringify({
      presupuesto_id:   partida.presupuesto_id,
      partida_id:       partida.id,
      descripcion,
      importe:          factura.base_imponible,
      tipo_iva:         factura.tipo_iva,
      fecha_prevista:   fechaPago,
      tipo_flujo:       'gasto',
      estado:           estadoPago,
      factura_recibida_id: factura.id,
    }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`POST presupuesto_pagos: ${res.status} — ${txt.slice(0, 300)}`);
  }
  const rows = await res.json() as PagoCreado[];
  if (!Array.isArray(rows) || !rows[0]?.id) throw new Error('No se pudo crear el pago (respuesta vacía)');
  const pago = rows[0];

  // Actualizar factura con el FK inverso
  await req('PATCH', `facturas_recibidas?id=eq.${factura.id}`, {
    presupuesto_pago_id: pago.id,
    updated_at: new Date().toISOString(),
  });

  return pago;
}

export async function marcarPagoComoPagado(pagoId: string): Promise<void> {
  await req('PATCH', `presupuesto_pagos?id=eq.${pagoId}`, { estado: 'pagado' });
}

export async function desvincularFacturaDePresupuesto(facturaId: string, pagoId: string): Promise<void> {
  await Promise.all([
    req('PATCH', `facturas_recibidas?id=eq.${facturaId}`, {
      presupuesto_pago_id: null,
      updated_at: new Date().toISOString(),
    }),
    req('PATCH', `presupuesto_pagos?id=eq.${pagoId}`, { factura_recibida_id: null }),
  ]);
}

// ── Auth: usuario actual ──────────────────────────────────────────────────────

export async function getCurrentUserEmail(): Promise<string | null> {
  const base = (import.meta.env?.['VITE_SUPABASE_URL'] as string | undefined) ?? SB_URL;
  const key  = (import.meta.env?.['VITE_SUPABASE_ANON_KEY'] as string | undefined) ?? SB_KEY;
  try {
    const res = await fetch(`${base}/auth/v1/user`, {
      headers: { apikey: key, Authorization: `Bearer ${getJwt()}` },
    });
    if (!res.ok) return null;
    const user = await res.json() as { email?: string };
    return user.email ?? null;
  } catch {
    return null;
  }
}
