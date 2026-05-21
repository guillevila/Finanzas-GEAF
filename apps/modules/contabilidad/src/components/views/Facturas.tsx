import { useEffect, useState, useRef, useCallback } from 'react';
import {
  Upload, Loader2, AlertTriangle, X, FileText,
  RefreshCw, CheckCircle, Clock, XCircle, CreditCard,
} from 'lucide-react';
import {
  getFacturasRecibidas, procesarFacturaPdf, getConfiguracion,
  deleteFacturaRecibida,
} from '../../lib/contabilidadApi';
import { FacturaReviewPanel } from '../FacturaReviewPanel';
import type {
  FacturaRecibida, EstadoFacturaRecibida, ConfiguracionContabilidad,
} from '@alsari/types';

// ── Constantes ────────────────────────────────────────────────────────────────

const ESTADO_META: Record<EstadoFacturaRecibida, {
  label: string; color: string; icon: React.ComponentType<{ size?: number }>;
}> = {
  borrador_ocr:   { label: 'Por revisar',    color: 'text-amber-300   bg-amber-500/15   border-amber-500/20',  icon: AlertTriangle },
  revision_javi:  { label: 'Pendiente Javi', color: 'text-blue-300    bg-blue-500/15    border-blue-500/20',   icon: Clock },
  pendiente_pago: { label: 'Pendiente pago', color: 'text-violet-300  bg-violet-500/15  border-violet-500/20', icon: CreditCard },
  pagada:         { label: 'Pagada',         color: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/20',icon: CheckCircle },
  rechazada:      { label: 'Rechazada',      color: 'text-red-400     bg-red-500/15     border-red-500/20',    icon: XCircle },
};

const FILTROS: Array<{ key: EstadoFacturaRecibida | 'todas'; label: string }> = [
  { key: 'todas',         label: 'Todas' },
  { key: 'borrador_ocr',  label: 'Por revisar' },
  { key: 'revision_javi', label: 'Pend. Javi' },
  { key: 'pendiente_pago',label: 'Pend. pago' },
  { key: 'pagada',        label: 'Pagadas' },
  { key: 'rechazada',     label: 'Rechazadas' },
];

// ── UploadZone ────────────────────────────────────────────────────────────────

type UploadState = 'idle' | 'uploading' | 'done' | 'error';

function UploadZone({
  sociedades, onCreated,
}: {
  sociedades: { id: string; nombre: string }[];
  onCreated: (f: FacturaRecibida) => void;
}) {
  const [state, setState]       = useState<UploadState>('idle');
  const [sociedad, setSociedad] = useState(sociedades[0]?.id ?? '');
  const [err, setErr]           = useState('');
  const [dragging, setDragging] = useState(false);
  const fileRef                 = useRef<HTMLInputElement>(null);

  const process = useCallback(async (file: File) => {
    if (!sociedad) { setErr('Selecciona una sociedad'); return; }
    setState('uploading');
    setErr('');
    try {
      const factura = await procesarFacturaPdf(file, sociedad);
      onCreated(factura);
      setState('done');
      setTimeout(() => setState('idle'), 2000);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error procesando factura');
      setState('error');
    }
  }, [sociedad, onCreated]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) void process(f);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) void process(f);
  };

  return (
    <div className="rounded-2xl border border-white/5 bg-zinc-900/40 p-5 space-y-4">
      <div className="flex items-center gap-3">
        <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest flex-1">Subir factura</p>
        {sociedades.length > 1 && (
          <select
            value={sociedad}
            onChange={e => setSociedad(e.target.value)}
            className="bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-xs text-white appearance-none focus:outline-none [color-scheme:dark]"
          >
            {sociedades.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
          </select>
        )}
      </div>

      <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFile} className="hidden" />
      <div
        onClick={() => state === 'idle' && fileRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`border border-dashed rounded-xl py-8 flex flex-col items-center gap-3 transition-all cursor-pointer
          ${dragging ? 'border-blue-500/50 bg-blue-500/5' : 'border-white/10 hover:border-white/20 hover:bg-white/[0.01]'}
          ${state !== 'idle' ? 'pointer-events-none' : ''}`}
      >
        {state === 'idle' && (
          <>
            <Upload size={20} className="text-zinc-500" />
            <div className="text-center">
              <p className="text-sm font-bold text-zinc-400">Arrastra el PDF aquí o haz clic</p>
              <p className="text-xs text-zinc-600 mt-0.5">PDF, JPG o PNG · Claude analiza y extrae los datos</p>
            </div>
          </>
        )}
        {state === 'uploading' && (
          <>
            <Loader2 size={20} className="animate-spin text-blue-400" />
            <p className="text-sm text-zinc-400">Analizando con OCR…</p>
          </>
        )}
        {state === 'done' && (
          <>
            <CheckCircle size={20} className="text-emerald-400" />
            <p className="text-sm font-bold text-emerald-300">¡Factura procesada y lista para revisar!</p>
          </>
        )}
        {state === 'error' && (
          <>
            <AlertTriangle size={20} className="text-red-400" />
            <div className="text-center space-y-1">
              <p className="text-sm text-red-300">Error al procesar</p>
              {err && <p className="text-xs text-zinc-500 max-w-xs">{err.slice(0, 150)}</p>}
              <button
                onClick={e => { e.stopPropagation(); setState('idle'); setErr(''); }}
                className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                Reintentar
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ── FacturaRow ────────────────────────────────────────────────────────────────

function FacturaRow({
  factura, isSelected, isPrivateMode, onClick, onDelete,
}: {
  factura: FacturaRecibida;
  isSelected: boolean;
  isPrivateMode: boolean;
  onClick: () => void;
  onDelete: (id: string) => void;
}) {
  const meta = ESTADO_META[factura.estado];
  const Icon = meta.icon;
  const fmt = (n: number) => isPrivateMode ? '€ ****'
    : n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });

  return (
    <tr
      onClick={onClick}
      className={`cursor-pointer transition-colors hover:bg-white/[0.02] group ${isSelected ? 'bg-white/[0.04]' : ''}`}
    >
      <td className="px-4 py-3 text-xs text-zinc-400 font-mono whitespace-nowrap">{factura.fecha_factura}</td>
      <td className="px-4 py-3 max-w-[200px]">
        <p className="text-xs font-bold text-zinc-200 truncate">{factura.proveedor_nombre}</p>
        {factura.numero_factura && (
          <p className="text-[10px] text-zinc-500 truncate">{factura.numero_factura}</p>
        )}
      </td>
      <td className="px-4 py-3 text-xs text-zinc-400 max-w-[160px]">
        <p className="truncate">{factura.concepto ?? '—'}</p>
      </td>
      <td className="px-4 py-3 text-right">
        <span className={`text-xs font-bold font-mono ${isPrivateMode ? 'text-zinc-500' : 'text-white'}`}>
          {fmt(factura.total)}
        </span>
      </td>
      <td className="px-4 py-3">
        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.color}`}>
          <Icon size={9} />{meta.label}
        </span>
      </td>
      <td className="px-4 py-3 text-center w-8">
        <button
          onClick={e => { e.stopPropagation(); if (confirm('¿Eliminar esta factura?')) onDelete(factura.id); }}
          className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-red-400 transition-all"
        >
          <X size={12} />
        </button>
      </td>
    </tr>
  );
}

// ── ConfigPanel ───────────────────────────────────────────────────────────────

function ConfigPanel({ config, onSave }: { config: ConfiguracionContabilidad; onSave: (c: ConfiguracionContabilidad) => void }) {
  const [form, setForm]   = useState(config);
  const [saving, setSaving] = useState(false);

  const set = (k: keyof ConfiguracionContabilidad) => (v: string) =>
    setForm(f => ({ ...f, [k]: k === 'umbral_aprobacion_javi' ? parseFloat(v) || 0 : v }));

  const save = async () => {
    setSaving(true);
    try {
      const { updateConfiguracion } = await import('../../lib/contabilidadApi');
      await updateConfiguracion({
        umbral_aprobacion_javi: form.umbral_aprobacion_javi,
        email_guille: form.email_guille,
        email_javi:   form.email_javi,
        email_alicia: form.email_alicia,
      });
      onSave(form);
    } catch { /* silently */ }
    setSaving(false);
  };

  const lbl = 'block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1';
  const inp = 'w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50 transition-colors [color-scheme:dark]';

  return (
    <div className="rounded-2xl border border-white/5 bg-zinc-900/40 p-5 space-y-4">
      <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Configuración del workflow</p>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={lbl}>Umbral aprobación Javi (€)</label>
          <input type="number" value={form.umbral_aprobacion_javi} onChange={e => set('umbral_aprobacion_javi')(e.target.value)} className={inp} />
        </div>
        <div />
        <div>
          <label className={lbl}>Email Guille</label>
          <input type="email" value={form.email_guille} onChange={e => set('email_guille')(e.target.value)} className={inp} />
        </div>
        <div>
          <label className={lbl}>Email Javi</label>
          <input type="email" value={form.email_javi} onChange={e => set('email_javi')(e.target.value)} className={inp} />
        </div>
        <div className="col-span-2">
          <label className={lbl}>Email Alicia</label>
          <input type="email" value={form.email_alicia} onChange={e => set('email_alicia')(e.target.value)} className={inp} />
        </div>
      </div>
      <button
        onClick={() => { void save(); }}
        disabled={saving}
        className="flex items-center gap-2 px-4 py-2 text-xs font-black uppercase tracking-widest bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors disabled:opacity-50"
      >
        {saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
        Guardar configuración
      </button>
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

export function Facturas({ isPrivateMode, sociedades, userEmail }: Props) {
  const [facturas, setFacturas]       = useState<FacturaRecibida[]>([]);
  const [config, setConfig]           = useState<ConfiguracionContabilidad | null>(null);
  const [loading, setLoading]         = useState(true);
  const [filtro, setFiltro]           = useState<EstadoFacturaRecibida | 'todas'>('todas');
  const [selected, setSelected]       = useState<FacturaRecibida | null>(null);
  const [showConfig, setShowConfig]   = useState(false);
  const [showUpload, setShowUpload]   = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [fs, cfg] = await Promise.allSettled([
        getFacturasRecibidas(),
        getConfiguracion(),
      ]);
      if (fs.status  === 'fulfilled') setFacturas(fs.value);
      if (cfg.status === 'fulfilled') setConfig(cfg.value);
    } catch { /* silently */ }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const visible = filtro === 'todas'
    ? facturas
    : facturas.filter(f => f.estado === filtro);

  const counts = (['borrador_ocr', 'revision_javi', 'pendiente_pago'] as EstadoFacturaRecibida[])
    .reduce<Partial<Record<EstadoFacturaRecibida, number>>>((acc, e) => {
      acc[e] = facturas.filter(f => f.estado === e).length;
      return acc;
    }, {});

  const handleCreated = (f: FacturaRecibida) => {
    setFacturas(prev => [f, ...prev]);
    setSelected(f);
    setFiltro('borrador_ocr');
    setShowUpload(false);
  };

  const handleUpdate = (updated: FacturaRecibida) => {
    setFacturas(prev => prev.map(f => f.id === updated.id ? updated : f));
    setSelected(updated);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteFacturaRecibida(id);
      setFacturas(prev => prev.filter(f => f.id !== id));
      if (selected?.id === id) setSelected(null);
    } catch { /* silently */ }
  };

  return (
    <div className={`flex gap-6 items-start ${selected ? 'flex-row' : ''}`}>

      {/* ── Main list ──────────────────────────────────────────────────────── */}
      <div className={`${selected ? 'w-[420px] shrink-0' : 'flex-1'} min-w-0 space-y-5`}>

        {/* Toolbar */}
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => setShowUpload(v => !v)}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-black uppercase tracking-widest rounded-xl border transition-all
              ${showUpload ? 'bg-blue-600 text-white border-blue-600' : 'border-white/10 text-zinc-400 hover:text-zinc-200 hover:border-white/20'}`}
          >
            <Upload size={13} />Subir PDF
          </button>
          <button
            onClick={() => setShowConfig(v => !v)}
            className={`flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-xl border transition-all
              ${showConfig ? 'bg-white/5 border-white/10 text-zinc-200' : 'border-white/5 text-zinc-500 hover:text-zinc-300'}`}
          >
            Configuración
          </button>
          <button onClick={() => { void load(); }} className="ml-auto text-zinc-600 hover:text-zinc-300 transition-colors" title="Recargar">
            <RefreshCw size={14} />
          </button>
        </div>

        {/* Upload zone */}
        {showUpload && <UploadZone sociedades={sociedades} onCreated={handleCreated} />}

        {/* Config panel */}
        {showConfig && config && (
          <ConfigPanel config={config} onSave={c => { setConfig(c); setShowConfig(false); }} />
        )}

        {/* Status filter tabs */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {FILTROS.map(({ key, label }) => {
            const count = key !== 'todas' ? counts[key as EstadoFacturaRecibida] : undefined;
            return (
              <button
                key={key}
                onClick={() => setFiltro(key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap transition-all
                  ${filtro === key ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.03]'}`}
              >
                {label}
                {count !== undefined && count > 0 && (
                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300">{count}</span>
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
            <FileText size={32} className="opacity-30" />
            <p className="text-sm">
              {filtro === 'todas'
                ? 'No hay facturas. Sube un PDF para empezar.'
                : `Sin facturas en "${ESTADO_META[filtro as EstadoFacturaRecibida]?.label ?? filtro}".`}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/5 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5 bg-zinc-900/60">
                  {['Fecha', 'Proveedor', 'Concepto', 'Total', 'Estado', ''].map(h => (
                    <th key={h} className={`text-[10px] font-black text-zinc-500 uppercase tracking-widest px-4 py-3
                      ${h === 'Total' ? 'text-right' : h === '' ? 'text-center w-8' : 'text-left'}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {visible.map(f => (
                  <FacturaRow
                    key={f.id}
                    factura={f}
                    isSelected={selected?.id === f.id}
                    isPrivateMode={isPrivateMode}
                    onClick={() => setSelected(prev => prev?.id === f.id ? null : f)}
                    onDelete={id => { void handleDelete(id); }}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="text-[11px] text-zinc-600 text-right">{visible.length} facturas</p>
      </div>

      {/* ── Review panel ───────────────────────────────────────────────────── */}
      {selected && (
        <div className="flex-1 min-w-0 rounded-2xl border border-white/5 overflow-hidden flex flex-col"
             style={{ height: 'calc(100vh - 140px)', position: 'sticky', top: '1rem' }}>
          <FacturaReviewPanel
            factura={selected}
            config={config}
            userEmail={userEmail}
            isPrivateMode={isPrivateMode}
            onClose={() => setSelected(null)}
            onUpdate={updated => {
              handleUpdate(updated);
              if (updated.estado === 'pagada' || updated.estado === 'rechazada') {
                setTimeout(() => setSelected(null), 1500);
              }
            }}
          />
        </div>
      )}
    </div>
  );
}
