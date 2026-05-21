import { useState, useMemo } from 'react';
import {
  X, CheckCircle, XCircle, Loader2, ChevronDown, ExternalLink, AlertCircle,
} from 'lucide-react';
import type {
  FacturaRecibida, ConfiguracionContabilidad, RolAprobacion, OcrConfianza, LineaAsiento,
} from '@alsari/types';
import {
  avanzarEstadoFactura, registrarCorreccionOcr, insertAsientoBorrador,
} from '../lib/contabilidadApi';

// ── PGC catalog ───────────────────────────────────────────────────────────────

const CUENTAS_GASTO = [
  { codigo: '600', descripcion: 'Compras de mercancías' },
  { codigo: '621', descripcion: 'Arrendamientos' },
  { codigo: '622', descripcion: 'Reparaciones y conservación' },
  { codigo: '623', descripcion: 'Servicios profesionales independientes' },
  { codigo: '625', descripcion: 'Primas de seguros' },
  { codigo: '626', descripcion: 'Servicios bancarios' },
  { codigo: '627', descripcion: 'Publicidad y propaganda' },
  { codigo: '628', descripcion: 'Suministros' },
  { codigo: '629', descripcion: 'Otros servicios' },
  { codigo: '631', descripcion: 'Otros tributos' },
  { codigo: '641', descripcion: 'Sueldos y salarios' },
  { codigo: '642', descripcion: 'Seguridad Social empresa' },
];

function sugerirCuenta(concepto: string, proveedor: string): string {
  const t = (concepto + ' ' + proveedor).toLowerCase();
  if (/arrendamiento|alquiler/.test(t))                           return '621';
  if (/reparaci|reforma|obra|mantenimiento/.test(t))              return '622';
  if (/notari|abogad|asesor|gestor|consultor|honorario/.test(t))  return '623';
  if (/seguro/.test(t))                                           return '625';
  if (/banco|comisi[oó]n|custodia/.test(t))                       return '626';
  if (/publicidad|marketing/.test(t))                             return '627';
  if (/agua|luz|electricidad|gas|suministro/.test(t))             return '628';
  if (/material|construcci|sanitar/.test(t))                      return '600';
  if (/impuesto|tasa|tributo/.test(t))                            return '631';
  if (/sueldo|n[oó]mina|salario/.test(t))                        return '641';
  return '629';
}

function buildLineasAsiento(
  cuentaGasto: string, base: number, cuotaIva: number,
  retencion: number, totalPagar: number,
): LineaAsiento[] {
  const desc = CUENTAS_GASTO.find(c => c.codigo === cuentaGasto)?.descripcion ?? 'Gasto';
  const lineas: LineaAsiento[] = [
    { cuenta_codigo: cuentaGasto, cuenta_descripcion: desc, debe: base, haber: 0 },
  ];
  if (cuotaIva > 0)
    lineas.push({ cuenta_codigo: '472', cuenta_descripcion: 'H.P. IVA soportado', debe: cuotaIva, haber: 0 });
  if (retencion > 0)
    lineas.push({ cuenta_codigo: '4751', cuenta_descripcion: 'H.P. retenciones IRPF', debe: 0, haber: retencion });
  lineas.push({ cuenta_codigo: '400', cuenta_descripcion: 'Proveedores', debe: 0, haber: totalPagar });
  return lineas;
}

// ── Auth helpers ──────────────────────────────────────────────────────────────

function detectarRol(email: string | null, config: ConfiguracionContabilidad | null): RolAprobacion | null {
  if (!email || !config) return null;
  if (email === config.email_guille) return 'guille';
  if (email === config.email_javi)   return 'javi';
  if (email === config.email_alicia) return 'alicia';
  return null;
}

function esTestMode(config: ConfiguracionContabilidad | null): boolean {
  if (!config) return true;
  return config.email_guille === config.email_javi && config.email_guille === config.email_alicia;
}

// ── OCR confidence dot ────────────────────────────────────────────────────────

function dot(c: number | undefined) {
  if (c === undefined) return 'bg-zinc-600';
  if (c >= 0.85) return 'bg-emerald-400';
  if (c >= 0.50) return 'bg-amber-400';
  return 'bg-red-400';
}

// ── Estado badge maps ─────────────────────────────────────────────────────────

const ESTADO_LABEL: Record<FacturaRecibida['estado'], string> = {
  borrador_ocr:   'Validación',
  revision_javi:  'Revisión',
  pendiente_pago: 'Pago',
  pagada:         'Pagada',
  rechazada:      'Rechazada',
};

const ESTADO_COLOR: Record<FacturaRecibida['estado'], string> = {
  borrador_ocr:   'bg-amber-500/20 text-amber-300',
  revision_javi:  'bg-blue-500/20 text-blue-300',
  pendiente_pago: 'bg-violet-500/20 text-violet-300',
  pagada:         'bg-emerald-500/20 text-emerald-300',
  rechazada:      'bg-red-500/20 text-red-400',
};

// ── Field ─────────────────────────────────────────────────────────────────────

function Field({
  label, value, onChange, confianza, type = 'text', disabled = false, required = false,
}: {
  label: string; value: string; onChange: (v: string) => void;
  confianza?: number; type?: string; disabled?: boolean; required?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const isStatic = confianza !== undefined && confianza >= 0.85 && !editing;

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">
          {label}{required && <span className="text-red-400 ml-0.5">*</span>}
        </span>
        {confianza !== undefined && (
          <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dot(confianza)}`} />
        )}
      </div>
      {isStatic ? (
        <div className="flex items-center gap-2 group h-8">
          <span className="flex-1 text-sm font-medium text-white">
            {value || <span className="text-zinc-600 font-normal">—</span>}
          </span>
          <button type="button" onClick={() => setEditing(true)} disabled={disabled}
            className="opacity-0 group-hover:opacity-100 text-[9px] text-zinc-600 hover:text-zinc-400 transition-all shrink-0">
            editar
          </button>
        </div>
      ) : (
        <input
          type={type} value={value}
          onChange={e => onChange(e.target.value)}
          disabled={disabled}
          onBlur={() => setEditing(false)}
          autoFocus={editing}
          className="w-full h-8 bg-zinc-700/50 border border-white/10 rounded-lg px-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50 transition-colors [color-scheme:dark] disabled:opacity-40"
        />
      )}
    </div>
  );
}

// ── Section card ──────────────────────────────────────────────────────────────

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-zinc-800/50 border border-white/[0.06] overflow-hidden">
      <div className="px-4 py-2.5 border-b border-white/[0.06]">
        <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">{title}</p>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

// ── Props / DraftForm ─────────────────────────────────────────────────────────

type Props = {
  factura: FacturaRecibida;
  config: ConfiguracionContabilidad | null;
  userEmail: string | null;
  isPrivateMode: boolean;
  onClose: () => void;
  onUpdate: (f: FacturaRecibida) => void;
};

type DraftForm = {
  proveedor_nombre: string;
  proveedor_nif: string;
  numero_factura: string;
  fecha_factura: string;
  fecha_vencimiento: string;
  base_imponible: string;
  tipo_iva: string;
  cuota_iva: string;
  retencion_pct: string;
  retencion_importe: string;
  total: string;
  concepto: string;
  cuenta_gasto: string;
  notas: string;
};

// ── Component ─────────────────────────────────────────────────────────────────

export function FacturaReviewPanel({ factura, config, userEmail, isPrivateMode, onClose, onUpdate }: Props) {
  const rol  = detectarRol(userEmail, config);
  const test = esTestMode(config);
  const c    = factura.ocr_confianza as OcrConfianza | null;

  const [saving, setSaving]               = useState(false);
  const [error, setError]                 = useState<string | null>(null);
  const [rechazando, setRechazando]       = useState(false);
  const [motivoRechazo, setMotivoRechazo] = useState('');

  const sugerida = sugerirCuenta(factura.concepto ?? '', factura.proveedor_nombre);

  const [form, setForm] = useState<DraftForm>({
    proveedor_nombre:  factura.proveedor_nombre,
    proveedor_nif:     factura.proveedor_nif     ?? '',
    numero_factura:    factura.numero_factura     ?? '',
    fecha_factura:     factura.fecha_factura,
    fecha_vencimiento: factura.fecha_vencimiento  ?? '',
    base_imponible:    String(factura.base_imponible),
    tipo_iva:          String(factura.tipo_iva),
    cuota_iva:         String(factura.cuota_iva),
    retencion_pct:     String(factura.retencion_pct),
    retencion_importe: String(factura.retencion_importe),
    total:             String(factura.total),
    concepto:          factura.concepto    ?? '',
    cuenta_gasto:      factura.cuenta_gasto ?? sugerida,
    notas:             factura.notas       ?? '',
  });

  const set = (k: keyof DraftForm) => (v: string) => setForm(f => ({ ...f, [k]: v }));
  const isReadOnly = factura.estado === 'pagada' || factura.estado === 'rechazada';

  const cf = (campo: keyof OcrConfianza) => {
    const v = c?.[campo];
    return v !== undefined ? ({ confianza: v } as const) : ({} as const);
  };

  // Live totals
  const base      = parseFloat(form.base_imponible)   || 0;
  const cuotaIva  = parseFloat(form.cuota_iva)         || 0;
  const ret       = parseFloat(form.retencion_importe) || 0;
  const total     = parseFloat(form.total)             || 0;
  const totalPagar = total - ret;

  // Live asiento preview
  const asientoLineas = useMemo(
    () => buildLineasAsiento(form.cuenta_gasto, base, cuotaIva, ret, totalPagar),
    [form.cuenta_gasto, base, cuotaIva, ret, totalPagar],
  );

  const fmt = (n: number) => isPrivateMode ? '****'
    : n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

  // ── Actions ────────────────────────────────────────────────────────────────

  async function registrarCorrecciones(f: DraftForm) {
    const raw = factura.ocr_raw as Record<string, unknown> | null;
    if (!raw) return;
    const campos: (keyof DraftForm)[] = [
      'proveedor_nombre', 'proveedor_nif', 'numero_factura', 'fecha_factura',
      'fecha_vencimiento', 'base_imponible', 'tipo_iva', 'cuota_iva',
      'retencion_pct', 'retencion_importe', 'total', 'concepto',
    ];
    await Promise.allSettled(campos.map(campo => {
      const ocrVal = String(raw[campo] ?? '');
      return registrarCorreccionOcr(campo, ocrVal === f[campo] || (!ocrVal && !f[campo]));
    }));
  }

  function buildUpdates() {
    return {
      proveedor_nombre:  form.proveedor_nombre.trim() || 'Desconocido',
      ...(form.proveedor_nif     ? { proveedor_nif:     form.proveedor_nif }     : {}),
      ...(form.numero_factura    ? { numero_factura:    form.numero_factura }    : {}),
      ...(form.fecha_vencimiento ? { fecha_vencimiento: form.fecha_vencimiento } : {}),
      ...(form.concepto          ? { concepto:          form.concepto }          : {}),
      ...(form.notas             ? { notas:             form.notas }             : {}),
      fecha_factura:     form.fecha_factura,
      base_imponible:    base,
      tipo_iva:          parseFloat(form.tipo_iva) || 21,
      cuota_iva:         cuotaIva,
      retencion_pct:     parseFloat(form.retencion_pct) || 0,
      retencion_importe: ret,
      total,
      total_a_pagar:     totalPagar,
      cuenta_gasto:      form.cuenta_gasto || null,
    } as Partial<Omit<FacturaRecibida, 'id' | 'created_at' | 'updated_at'>>;
  }

  async function handleAprobar() {
    setSaving(true);
    setError(null);
    try {
      await registrarCorrecciones(form);
      const updates = buildUpdates();
      const umbral  = config?.umbral_aprobacion_javi ?? 1000;

      const nuevoEstado: FacturaRecibida['estado'] = factura.estado === 'revision_javi'
        ? 'pendiente_pago'
        : total > umbral ? 'revision_javi' : 'pendiente_pago';

      await avanzarEstadoFactura(factura.id, nuevoEstado, updates);

      // Notificar UI inmediatamente — no esperar al asiento
      onUpdate({ ...factura, ...updates, estado: nuevoEstado });

      // Asiento borrador (no-crítico: si falla no bloquea el flujo)
      try {
        const totalDebe  = asientoLineas.reduce((s, l) => s + l.debe,  0);
        const totalHaber = asientoLineas.reduce((s, l) => s + l.haber, 0);
        await insertAsientoBorrador({
          sociedad_id_ref:    factura.sociedad_id_ref,
          fecha:              form.fecha_factura,
          numero:             null,
          concepto:           `Fra. ${form.numero_factura || factura.id.slice(0, 8)} — ${form.proveedor_nombre}`,
          lineas:             asientoLineas,
          total_debe:         totalDebe,
          total_haber:        totalHaber,
          estado:             'borrador',
          movimiento_id:      null,
          factura_recibida_id: factura.id,
          factura_emitida_id: null,
        });
      } catch (asientoErr) {
        console.error('Asiento borrador no creado (no crítico):', asientoErr);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al procesar la factura');
    } finally {
      setSaving(false);
    }
  }

  async function handlePagar() {
    setSaving(true);
    setError(null);
    try {
      await avanzarEstadoFactura(factura.id, 'pagada');
      onUpdate({ ...factura, estado: 'pagada' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al marcar como pagada');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmarRechazo() {
    if (!motivoRechazo.trim()) return;
    setSaving(true);
    setError(null);
    try {
      // notas = motivo de rechazo + paso donde se rechazó (hasta tener columnas propias)
      const notaRechazo = `[RECHAZADA en ${ESTADO_LABEL[factura.estado]}] ${motivoRechazo.trim()}`;
      await avanzarEstadoFactura(factura.id, 'rechazada', {
        notas: factura.notas ? `${factura.notas}\n${notaRechazo}` : notaRechazo,
      });
      onUpdate({
        ...factura,
        estado: 'rechazada',
        notas: factura.notas ? `${factura.notas}\n${notaRechazo}` : notaRechazo,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al rechazar la factura');
    } finally {
      setSaving(false);
      setRechazando(false);
    }
  }

  // ── Permisos ───────────────────────────────────────────────────────────────

  const puedeAprobar =
    (factura.estado === 'borrador_ocr'  && (rol === 'guille' || test)) ||
    (factura.estado === 'revision_javi' && (rol === 'guille' || rol === 'javi' || test));
  const puedePagar    = factura.estado === 'pendiente_pago' && (rol === 'alicia' || test);
  const puedeRechazar = !isReadOnly && (puedeAprobar || puedePagar) && !rechazando;

  const labelAprobar =
    factura.estado === 'revision_javi' ? 'Aprobar revisión' :
    total > (config?.umbral_aprobacion_javi ?? 1000) ? 'Dar visto bueno → Revisión' :
    'Dar visto bueno';

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full bg-zinc-900">

      {/* ── Header ── */}
      <div className="px-5 py-4 border-b border-white/[0.06] shrink-0 bg-zinc-900">
        <div className="flex items-start justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold text-zinc-500 mb-0.5 font-mono">{factura.proveedor_nif ?? '—'}</p>
            <p className="text-base font-black text-white leading-tight mb-2">{factura.proveedor_nombre}</p>
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-2xl font-black text-white tracking-tight">
                {isPrivateMode ? '€ ****' : fmt(factura.total)}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${ESTADO_COLOR[factura.estado]}`}>
                {ESTADO_LABEL[factura.estado]}
              </span>
            </div>
            <p className="text-[11px] text-zinc-600 mt-1">{factura.fecha_factura}</p>
          </div>

          {/* Botones cabecera */}
          <div className="flex items-center gap-2 ml-3 -mt-0.5 shrink-0">
            {factura.archivo_url && (
              <a
                href={factura.archivo_url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold text-zinc-400 hover:text-white border border-white/10 hover:border-white/20 rounded-lg transition-all"
                title="Ver PDF original"
              >
                <ExternalLink size={11} />
                Previsualizar
              </a>
            )}
            <button onClick={onClose} className="p-1 text-zinc-600 hover:text-zinc-300 transition-colors">
              <X size={15} />
            </button>
          </div>
        </div>

        {/* OCR badge row */}
        {c && !isReadOnly && (
          <div className="flex items-center gap-3 mt-3 text-[9px] text-zinc-600 font-bold uppercase tracking-widest">
            <span>OCR</span>
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400 inline-block" />Alta ≥85%</span>
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-amber-400 inline-block" />Media</span>
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-red-400 inline-block" />Baja</span>
          </div>
        )}
      </div>

      {/* ── Error banner ── */}
      {error && (
        <div className="mx-4 mt-3 flex items-start gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2.5 shrink-0">
          <AlertCircle size={13} className="text-red-400 mt-0.5 shrink-0" />
          <p className="text-xs text-red-300 leading-relaxed">{error}</p>
          <button onClick={() => setError(null)} className="ml-auto text-red-500 hover:text-red-300 shrink-0">
            <X size={11} />
          </button>
        </div>
      )}

      {/* ── Scrollable body ── */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">

        {/* Proveedor + Factura */}
        <Card title="Datos de la factura">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nombre proveedor" value={form.proveedor_nombre} onChange={set('proveedor_nombre')}
                {...cf('proveedor_nombre')} required disabled={isReadOnly} />
              <Field label="NIF / CIF" value={form.proveedor_nif} onChange={set('proveedor_nif')}
                {...cf('proveedor_nif')} disabled={isReadOnly} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Nº factura" value={form.numero_factura} onChange={set('numero_factura')}
                {...cf('numero_factura')} disabled={isReadOnly} />
              <Field label="Fecha emisión" value={form.fecha_factura} onChange={set('fecha_factura')}
                {...cf('fecha_factura')} type="date" required disabled={isReadOnly} />
              <Field label="Vencimiento" value={form.fecha_vencimiento} onChange={set('fecha_vencimiento')}
                {...cf('fecha_vencimiento')} type="date" disabled={isReadOnly} />
            </div>
            <Field label="Concepto / descripción" value={form.concepto} onChange={set('concepto')}
              {...cf('concepto')} disabled={isReadOnly} />
          </div>
        </Card>

        {/* Importes + total pagar */}
        <Card title="Importes">
          <div className="grid grid-cols-3 gap-3 mb-3">
            <Field label="Base imponible" value={form.base_imponible} onChange={set('base_imponible')}
              {...cf('base_imponible')} type="number" required disabled={isReadOnly} />
            <Field label="IVA %" value={form.tipo_iva} onChange={v => {
              const tiva = parseFloat(v) || 0;
              set('tipo_iva')(v);
              set('cuota_iva')(String(+(base * tiva / 100).toFixed(2)));
            }} {...cf('tipo_iva')} type="number" disabled={isReadOnly} />
            <Field label="Cuota IVA" value={form.cuota_iva} onChange={set('cuota_iva')}
              {...cf('cuota_iva')} type="number" disabled={isReadOnly} />
            <Field label="Retención %" value={form.retencion_pct} onChange={v => {
              const rpct = parseFloat(v) || 0;
              set('retencion_pct')(v);
              set('retencion_importe')(String(+(base * rpct / 100).toFixed(2)));
            }} {...cf('retencion_pct')} type="number" disabled={isReadOnly} />
            <Field label="Retención €" value={form.retencion_importe} onChange={set('retencion_importe')}
              {...cf('retencion_importe')} type="number" disabled={isReadOnly} />
            <Field label="Total factura" value={form.total} onChange={set('total')}
              {...cf('total')} type="number" required disabled={isReadOnly} />
          </div>
          <div className="flex items-center justify-between bg-zinc-700/40 rounded-lg px-3 py-2.5 border border-white/[0.05]">
            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Total a pagar</span>
            <span className="text-sm font-black text-white">{fmt(totalPagar)}</span>
          </div>
        </Card>

        {/* Asiento contable automático */}
        <Card title="Asiento contable">
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">Cuenta de gasto</span>
              {form.cuenta_gasto === sugerida && (
                <span className="text-[9px] text-blue-400 font-bold uppercase tracking-widest">Sugerida por OCR</span>
              )}
            </div>
            <div className="relative">
              <select
                value={form.cuenta_gasto}
                onChange={e => set('cuenta_gasto')(e.target.value)}
                disabled={isReadOnly}
                className="w-full appearance-none bg-zinc-700/50 border border-white/10 rounded-lg px-2.5 py-2 text-sm text-white focus:outline-none focus:border-blue-500/40 transition-colors [color-scheme:dark] disabled:opacity-40 pr-7"
              >
                {CUENTAS_GASTO.map(cc => (
                  <option key={cc.codigo} value={cc.codigo}>
                    {cc.codigo} — {cc.descripcion}
                  </option>
                ))}
              </select>
              <ChevronDown size={11} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
            </div>
          </div>

          <div className="rounded-lg border border-white/[0.06] overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-zinc-700/30">
                  <th className="text-left px-3 py-2 text-[9px] font-bold text-zinc-500 uppercase tracking-widest">Cuenta</th>
                  <th className="text-right px-3 py-2 text-[9px] font-bold text-zinc-500 uppercase tracking-widest w-20">Debe</th>
                  <th className="text-right px-3 py-2 text-[9px] font-bold text-zinc-500 uppercase tracking-widest w-20">Haber</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {asientoLineas.map((l, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2">
                      <span className="font-mono text-zinc-300 font-bold">{l.cuenta_codigo}</span>
                      <span className="text-zinc-500 ml-2">{l.cuenta_descripcion}</span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-zinc-200">
                      {l.debe > 0 ? fmt(l.debe) : <span className="text-zinc-700">—</span>}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-zinc-400">
                      {l.haber > 0 ? fmt(l.haber) : <span className="text-zinc-700">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!isReadOnly && (
            <p className="text-[9px] text-zinc-600 mt-2">Se creará en Diario Borrador al dar visto bueno.</p>
          )}
        </Card>

        {/* Notas */}
        <Card title="Notas internas">
          <textarea
            value={form.notas}
            onChange={e => set('notas')(e.target.value)}
            disabled={isReadOnly}
            rows={2}
            className="w-full bg-zinc-700/50 border border-white/10 rounded-lg px-2.5 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/40 transition-colors resize-none disabled:opacity-40"
            placeholder="Observaciones, instrucciones de pago…"
          />
        </Card>

        {/* Motivo de rechazo (visible cuando está rechazada) */}
        {factura.estado === 'rechazada' && factura.notas && factura.notas.includes('[RECHAZADA') && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-4 space-y-1.5">
            <p className="text-[9px] font-black text-red-400 uppercase tracking-widest">Motivo del rechazo</p>
            <p className="text-sm text-red-300">
              {factura.notas.split('\n').find(l => l.startsWith('[RECHAZADA'))?.replace(/\[RECHAZADA en [^\]]+\]\s*/, '') ?? '—'}
            </p>
          </div>
        )}
      </div>

      {/* ── Actions bar ── */}
      {!isReadOnly && (
        <div className="px-4 py-3 border-t border-white/[0.06] shrink-0 bg-zinc-900">

          {/* Formulario de rechazo inline */}
          {rechazando ? (
            <div className="space-y-3">
              <p className="text-[10px] font-black text-red-400 uppercase tracking-widest">
                Motivo del rechazo — {ESTADO_LABEL[factura.estado]}
              </p>
              <textarea
                value={motivoRechazo}
                onChange={e => setMotivoRechazo(e.target.value)}
                autoFocus
                rows={2}
                placeholder="Describe el motivo del rechazo…"
                className="w-full bg-zinc-800 border border-red-500/30 rounded-lg px-2.5 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500/50 transition-colors resize-none"
              />
              <div className="flex items-center gap-2">
                <button
                  onClick={() => { setRechazando(false); setMotivoRechazo(''); }}
                  disabled={saving}
                  className="flex-1 py-2 text-xs font-bold text-zinc-400 hover:text-zinc-200 border border-white/10 hover:border-white/20 rounded-xl transition-all disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => { void handleConfirmarRechazo(); }}
                  disabled={saving || !motivoRechazo.trim()}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-black text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors disabled:opacity-50"
                >
                  {saving ? <Loader2 size={12} className="animate-spin" /> : <XCircle size={12} />}
                  Confirmar rechazo
                </button>
              </div>
            </div>
          ) : (
            /* Barra normal de acciones */
            <div className="flex items-center justify-between gap-3">
              {puedeRechazar && (
                <button
                  onClick={() => setRechazando(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-red-400 hover:text-red-300 border border-red-500/20 hover:border-red-400/30 rounded-xl transition-all"
                >
                  <XCircle size={12} />Rechazar
                </button>
              )}
              <div className="ml-auto flex items-center gap-2">
                {puedeAprobar && (
                  <button
                    onClick={() => { void handleAprobar(); }}
                    disabled={saving}
                    className="flex items-center gap-1.5 px-5 py-2 text-xs font-black uppercase tracking-widest bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-colors disabled:opacity-50"
                  >
                    {saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
                    {labelAprobar}
                  </button>
                )}
                {puedePagar && (
                  <button
                    onClick={() => { void handlePagar(); }}
                    disabled={saving}
                    className="flex items-center gap-1.5 px-5 py-2 text-xs font-black uppercase tracking-widest bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors disabled:opacity-50"
                  >
                    {saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
                    Marcar pagada
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Footer solo lectura */}
      {isReadOnly && (
        <div className="px-4 py-3 border-t border-white/[0.06] shrink-0 bg-zinc-900">
          <p className="text-xs text-zinc-600 text-center">
            {factura.estado === 'pagada' ? 'Factura pagada — solo lectura' : 'Factura rechazada — solo lectura'}
          </p>
        </div>
      )}
    </div>
  );
}
