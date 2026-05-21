import { useState, useMemo } from 'react';
import { X, CheckCircle, XCircle, Loader2, ChevronDown } from 'lucide-react';
import type {
  FacturaRecibida, ConfiguracionContabilidad, RolAprobacion, OcrConfianza, LineaAsiento,
} from '@alsari/types';
import {
  avanzarEstadoFactura, registrarCorreccionOcr, insertAsientoBorrador,
} from '../lib/contabilidadApi';

// ── PGC accounts catalog ──────────────────────────────────────────────────────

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
  if (/arrendamiento|alquiler/.test(t))              return '621';
  if (/reparaci|reforma|obra|mantenimiento/.test(t)) return '622';
  if (/notari|abogad|asesor|gestor|consultor|honorario/.test(t)) return '623';
  if (/seguro/.test(t))                              return '625';
  if (/banco|comisi[oó]n|custodia/.test(t))         return '626';
  if (/publicidad|marketing/.test(t))               return '627';
  if (/agua|luz|electricidad|gas|suministro/.test(t)) return '628';
  if (/material|construcci|sanitar/.test(t))         return '600';
  if (/impuesto|tasa|tributo/.test(t))               return '631';
  if (/sueldo|n[oó]mina|salario/.test(t))           return '641';
  return '629';
}

// ── Accounting entry builder ──────────────────────────────────────────────────

function buildLineasAsiento(
  cuentaGasto: string,
  base: number,
  cuotaIva: number,
  retencion: number,
  totalPagar: number,
): LineaAsiento[] {
  const desc = CUENTAS_GASTO.find(c => c.codigo === cuentaGasto)?.descripcion ?? 'Gasto';
  const lineas: LineaAsiento[] = [];
  lineas.push({ cuenta_codigo: cuentaGasto, cuenta_descripcion: desc,  debe: base,     haber: 0 });
  if (cuotaIva > 0)
    lineas.push({ cuenta_codigo: '472', cuenta_descripcion: 'H.P. IVA soportado', debe: cuotaIva, haber: 0 });
  if (retencion > 0)
    lineas.push({ cuenta_codigo: '4751', cuenta_descripcion: 'H.P. acreedora retenciones', debe: 0, haber: retencion });
  lineas.push({ cuenta_codigo: '400',  cuenta_descripcion: 'Proveedores',         debe: 0,        haber: totalPagar });
  return lineas;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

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

function dot(c: number | undefined): string {
  if (c === undefined) return 'bg-zinc-600';
  if (c >= 0.85) return 'bg-emerald-500';
  if (c >= 0.50) return 'bg-amber-400';
  return 'bg-red-500';
}

const ESTADO_LABEL: Record<FacturaRecibida['estado'], string> = {
  borrador_ocr:   'Por revisar',
  revision_javi:  'Pendiente Javi',
  pendiente_pago: 'Pendiente pago',
  pagada:         'Pagada',
  rechazada:      'Rechazada',
};

const ESTADO_COLOR: Record<FacturaRecibida['estado'], string> = {
  borrador_ocr:   'bg-amber-500/15 text-amber-300 border border-amber-500/20',
  revision_javi:  'bg-blue-500/15 text-blue-300 border border-blue-500/20',
  pendiente_pago: 'bg-violet-500/15 text-violet-300 border border-violet-500/20',
  pagada:         'bg-emerald-500/15 text-emerald-300 border border-emerald-500/20',
  rechazada:      'bg-red-500/15 text-red-400 border border-red-500/20',
};

function fmt(n: number, priv: boolean) {
  if (priv) return '****';
  return n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
}

// ── Field component ───────────────────────────────────────────────────────────

function Field({
  label, value, onChange, confianza, type = 'text', disabled = false, required = false,
}: {
  label: string; value: string; onChange: (v: string) => void;
  confianza?: number; type?: string; disabled?: boolean; required?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const isHigh = confianza !== undefined && confianza >= 0.85 && !editing;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
          {label}{required && <span className="text-red-400 ml-0.5">*</span>}
        </span>
        {confianza !== undefined && (
          <span className={`inline-block h-1.5 w-1.5 rounded-full shrink-0 ${dot(confianza)}`} />
        )}
      </div>
      {isHigh ? (
        <div className="flex items-center gap-2 group min-h-[32px]">
          <span className="flex-1 text-sm text-white font-medium">
            {value || <span className="text-zinc-600">—</span>}
          </span>
          <button type="button" onClick={() => setEditing(true)} disabled={disabled}
            className="opacity-0 group-hover:opacity-100 text-[10px] text-zinc-600 hover:text-zinc-400 transition-all">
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
          className="w-full bg-zinc-800/60 border border-white/8 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/40 transition-colors [color-scheme:dark] disabled:opacity-40"
        />
      )}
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
  const rol = detectarRol(userEmail, config);
  const test = esTestMode(config);
  const c = factura.ocr_confianza as OcrConfianza | null;

  const [saving, setSaving] = useState(false);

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

  // Live accounting preview
  const asientoPreview = useMemo(() => {
    const base   = parseFloat(form.base_imponible)   || 0;
    const cuota  = parseFloat(form.cuota_iva)         || 0;
    const ret    = parseFloat(form.retencion_importe) || 0;
    const total  = parseFloat(form.total)             || 0;
    const pagar  = total - ret;
    return buildLineasAsiento(form.cuenta_gasto, base, cuota, ret, pagar);
  }, [form.base_imponible, form.cuota_iva, form.retencion_importe, form.total, form.cuenta_gasto]);

  async function registrarCorrecciones(formFinal: DraftForm) {
    const raw = factura.ocr_raw as Record<string, unknown> | null;
    if (!raw) return;
    const campos: (keyof DraftForm)[] = [
      'proveedor_nombre', 'proveedor_nif', 'numero_factura', 'fecha_factura',
      'fecha_vencimiento', 'base_imponible', 'tipo_iva', 'cuota_iva',
      'retencion_pct', 'retencion_importe', 'total', 'concepto',
    ];
    await Promise.allSettled(campos.map(campo => {
      const ocrVal = String(raw[campo] ?? '');
      return registrarCorreccionOcr(campo, ocrVal === formFinal[campo] || (!ocrVal && !formFinal[campo]));
    }));
  }

  function buildUpdates() {
    const base  = parseFloat(form.base_imponible)    || 0;
    const tiva  = parseFloat(form.tipo_iva)           || 21;
    const civa  = parseFloat(form.cuota_iva)          || 0;
    const rpct  = parseFloat(form.retencion_pct)      || 0;
    const rimp  = parseFloat(form.retencion_importe)  || 0;
    const total = parseFloat(form.total)              || 0;
    return {
      proveedor_nombre:  form.proveedor_nombre.trim() || 'Desconocido',
      ...(form.proveedor_nif    ? { proveedor_nif:     form.proveedor_nif }    : {}),
      ...(form.numero_factura   ? { numero_factura:    form.numero_factura }   : {}),
      ...(form.fecha_vencimiento? { fecha_vencimiento: form.fecha_vencimiento }: {}),
      ...(form.concepto         ? { concepto:          form.concepto }         : {}),
      ...(form.notas            ? { notas:             form.notas }            : {}),
      fecha_factura:    form.fecha_factura,
      base_imponible:   base,
      tipo_iva:         tiva,
      cuota_iva:        civa,
      retencion_pct:    rpct,
      retencion_importe:rimp,
      total,
      total_a_pagar:    total - rimp,
      cuenta_gasto:     form.cuenta_gasto || null,
    } as Partial<Omit<FacturaRecibida, 'id' | 'created_at' | 'updated_at'>>;
  }

  async function handleAprobar() {
    setSaving(true);
    try {
      await registrarCorrecciones(form);
      const updates = buildUpdates();
      const total   = parseFloat(form.total) || 0;
      const umbral  = config?.umbral_aprobacion_javi ?? 1000;
      const nuevoEstado = factura.estado === 'revision_javi'
        ? 'pendiente_pago'
        : total > umbral ? 'revision_javi' : 'pendiente_pago';

      await avanzarEstadoFactura(factura.id, nuevoEstado, updates);

      // Crear asiento borrador automáticamente
      const base  = parseFloat(form.base_imponible)   || 0;
      const cuota = parseFloat(form.cuota_iva)         || 0;
      const ret   = parseFloat(form.retencion_importe) || 0;
      const lineas = buildLineasAsiento(form.cuenta_gasto, base, cuota, ret, total - ret);
      const totalDebe  = lineas.reduce((s, l) => s + l.debe,  0);
      const totalHaber = lineas.reduce((s, l) => s + l.haber, 0);
      await insertAsientoBorrador({
        sociedad_id_ref:   factura.sociedad_id_ref,
        fecha:             form.fecha_factura,
        numero:            null,
        concepto:          `Factura ${form.numero_factura || factura.id.slice(0, 8)} — ${form.proveedor_nombre}`,
        lineas,
        total_debe:        totalDebe,
        total_haber:       totalHaber,
        estado:            'borrador',
        movimiento_id:     null,
        factura_recibida_id: factura.id,
        factura_emitida_id:  null,
      });

      onUpdate({ ...factura, ...updates, estado: nuevoEstado });
    } catch { /* silently fail */ }
    setSaving(false);
  }

  async function handlePagar() {
    setSaving(true);
    try {
      await avanzarEstadoFactura(factura.id, 'pagada');
      onUpdate({ ...factura, estado: 'pagada' });
    } catch { /* silently fail */ }
    setSaving(false);
  }

  async function handleRechazar() {
    setSaving(true);
    try {
      await avanzarEstadoFactura(factura.id, 'rechazada');
      onUpdate({ ...factura, estado: 'rechazada' });
    } catch { /* silently fail */ }
    setSaving(false);
  }

  const puedeAprobar =
    (factura.estado === 'borrador_ocr'  && (rol === 'guille' || test)) ||
    (factura.estado === 'revision_javi' && (rol === 'javi'   || test));
  const puedePagar   = factura.estado === 'pendiente_pago' && (rol === 'alicia' || test);
  const puedeRechazar = !isReadOnly && (puedeAprobar || puedePagar);

  const labelAprobar = factura.estado === 'revision_javi' ? 'Aprobar' :
    (() => {
      const total  = parseFloat(form.total) || 0;
      const umbral = config?.umbral_aprobacion_javi ?? 1000;
      return total > umbral ? 'Dar visto bueno → Javi' : 'Dar visto bueno';
    })();

  const totalPagar = (parseFloat(form.total) || 0) - (parseFloat(form.retencion_importe) || 0);

  return (
    <div className="flex flex-col h-full bg-zinc-950">

      {/* Header */}
      <div className="flex items-start justify-between px-6 pt-6 pb-5 border-b border-white/5 shrink-0">
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest truncate">
            {factura.proveedor_nif ?? 'Sin NIF'}
          </p>
          <p className="text-lg font-black text-white leading-tight truncate">{factura.proveedor_nombre}</p>
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-3xl font-black text-white tracking-tight">
              {isPrivateMode ? '€ ****' : fmt(factura.total, false)}
            </span>
            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${ESTADO_COLOR[factura.estado]}`}>
              {ESTADO_LABEL[factura.estado]}
            </span>
          </div>
          <p className="text-xs text-zinc-500">{factura.fecha_factura}</p>
        </div>
        <button onClick={onClose} className="ml-4 p-1 text-zinc-600 hover:text-zinc-300 transition-colors shrink-0">
          <X size={16} />
        </button>
      </div>

      {/* OCR confidence legend */}
      {c && !isReadOnly && (
        <div className="px-6 py-2 border-b border-white/5 flex items-center gap-4 text-[10px] text-zinc-600">
          <span className="font-bold uppercase tracking-widest">OCR</span>
          <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block" />Alta ≥85%</span>
          <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-amber-400 inline-block" />Media</span>
          <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-red-500 inline-block" />Baja</span>
        </div>
      )}

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto">

        {/* Proveedor */}
        <section className="px-6 py-5 border-b border-white/5">
          <h3 className="text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-4">Proveedor</h3>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Nombre" value={form.proveedor_nombre} onChange={set('proveedor_nombre')}
              {...cf('proveedor_nombre')} required disabled={isReadOnly} />
            <Field label="NIF / CIF" value={form.proveedor_nif} onChange={set('proveedor_nif')}
              {...cf('proveedor_nif')} disabled={isReadOnly} />
          </div>
        </section>

        {/* Factura */}
        <section className="px-6 py-5 border-b border-white/5">
          <h3 className="text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-4">Factura</h3>
          <div className="grid grid-cols-3 gap-4">
            <Field label="Número" value={form.numero_factura} onChange={set('numero_factura')}
              {...cf('numero_factura')} disabled={isReadOnly} />
            <Field label="Fecha emisión" value={form.fecha_factura} onChange={set('fecha_factura')}
              {...cf('fecha_factura')} type="date" required disabled={isReadOnly} />
            <Field label="Vencimiento" value={form.fecha_vencimiento} onChange={set('fecha_vencimiento')}
              {...cf('fecha_vencimiento')} type="date" disabled={isReadOnly} />
          </div>
        </section>

        {/* Importes */}
        <section className="px-6 py-5 border-b border-white/5">
          <h3 className="text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-4">Importes</h3>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <Field label="Base imponible" value={form.base_imponible} onChange={set('base_imponible')}
              {...cf('base_imponible')} type="number" required disabled={isReadOnly} />
            <Field label="IVA %" value={form.tipo_iva} onChange={v => {
              const tiva = parseFloat(v) || 0;
              const base = parseFloat(form.base_imponible) || 0;
              set('tipo_iva')(v);
              set('cuota_iva')(String(+(base * tiva / 100).toFixed(2)));
            }} {...cf('tipo_iva')} type="number" disabled={isReadOnly} />
            <Field label="Cuota IVA" value={form.cuota_iva} onChange={set('cuota_iva')}
              {...cf('cuota_iva')} type="number" disabled={isReadOnly} />
            <Field label="Retención %" value={form.retencion_pct} onChange={v => {
              const rpct = parseFloat(v) || 0;
              const base = parseFloat(form.base_imponible) || 0;
              set('retencion_pct')(v);
              set('retencion_importe')(String(+(base * rpct / 100).toFixed(2)));
            }} {...cf('retencion_pct')} type="number" disabled={isReadOnly} />
            <Field label="Retención €" value={form.retencion_importe} onChange={set('retencion_importe')}
              {...cf('retencion_importe')} type="number" disabled={isReadOnly} />
            <Field label="Total factura" value={form.total} onChange={set('total')}
              {...cf('total')} type="number" required disabled={isReadOnly} />
          </div>
          {/* Total a pagar highlight */}
          <div className="rounded-xl bg-white/[0.03] border border-white/5 px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-zinc-500 font-bold uppercase tracking-widest">Total a pagar</span>
            <span className="text-base font-black text-white">{fmt(totalPagar, isPrivateMode)}</span>
          </div>
        </section>

        {/* Contabilidad */}
        <section className="px-6 py-5 border-b border-white/5">
          <h3 className="text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-4">Contabilidad</h3>

          {/* Cuenta gasto selector */}
          <div className="space-y-1.5 mb-4">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
              Cuenta de gasto
            </span>
            <div className="relative">
              <select
                value={form.cuenta_gasto}
                onChange={e => set('cuenta_gasto')(e.target.value)}
                disabled={isReadOnly}
                className="w-full appearance-none bg-zinc-800/60 border border-white/8 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/40 transition-colors [color-scheme:dark] disabled:opacity-40 pr-8"
              >
                {CUENTAS_GASTO.map(c => (
                  <option key={c.codigo} value={c.codigo}>
                    {c.codigo} — {c.descripcion}
                    {c.codigo === sugerida ? ' (sugerida)' : ''}
                  </option>
                ))}
              </select>
              <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
            </div>
          </div>

          {/* Asiento preview */}
          <div className="rounded-xl border border-white/5 overflow-hidden">
            <div className="px-4 py-2.5 bg-white/[0.02] border-b border-white/5">
              <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Vista previa del asiento</p>
            </div>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left px-4 py-2 text-[9px] font-bold text-zinc-600 uppercase tracking-widest">Cuenta</th>
                  <th className="text-right px-4 py-2 text-[9px] font-bold text-zinc-600 uppercase tracking-widest">Debe</th>
                  <th className="text-right px-4 py-2 text-[9px] font-bold text-zinc-600 uppercase tracking-widest">Haber</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {asientoPreview.map((l, i) => (
                  <tr key={i} className={l.debe > 0 ? '' : 'text-zinc-500'}>
                    <td className="px-4 py-2.5 font-mono">
                      <span className="text-zinc-400">{l.cuenta_codigo}</span>
                      <span className="text-zinc-600 ml-2">{l.cuenta_descripcion}</span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-zinc-200">
                      {l.debe > 0 ? fmt(l.debe, isPrivateMode) : ''}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-zinc-400">
                      {l.haber > 0 ? fmt(l.haber, isPrivateMode) : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Concepto y notas */}
        <section className="px-6 py-5">
          <h3 className="text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-4">Descripción</h3>
          <div className="space-y-4">
            <Field label="Concepto" value={form.concepto} onChange={set('concepto')}
              {...cf('concepto')} disabled={isReadOnly} />
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Notas internas</span>
              <textarea
                value={form.notas}
                onChange={e => set('notas')(e.target.value)}
                disabled={isReadOnly}
                rows={2}
                className="w-full bg-zinc-800/60 border border-white/8 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/40 transition-colors resize-none disabled:opacity-40"
                placeholder="Observaciones, instrucciones de pago…"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Actions */}
      {!isReadOnly && (
        <div className="px-6 py-4 border-t border-white/5 flex items-center justify-between gap-3 shrink-0 bg-zinc-950">
          {puedeRechazar && (
            <button onClick={() => { void handleRechazar(); }} disabled={saving}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-red-400 hover:text-red-300 border border-red-500/20 hover:border-red-400/30 rounded-xl transition-all disabled:opacity-50">
              <XCircle size={13} />Rechazar
            </button>
          )}
          <div className="ml-auto flex items-center gap-2">
            {puedeAprobar && (
              <button onClick={() => { void handleAprobar(); }} disabled={saving}
                className="flex items-center gap-1.5 px-5 py-2.5 text-xs font-black uppercase tracking-widest bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-colors disabled:opacity-50">
                {saving ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle size={13} />}
                {labelAprobar}
              </button>
            )}
            {puedePagar && (
              <button onClick={() => { void handlePagar(); }} disabled={saving}
                className="flex items-center gap-1.5 px-5 py-2.5 text-xs font-black uppercase tracking-widest bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors disabled:opacity-50">
                {saving ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle size={13} />}
                Marcar pagada
              </button>
            )}
          </div>
        </div>
      )}

      {isReadOnly && (
        <div className="px-6 py-4 border-t border-white/5 shrink-0">
          <p className="text-xs text-zinc-600 text-center">
            {factura.estado === 'pagada' ? 'Factura pagada — solo lectura' : 'Factura rechazada — solo lectura'}
          </p>
        </div>
      )}
    </div>
  );
}
