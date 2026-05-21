import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Plus, Loader2, X, FileText, Send, CheckCircle, Clock, XCircle,
  Trash2, ChevronDown, RefreshCw, Building2, AlertCircle,
} from 'lucide-react';
import {
  getFacturasEmitidas, insertFacturaEmitida, updateFacturaEmitida,
  getContactos,
} from '../../lib/contabilidadApi';
import type { FacturaEmitida, EstadoFacturaEmitida, LineaFactura, Contacto } from '@alsari/types';

// ── Status metadata ───────────────────────────────────────────────────────────

const ESTADO_META: Record<EstadoFacturaEmitida, { label: string; color: string; icon: React.ComponentType<{ size?: number }> }> = {
  borrador: { label: 'Borrador',  color: 'text-zinc-300    bg-zinc-500/15    border-zinc-500/20',   icon: FileText },
  emitida:  { label: 'Emitida',   color: 'text-blue-300    bg-blue-500/15    border-blue-500/20',   icon: Send },
  cobrada:  { label: 'Cobrada',   color: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/20', icon: CheckCircle },
  vencida:  { label: 'Vencida',   color: 'text-amber-300   bg-amber-500/15   border-amber-500/20',  icon: Clock },
  anulada:  { label: 'Anulada',   color: 'text-red-400     bg-red-500/15     border-red-500/20',    icon: XCircle },
};

const FILTROS: Array<{ key: EstadoFacturaEmitida | 'todas'; label: string }> = [
  { key: 'todas',    label: 'Todas' },
  { key: 'borrador', label: 'Borradores' },
  { key: 'emitida',  label: 'Emitidas' },
  { key: 'cobrada',  label: 'Cobradas' },
  { key: 'vencida',  label: 'Vencidas' },
  { key: 'anulada',  label: 'Anuladas' },
];

const TIPOS_IVA = ['21', '10', '5', '4', '0'];
const SERIES    = ['A', 'B', 'C', 'R'];

// ── Auto-numbering ────────────────────────────────────────────────────────────

function nextNumero(facturas: FacturaEmitida[], serie: string): string {
  const year = new Date().getFullYear();
  const nums = facturas
    .filter(f => f.serie === serie)
    .map(f => parseInt(f.numero_factura.split('-').pop() ?? '0', 10))
    .filter(n => !isNaN(n) && n > 0);
  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  return `${serie}-${year}-${String(next).padStart(3, '0')}`;
}

// ── Portal SelectField ────────────────────────────────────────────────────────

function SelectField({
  label, value, onChange, options, disabled = false, placeholder,
}: {
  label?: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos]   = useState({ top: 0, left: 0, width: 0 });
  const btnRef          = useRef<HTMLButtonElement>(null);
  const sel             = options.find(o => o.value === value);

  function openMenu() {
    if (disabled || !btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const menuH = Math.min(options.length * 36 + 8, 260);
    const top = (window.innerHeight - r.bottom) < menuH ? r.top - menuH - 4 : r.bottom + 4;
    setPos({ top, left: r.left, width: r.width });
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener('scroll', close, { capture: true, passive: true });
    return () => window.removeEventListener('scroll', close, { capture: true });
  }, [open]);

  return (
    <div>
      {label && <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">{label}</p>}
      <button
        ref={btnRef}
        type="button"
        disabled={disabled}
        onMouseDown={e => { e.preventDefault(); if (open) setOpen(false); else openMenu(); }}
        className={`w-full flex items-center justify-between h-8 px-2 rounded-md text-sm font-medium transition-all border
          ${open ? 'bg-white/[0.06] border-white/15' : 'bg-zinc-900 border-white/10 hover:border-white/15'}
          ${disabled ? 'opacity-40 pointer-events-none' : ''}`}
      >
        <span className={sel ? 'text-white' : 'text-zinc-600'}>{sel?.label ?? placeholder ?? '—'}</span>
        <ChevronDown size={11} className="text-zinc-500 ml-2 shrink-0" />
      </button>

      {open && createPortal(
        <>
          <div className="fixed inset-0 z-[9998]" onMouseDown={() => setOpen(false)} />
          <div
            style={{ top: pos.top, left: pos.left, width: pos.width }}
            className="fixed z-[9999] bg-zinc-900 border border-white/10 rounded-lg shadow-2xl overflow-y-auto max-h-[260px] py-1"
          >
            {options.map(o => (
              <button
                key={o.value}
                type="button"
                onMouseDown={e => { e.stopPropagation(); onChange(o.value); setOpen(false); }}
                className={`w-full text-left px-3 py-2 text-sm transition-colors
                  ${o.value === value ? 'bg-white/[0.08] text-white font-medium' : 'text-zinc-300 hover:bg-white/[0.04] hover:text-white'}`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}

// ── Invoice HTML Preview ──────────────────────────────────────────────────────

type PreviewData = {
  numero_factura: string;
  serie: string;
  fecha_factura: string;
  fecha_vencimiento: string;
  emisor_nombre: string;
  cliente_nombre: string;
  cliente_nif: string;
  cliente_direccion: string;
  lineas: LineaFactura[];
  base_imponible: number;
  tipo_iva: number;
  cuota_iva: number;
  retencion_pct: number;
  retencion_importe: number;
  total: number;
  total_a_cobrar: number;
  notas: string;
};

function InvoicePreview({ data }: { data: PreviewData }) {
  const fmt = (n: number) => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

  return (
    <div className="w-full h-full bg-[#f8f6f0] overflow-y-auto p-8 font-sans text-zinc-900">
      <div className="max-w-2xl mx-auto">

        {/* Header: emisor + invoice title */}
        <div className="flex items-start justify-between mb-10">
          <div>
            <div className="w-10 h-10 rounded-lg bg-zinc-900 flex items-center justify-center mb-3">
              <Building2 size={18} className="text-white" />
            </div>
            <h2 className="text-lg font-black text-zinc-900">{data.emisor_nombre || '—'}</h2>
            <p className="text-xs text-zinc-500 mt-0.5">CIF: —</p>
            <p className="text-xs text-zinc-500">España</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Factura</p>
            <p className="text-2xl font-black text-zinc-900">{data.numero_factura || '—'}</p>
            <div className="mt-2 space-y-0.5">
              <p className="text-xs text-zinc-500">Fecha: <span className="text-zinc-700 font-medium">{data.fecha_factura || '—'}</span></p>
              {data.fecha_vencimiento && (
                <p className="text-xs text-zinc-500">Vencimiento: <span className="text-zinc-700 font-medium">{data.fecha_vencimiento}</span></p>
              )}
            </div>
          </div>
        </div>

        {/* Client block */}
        <div className="bg-zinc-100/80 rounded-xl p-4 mb-8">
          <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">Facturado a</p>
          <p className="text-sm font-bold text-zinc-800">{data.cliente_nombre || '—'}</p>
          {data.cliente_nif && <p className="text-xs text-zinc-500 mt-0.5">NIF: {data.cliente_nif}</p>}
          {data.cliente_direccion && <p className="text-xs text-zinc-500">{data.cliente_direccion}</p>}
        </div>

        {/* Line items */}
        <table className="w-full mb-6">
          <thead>
            <tr className="border-b-2 border-zinc-200">
              <th className="pb-2 text-left text-[9px] font-black uppercase tracking-widest text-zinc-400">Descripción</th>
              <th className="pb-2 text-right text-[9px] font-black uppercase tracking-widest text-zinc-400 w-16">Cant.</th>
              <th className="pb-2 text-right text-[9px] font-black uppercase tracking-widest text-zinc-400 w-24">P. Unit.</th>
              <th className="pb-2 text-right text-[9px] font-black uppercase tracking-widest text-zinc-400 w-24">Total</th>
            </tr>
          </thead>
          <tbody>
            {data.lineas.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-xs text-zinc-400">Sin líneas</td>
              </tr>
            ) : data.lineas.map((l, i) => (
              <tr key={i} className="border-b border-zinc-100">
                <td className="py-2.5 text-sm text-zinc-800">{l.descripcion || '—'}</td>
                <td className="py-2.5 text-right text-sm text-zinc-700 font-mono">{l.cantidad}</td>
                <td className="py-2.5 text-right text-sm text-zinc-700 font-mono">{fmt(l.precio_unitario)}</td>
                <td className="py-2.5 text-right text-sm font-bold text-zinc-800 font-mono">{fmt(l.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="ml-auto w-64">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-zinc-600">
              <span>Base imponible</span>
              <span className="font-mono">{fmt(data.base_imponible)}</span>
            </div>
            <div className="flex justify-between text-zinc-600">
              <span>IVA ({data.tipo_iva}%)</span>
              <span className="font-mono">{fmt(data.cuota_iva)}</span>
            </div>
            {data.retencion_importe > 0 && (
              <div className="flex justify-between text-zinc-600">
                <span>Retención ({data.retencion_pct}%)</span>
                <span className="font-mono text-red-600">-{fmt(data.retencion_importe)}</span>
              </div>
            )}
            <div className="flex justify-between font-black text-base text-zinc-900 border-t-2 border-zinc-300 pt-2 mt-2">
              <span>TOTAL</span>
              <span className="font-mono">{fmt(data.total_a_cobrar)}</span>
            </div>
          </div>
        </div>

        {/* Notes */}
        {data.notas && (
          <div className="mt-8 p-4 bg-zinc-100/80 rounded-xl">
            <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">Notas</p>
            <p className="text-xs text-zinc-600 leading-relaxed whitespace-pre-wrap">{data.notas}</p>
          </div>
        )}

        <p className="text-center text-[10px] text-zinc-300 mt-10">
          Generado con Alsari Capital OS · alsari.net
        </p>
      </div>
    </div>
  );
}

// ── Factura Emitida Modal ─────────────────────────────────────────────────────

type ModalProps = {
  factura: FacturaEmitida | null;
  facturasList: FacturaEmitida[];
  contactos: Contacto[];
  sociedades: { id: string; nombre: string }[];
  isPrivateMode: boolean;
  onClose: () => void;
  onSave: (f: FacturaEmitida) => void;
};

type EmitidaForm = {
  sociedad_id_ref: string;
  serie: string;
  numero_factura: string;
  cliente_nombre: string;
  cliente_nif: string;
  cliente_direccion: string;
  fecha_factura: string;
  fecha_vencimiento: string;
  tipo_iva: string;
  retencion_pct: string;
  notas: string;
};

function FacturaEmitidaModal({
  factura, facturasList, contactos, sociedades, isPrivateMode, onClose, onSave,
}: ModalProps) {
  const defaultSerie = 'A';
  const defaultSociedad = sociedades[0]?.id ?? '';

  const [form, setForm] = useState<EmitidaForm>(factura ? {
    sociedad_id_ref:   factura.sociedad_id_ref,
    serie:             factura.serie,
    numero_factura:    factura.numero_factura,
    cliente_nombre:    factura.cliente_nombre,
    cliente_nif:       factura.cliente_nif       ?? '',
    cliente_direccion: factura.cliente_direccion  ?? '',
    fecha_factura:     factura.fecha_factura,
    fecha_vencimiento: factura.fecha_vencimiento  ?? '',
    tipo_iva:          String(factura.tipo_iva),
    retencion_pct:     String(factura.retencion_pct),
    notas:             factura.notas              ?? '',
  } : {
    sociedad_id_ref:   defaultSociedad,
    serie:             defaultSerie,
    numero_factura:    nextNumero(facturasList, defaultSerie),
    cliente_nombre:    '',
    cliente_nif:       '',
    cliente_direccion: '',
    fecha_factura:     new Date().toISOString().slice(0, 10),
    fecha_vencimiento: '',
    tipo_iva:          '21',
    retencion_pct:     '0',
    notas:             '',
  });

  const [lineas, setLineas] = useState<LineaFactura[]>(
    factura?.lineas ?? [{ descripcion: '', cantidad: 1, precio_unitario: 0, tipo_iva: 21, subtotal: 0 }],
  );
  const [saving, setSaving]  = useState(false);
  const [error, setError]    = useState<string | null>(null);

  const set = (k: keyof EmitidaForm) => (v: string) => {
    setForm(f => {
      const next = { ...f, [k]: v };
      if (k === 'serie') next.numero_factura = nextNumero(facturasList, v);
      return next;
    });
  };

  // Recalculate when serie changes
  useEffect(() => {
    if (!factura) {
      setForm(f => ({ ...f, numero_factura: nextNumero(facturasList, f.serie) }));
    }
  }, [factura, facturasList]);

  // Live calculations
  const tivaNum = parseFloat(form.tipo_iva) || 0;
  const retPct  = parseFloat(form.retencion_pct) || 0;

  const lineasCalc: LineaFactura[] = useMemo(() => lineas.map(l => ({
    ...l,
    tipo_iva: tivaNum,
    subtotal: +(l.cantidad * l.precio_unitario).toFixed(2),
  })), [lineas, tivaNum]);

  const base     = +(lineasCalc.reduce((s, l) => s + l.subtotal, 0)).toFixed(2);
  const cuotaIva = +(base * tivaNum / 100).toFixed(2);
  const retImp   = +(base * retPct / 100).toFixed(2);
  const total    = +(base + cuotaIva).toFixed(2);
  const totalCob = +(total - retImp).toFixed(2);

  // Client selector from contactos
  const clientOptions = contactos
    .filter(c => c.tipo === 'cliente' || c.tipo === 'ambos')
    .map(c => ({ value: c.id, label: c.nombre }));

  function fillFromContacto(id: string) {
    const c = contactos.find(x => x.id === id);
    if (!c) return;
    setForm(f => ({
      ...f,
      cliente_nombre:    c.nombre,
      cliente_nif:       c.nif       ?? '',
      cliente_direccion: c.direccion ?? '',
    }));
  }

  function updateLinea(i: number, field: keyof Omit<LineaFactura, 'tipo_iva' | 'subtotal'>, val: string) {
    setLineas(ls => ls.map((l, idx) => {
      if (idx !== i) return l;
      const next = { ...l };
      if (field === 'descripcion') next.descripcion = val;
      else if (field === 'cantidad') next.cantidad = parseFloat(val) || 0;
      else if (field === 'precio_unitario') next.precio_unitario = parseFloat(val) || 0;
      return next;
    }));
  }

  function addLinea() {
    setLineas(ls => [...ls, { descripcion: '', cantidad: 1, precio_unitario: 0, tipo_iva: tivaNum, subtotal: 0 }]);
  }

  function removeLinea(i: number) {
    setLineas(ls => ls.filter((_, idx) => idx !== i));
  }

  async function handleSave(estado: EstadoFacturaEmitida = 'borrador') {
    if (!form.cliente_nombre.trim()) { setError('El nombre del cliente es obligatorio'); return; }
    if (!form.numero_factura.trim()) { setError('El número de factura es obligatorio'); return; }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        sociedad_id_ref:   form.sociedad_id_ref,
        serie:             form.serie,
        numero_factura:    form.numero_factura.trim(),
        cliente_nombre:    form.cliente_nombre.trim(),
        cliente_nif:       form.cliente_nif       || null,
        cliente_direccion: form.cliente_direccion  || null,
        fecha_factura:     form.fecha_factura,
        fecha_vencimiento: form.fecha_vencimiento  || null,
        lineas:            lineasCalc,
        base_imponible:    base,
        tipo_iva:          tivaNum,
        cuota_iva:         cuotaIva,
        retencion_pct:     retPct,
        retencion_importe: retImp,
        total,
        total_a_cobrar:    totalCob,
        estado,
        movimiento_id:     null,
        notas:             form.notas || null,
      };

      if (factura) {
        await updateFacturaEmitida(factura.id, payload);
        onSave({ ...factura, ...payload });
      } else {
        const created = await insertFacturaEmitida(payload);
        onSave(created);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  }

  async function handleAvanzarEstado(nuevoEstado: EstadoFacturaEmitida) {
    if (!factura) return;
    setSaving(true);
    setError(null);
    try {
      await updateFacturaEmitida(factura.id, { estado: nuevoEstado });
      onSave({ ...factura, estado: nuevoEstado });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cambiar estado');
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [onClose]);

  const emisorNombre = sociedades.find(s => s.id === form.sociedad_id_ref)?.nombre ?? '';
  const isReadOnly   = factura?.estado === 'cobrada' || factura?.estado === 'anulada';

  const previewData: PreviewData = {
    numero_factura:    form.numero_factura,
    serie:             form.serie,
    fecha_factura:     form.fecha_factura,
    fecha_vencimiento: form.fecha_vencimiento,
    emisor_nombre:     emisorNombre,
    cliente_nombre:    form.cliente_nombre,
    cliente_nif:       isPrivateMode ? '****' : form.cliente_nif,
    cliente_direccion: isPrivateMode ? '****' : form.cliente_direccion,
    lineas:            lineasCalc,
    base_imponible:    base,
    tipo_iva:          tivaNum,
    cuota_iva:         cuotaIva,
    retencion_pct:     retPct,
    retencion_importe: retImp,
    total,
    total_a_cobrar:    isPrivateMode ? 0 : totalCob,
    notas:             form.notas,
  };

  const fmtMoney = (n: number) => isPrivateMode ? '€ ****'
    : n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="relative w-full h-full bg-zinc-950 rounded-2xl border border-white/10 overflow-hidden flex flex-col shadow-2xl">

        {/* Header bar */}
        <div className="flex items-center gap-3 px-5 py-3 border-b border-white/[0.06] bg-zinc-900/80 shrink-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Send size={13} className="text-zinc-500 shrink-0" />
            <span className="text-xs font-bold text-zinc-300 truncate">
              {factura ? `Factura ${factura.numero_factura}` : 'Nueva factura emitida'}
            </span>
            {factura && (
              <>
                <span className="text-[10px] text-zinc-600">·</span>
                <span className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border ${ESTADO_META[factura.estado].color}`}>
                  {ESTADO_META[factura.estado].label}
                </span>
              </>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-500 hover:text-white border border-white/10 hover:border-white/20 rounded-lg transition-colors shrink-0"
          >
            <X size={14} />
          </button>
        </div>

        {/* Body split */}
        <div className="flex flex-1 min-h-0">

          {/* Left: invoice preview */}
          <div className="flex-1 border-r border-white/[0.06] min-w-0 overflow-hidden">
            <InvoicePreview data={previewData} />
          </div>

          {/* Right: form */}
          <div className="w-[440px] shrink-0 flex flex-col min-h-0 bg-zinc-900 overflow-hidden">

            {/* Error */}
            {error && (
              <div className="mx-4 mt-4 flex items-start gap-2 bg-red-500/8 border border-red-500/15 rounded-lg px-3 py-2.5 shrink-0">
                <AlertCircle size={12} className="text-red-400 mt-0.5 shrink-0" />
                <p className="text-xs text-red-300 flex-1">{error}</p>
                <button onClick={() => setError(null)} className="text-red-500/60 hover:text-red-400">
                  <X size={11} />
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">

              {/* Emisor + numeración */}
              <div className="space-y-3">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Emisor y numeración</p>
                <div className="grid grid-cols-2 gap-3">
                  <SelectField
                    label="Sociedad emisora"
                    value={form.sociedad_id_ref}
                    onChange={set('sociedad_id_ref')}
                    options={sociedades.map(s => ({ value: s.id, label: s.nombre }))}
                    disabled={isReadOnly}
                  />
                  <SelectField
                    label="Serie"
                    value={form.serie}
                    onChange={v => set('serie')(v)}
                    options={SERIES.map(s => ({ value: s, label: `Serie ${s}` }))}
                    disabled={isReadOnly}
                  />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Número de factura</p>
                  <input
                    value={form.numero_factura}
                    onChange={e => set('numero_factura')(e.target.value)}
                    disabled={isReadOnly}
                    className="w-full h-8 px-2 bg-zinc-800/50 border border-white/10 rounded-md text-sm text-white font-mono focus:outline-none focus:border-white/20 [color-scheme:dark] disabled:opacity-40"
                  />
                </div>
              </div>

              <hr className="border-white/[0.06]" />

              {/* Cliente */}
              <div className="space-y-3">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Cliente</p>
                {clientOptions.length > 0 && (
                  <SelectField
                    label="Seleccionar de contactos"
                    value=""
                    onChange={fillFromContacto}
                    options={[{ value: '', label: '— Buscar contacto —' }, ...clientOptions]}
                    disabled={isReadOnly}
                    placeholder="— Buscar contacto —"
                  />
                )}
                <div>
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Nombre <span className="text-red-400/70">*</span></p>
                  <input
                    value={form.cliente_nombre}
                    onChange={e => set('cliente_nombre')(e.target.value)}
                    disabled={isReadOnly}
                    className="w-full h-8 px-2 bg-zinc-800/50 border border-white/10 rounded-md text-sm text-white focus:outline-none focus:border-white/20 disabled:opacity-40"
                    placeholder="Nombre o razón social"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">NIF / CIF</p>
                    <input
                      value={form.cliente_nif}
                      onChange={e => set('cliente_nif')(e.target.value)}
                      disabled={isReadOnly}
                      className="w-full h-8 px-2 bg-zinc-800/50 border border-white/10 rounded-md text-sm text-white focus:outline-none focus:border-white/20 [color-scheme:dark] disabled:opacity-40"
                      placeholder="B12345678"
                    />
                  </div>
                  <div />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Dirección</p>
                  <input
                    value={form.cliente_direccion}
                    onChange={e => set('cliente_direccion')(e.target.value)}
                    disabled={isReadOnly}
                    className="w-full h-8 px-2 bg-zinc-800/50 border border-white/10 rounded-md text-sm text-white focus:outline-none focus:border-white/20 disabled:opacity-40"
                    placeholder="Calle, Ciudad, CP"
                  />
                </div>
              </div>

              <hr className="border-white/[0.06]" />

              {/* Fechas */}
              <div className="space-y-3">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Fechas</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Emisión <span className="text-red-400/70">*</span></p>
                    <input
                      type="date"
                      value={form.fecha_factura}
                      onChange={e => set('fecha_factura')(e.target.value)}
                      disabled={isReadOnly}
                      className="w-full h-8 px-2 bg-zinc-800/50 border border-white/10 rounded-md text-sm text-white focus:outline-none focus:border-white/20 [color-scheme:dark] disabled:opacity-40"
                    />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Vencimiento</p>
                    <input
                      type="date"
                      value={form.fecha_vencimiento}
                      onChange={e => set('fecha_vencimiento')(e.target.value)}
                      disabled={isReadOnly}
                      className="w-full h-8 px-2 bg-zinc-800/50 border border-white/10 rounded-md text-sm text-white focus:outline-none focus:border-white/20 [color-scheme:dark] disabled:opacity-40"
                    />
                  </div>
                </div>
              </div>

              <hr className="border-white/[0.06]" />

              {/* Line items */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Líneas de factura</p>
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={addLinea}
                      className="flex items-center gap-1 text-[10px] font-bold text-blue-400 hover:text-blue-300 transition-colors"
                    >
                      <Plus size={11} />Añadir línea
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {/* Header */}
                  <div className="grid grid-cols-[1fr_48px_80px_32px] gap-2">
                    <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Descripción</p>
                    <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest text-right">Cant.</p>
                    <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest text-right">P.Unit.</p>
                    <div />
                  </div>
                  {lineas.map((l, i) => (
                    <div key={i} className="grid grid-cols-[1fr_48px_80px_32px] gap-2 items-center">
                      <input
                        value={l.descripcion}
                        onChange={e => updateLinea(i, 'descripcion', e.target.value)}
                        disabled={isReadOnly}
                        className="h-7 px-2 bg-zinc-800/50 border border-white/[0.08] rounded text-xs text-white focus:outline-none focus:border-white/20 disabled:opacity-40"
                        placeholder="Descripción del servicio"
                      />
                      <input
                        type="number"
                        value={l.cantidad}
                        onChange={e => updateLinea(i, 'cantidad', e.target.value)}
                        disabled={isReadOnly}
                        className="h-7 px-1.5 bg-zinc-800/50 border border-white/[0.08] rounded text-xs text-white text-right font-mono focus:outline-none focus:border-white/20 [color-scheme:dark] disabled:opacity-40"
                      />
                      <input
                        type="number"
                        value={l.precio_unitario}
                        onChange={e => updateLinea(i, 'precio_unitario', e.target.value)}
                        disabled={isReadOnly}
                        className="h-7 px-1.5 bg-zinc-800/50 border border-white/[0.08] rounded text-xs text-white text-right font-mono focus:outline-none focus:border-white/20 [color-scheme:dark] disabled:opacity-40"
                      />
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() => removeLinea(i)}
                          className="flex items-center justify-center h-7 w-7 text-zinc-600 hover:text-red-400 transition-colors rounded hover:bg-white/5"
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <hr className="border-white/[0.06]" />

              {/* IVA + retención */}
              <div className="space-y-3">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Impuestos</p>
                <div className="grid grid-cols-2 gap-3">
                  <SelectField
                    label="IVA %"
                    value={form.tipo_iva}
                    onChange={set('tipo_iva')}
                    options={TIPOS_IVA.map(t => ({ value: t, label: `${t}%` }))}
                    disabled={isReadOnly}
                  />
                  <div>
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Retención %</p>
                    <input
                      type="number"
                      value={form.retencion_pct}
                      onChange={e => set('retencion_pct')(e.target.value)}
                      disabled={isReadOnly}
                      className="w-full h-8 px-2 bg-zinc-800/50 border border-white/10 rounded-md text-sm text-white font-mono focus:outline-none focus:border-white/20 [color-scheme:dark] disabled:opacity-40"
                    />
                  </div>
                </div>

                {/* Live totals */}
                <div className="bg-zinc-800/40 rounded-xl p-3 space-y-1.5">
                  <div className="flex justify-between text-xs text-zinc-400">
                    <span>Base imponible</span>
                    <span className="font-mono">{fmtMoney(base)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-zinc-400">
                    <span>IVA ({tivaNum}%)</span>
                    <span className="font-mono">{fmtMoney(cuotaIva)}</span>
                  </div>
                  {retImp > 0 && (
                    <div className="flex justify-between text-xs text-zinc-400">
                      <span>Retención ({retPct}%)</span>
                      <span className="font-mono text-amber-400">-{fmtMoney(retImp)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-bold text-white border-t border-white/[0.08] pt-1.5">
                    <span>Total a cobrar</span>
                    <span className="font-mono">{fmtMoney(totalCob)}</span>
                  </div>
                </div>
              </div>

              <hr className="border-white/[0.06]" />

              {/* Notas */}
              <div className="space-y-2">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Notas</p>
                <textarea
                  value={form.notas}
                  onChange={e => set('notas')(e.target.value)}
                  disabled={isReadOnly}
                  rows={2}
                  className="w-full bg-transparent text-sm text-white placeholder:text-zinc-700 focus:outline-none resize-none disabled:opacity-40 rounded-md px-2 py-1.5 hover:bg-white/[0.02] focus:bg-white/[0.03] focus:ring-1 focus:ring-white/10"
                  placeholder="Condiciones de pago, observaciones…"
                />
              </div>

              <div className="h-2" />
            </div>

            {/* Actions */}
            <div className="px-5 py-4 border-t border-white/[0.06] shrink-0 space-y-2">

              {/* Workflow actions for existing facturas */}
              {factura && factura.estado === 'borrador' && (
                <button
                  onClick={() => { void handleAvanzarEstado('emitida'); }}
                  disabled={saving}
                  className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors disabled:opacity-50"
                >
                  {saving ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                  Emitir factura
                </button>
              )}
              {factura && factura.estado === 'emitida' && (
                <div className="flex gap-2">
                  <button
                    onClick={() => { void handleAvanzarEstado('cobrada'); }}
                    disabled={saving}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-colors disabled:opacity-50"
                  >
                    {saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
                    Cobrada
                  </button>
                  <button
                    onClick={() => { void handleAvanzarEstado('vencida'); }}
                    disabled={saving}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold border border-amber-500/30 text-amber-400 hover:bg-amber-500/10 rounded-xl transition-colors disabled:opacity-50"
                  >
                    <Clock size={12} />
                    Vencida
                  </button>
                  <button
                    onClick={() => { void handleAvanzarEstado('anulada'); }}
                    disabled={saving}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold border border-red-500/20 text-red-400 hover:bg-red-500/8 rounded-xl transition-colors disabled:opacity-50"
                  >
                    <XCircle size={12} />
                  </button>
                </div>
              )}

              {/* Save */}
              {!isReadOnly && (
                <div className="flex gap-2">
                  <button
                    onClick={onClose}
                    className="flex-1 py-2.5 text-xs font-bold text-zinc-500 hover:text-zinc-300 border border-white/[0.08] hover:border-white/15 rounded-xl transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => { void handleSave(factura?.estado ?? 'borrador'); }}
                    disabled={saving}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold bg-zinc-700 hover:bg-zinc-600 text-white rounded-xl transition-colors disabled:opacity-50"
                  >
                    {saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
                    Guardar borrador
                  </button>
                </div>
              )}
              {isReadOnly && (
                <button
                  onClick={onClose}
                  className="w-full py-2.5 text-xs font-bold text-zinc-400 border border-white/[0.08] rounded-xl"
                >
                  Cerrar
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

type Props = {
  isPrivateMode: boolean;
  sociedades: { id: string; nombre: string }[];
  reglas: unknown[];
  userEmail: string | null;
};

export function FacturasEmitidas({ isPrivateMode, sociedades }: Props) {
  const [facturas, setFacturas]       = useState<FacturaEmitida[]>([]);
  const [contactos, setContactos]     = useState<Contacto[]>([]);
  const [loading, setLoading]         = useState(true);
  const [filtro, setFiltro]           = useState<EstadoFacturaEmitida | 'todas'>('todas');
  const [modal, setModal]             = useState<FacturaEmitida | 'new' | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [fs, cs] = await Promise.allSettled([
        getFacturasEmitidas(),
        getContactos(),
      ]);
      if (fs.status === 'fulfilled') setFacturas(fs.value);
      if (cs.status === 'fulfilled') setContactos(cs.value);
    } catch { /* silently */ }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const visible = filtro === 'todas'
    ? facturas
    : facturas.filter(f => f.estado === filtro);

  const counts = (['borrador', 'emitida', 'cobrada', 'vencida'] as EstadoFacturaEmitida[])
    .reduce<Partial<Record<EstadoFacturaEmitida, number>>>((acc, e) => {
      acc[e] = facturas.filter(f => f.estado === e).length;
      return acc;
    }, {});

  function handleSave(f: FacturaEmitida) {
    setFacturas(prev => {
      const exists = prev.find(x => x.id === f.id);
      return exists ? prev.map(x => x.id === f.id ? f : x) : [f, ...prev];
    });
    setModal(null);
  }

  const fmt = (n: number) => isPrivateMode ? '€ ****'
    : n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });

  return (
    <div className="space-y-5">

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <button
          onClick={() => setModal('new')}
          className="flex items-center gap-2 px-4 py-2 text-xs font-black uppercase tracking-widest bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors"
        >
          <Plus size={13} />Nueva factura
        </button>
        <button
          onClick={() => { void load(); }}
          className="ml-auto text-zinc-600 hover:text-zinc-300 transition-colors"
          title="Recargar"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Status filter tabs */}
      <div className="flex items-center gap-1 overflow-x-auto">
        {FILTROS.map(({ key, label }) => {
          const count = key !== 'todas' ? counts[key as EstadoFacturaEmitida] : undefined;
          return (
            <button
              key={key}
              onClick={() => setFiltro(key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap transition-all
                ${filtro === key ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.03]'}`}
            >
              {label}
              {count !== undefined && count > 0 && (
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300">{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={20} className="animate-spin text-zinc-600" />
        </div>
      ) : visible.length === 0 ? (
        <div className="py-20 flex flex-col items-center gap-3 text-zinc-600">
          <Send size={32} className="opacity-30" />
          <p className="text-sm">
            {filtro === 'todas'
              ? 'Sin facturas emitidas. Crea la primera.'
              : `Sin facturas en "${ESTADO_META[filtro as EstadoFacturaEmitida]?.label ?? filtro}".`}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/5 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 bg-zinc-900/60">
                {['Número', 'Cliente', 'Fecha', 'Total', 'Estado'].map(h => (
                  <th key={h} className={`text-[10px] font-black text-zinc-500 uppercase tracking-widest px-4 py-3 text-left
                    ${h === 'Total' ? 'text-right' : ''}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {visible.map(f => {
                const meta = ESTADO_META[f.estado];
                const Icon = meta.icon;
                return (
                  <tr
                    key={f.id}
                    onClick={() => setModal(f)}
                    className="cursor-pointer hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-4 py-3">
                      <p className="text-xs font-bold text-zinc-200 font-mono">{f.numero_factura}</p>
                      <p className="text-[10px] text-zinc-600">Serie {f.serie}</p>
                    </td>
                    <td className="px-4 py-3 max-w-[180px]">
                      <p className="text-xs font-bold text-zinc-200 truncate">{f.cliente_nombre}</p>
                      {f.cliente_nif && (
                        <p className="text-[10px] text-zinc-500 font-mono">{isPrivateMode ? '****' : f.cliente_nif}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs text-zinc-400 font-mono">{f.fecha_factura}</p>
                      {f.fecha_vencimiento && (
                        <p className="text-[10px] text-zinc-600">Vence {f.fecha_vencimiento}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`text-xs font-bold font-mono ${isPrivateMode ? 'text-zinc-500' : 'text-white'}`}>
                        {fmt(f.total_a_cobrar)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.color}`}>
                        <Icon size={9} />{meta.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-[11px] text-zinc-600 text-right">{visible.length} facturas</p>

      {/* Modal */}
      {modal !== null && (
        <FacturaEmitidaModal
          factura={modal === 'new' ? null : modal}
          facturasList={facturas}
          contactos={contactos}
          sociedades={sociedades}
          isPrivateMode={isPrivateMode}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
