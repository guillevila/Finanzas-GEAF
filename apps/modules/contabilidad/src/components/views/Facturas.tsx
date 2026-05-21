import { useEffect, useState } from 'react';
import {
  Plus, X, Loader2, AlertTriangle, CheckCircle, Clock,
  XCircle, FileText, RefreshCw, Trash2,
} from 'lucide-react';
import {
  getFacturasRecibidas, insertFacturaRecibida, updateFacturaRecibida, deleteFacturaRecibida,
  getFacturasEmitidas, updateFacturaEmitida,
} from '../../lib/contabilidadApi';
import type { FacturaRecibida, FacturaEmitida, EstadoFacturaRecibida, EstadoFacturaEmitida } from '@alsari/types';

// ── Estado badges ─────────────────────────────────────────────────────────────

const ESTADO_REC: Record<EstadoFacturaRecibida, { label: string; color: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = {
  recibida:       { label: 'Recibida',   color: 'bg-blue-500/20 text-blue-300',       icon: FileText },
  pendiente_pago: { label: 'Pendiente',  color: 'bg-amber-500/20 text-amber-300',     icon: Clock },
  pagada:         { label: 'Pagada',     color: 'bg-emerald-500/20 text-emerald-300', icon: CheckCircle },
  vencida:        { label: 'Vencida',    color: 'bg-red-500/20 text-red-400',         icon: AlertTriangle },
  anulada:        { label: 'Anulada',    color: 'bg-zinc-700/40 text-zinc-500',       icon: XCircle },
};

const ESTADO_EMI: Record<EstadoFacturaEmitida, { label: string; color: string }> = {
  borrador: { label: 'Borrador', color: 'bg-zinc-700/40 text-zinc-400' },
  emitida:  { label: 'Emitida',  color: 'bg-blue-500/20 text-blue-300' },
  cobrada:  { label: 'Cobrada',  color: 'bg-emerald-500/20 text-emerald-300' },
  vencida:  { label: 'Vencida',  color: 'bg-red-500/20 text-red-400' },
  anulada:  { label: 'Anulada',  color: 'bg-zinc-700/40 text-zinc-500' },
};

// ── Format ────────────────────────────────────────────────────────────────────

function fmt(n: number, priv: boolean) {
  if (priv) return '****';
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);
}

// ── Modal: nueva factura recibida ─────────────────────────────────────────────

type NuevaRecibidaModalProps = {
  sociedades: { id: string; nombre: string }[];
  onClose: () => void;
  onSaved: () => void;
};

function NuevaRecibidaModal({ sociedades, onClose, onSaved }: NuevaRecibidaModalProps) {
  const [form, setForm] = useState({
    sociedad_id_ref:  sociedades[0]?.id ?? '',
    proveedor_nombre: '',
    proveedor_nif:    '',
    fecha_factura:    '',
    numero_factura:   '',
    base_imponible:   '',
    tipo_iva:         '21',
    retencion_pct:    '0',
    fecha_vencimiento: '',
    notas:            '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  const baseNum      = parseFloat(form.base_imponible) || 0;
  const ivaNum       = baseNum * (parseFloat(form.tipo_iva) / 100);
  const retencionNum = baseNum * (parseFloat(form.retencion_pct) / 100);
  const total        = baseNum + ivaNum - retencionNum;

  const handleSave = async () => {
    if (!form.proveedor_nombre || !form.fecha_factura || !form.base_imponible) {
      setError('Proveedor, fecha e importe son obligatorios.');
      return;
    }
    setSaving(true);
    try {
      await insertFacturaRecibida({
        sociedad_id_ref:    form.sociedad_id_ref,
        proveedor_nombre:   form.proveedor_nombre,
        proveedor_nif:      form.proveedor_nif || null,
        fecha_factura:      form.fecha_factura,
        numero_factura:     form.numero_factura || null,
        fecha_vencimiento:  form.fecha_vencimiento || null,
        base_imponible:     baseNum,
        tipo_iva:           parseFloat(form.tipo_iva),
        cuota_iva:          ivaNum,
        retencion_pct:      parseFloat(form.retencion_pct),
        retencion_importe:  retencionNum,
        total:              total,
        total_a_pagar:      total,
        concepto:           null,
        categoria:          null,
        subcategoria:       null,
        proyecto_id_ref:    null,
        estado:             'recibida',
        movimiento_id:      null,
        ocr_raw:            null,
        archivo_url:        null,
        notas:              form.notas || null,
      });
      onSaved();
    } catch {
      setError('Error al guardar. Inténtalo de nuevo.');
    }
    setSaving(false);
  };

  const f = (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm(prev => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl bg-zinc-950 border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
          <h2 className="text-sm font-black text-white uppercase tracking-widest">Nueva factura recibida</h2>
          <button onClick={onClose}><X size={18} className="text-zinc-600 hover:text-zinc-300" /></button>
        </div>
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {error && <p className="text-xs text-red-400 bg-red-950/20 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="field-label">Sociedad</label>
              <select value={form.sociedad_id_ref} onChange={f('sociedad_id_ref')} className="field-input">
                {sociedades.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="field-label">Proveedor *</label>
              <input type="text" value={form.proveedor_nombre} onChange={f('proveedor_nombre')} className="field-input" placeholder="Nombre del proveedor" />
            </div>
            <div>
              <label className="field-label">NIF proveedor</label>
              <input type="text" value={form.proveedor_nif} onChange={f('proveedor_nif')} className="field-input" placeholder="B12345678" />
            </div>
            <div>
              <label className="field-label">Nº factura</label>
              <input type="text" value={form.numero_factura} onChange={f('numero_factura')} className="field-input" placeholder="F-2025/001" />
            </div>
            <div>
              <label className="field-label">Fecha factura *</label>
              <input type="date" value={form.fecha_factura} onChange={f('fecha_factura')} className="field-input" />
            </div>
            <div>
              <label className="field-label">Vencimiento</label>
              <input type="date" value={form.fecha_vencimiento} onChange={f('fecha_vencimiento')} className="field-input" />
            </div>
            <div>
              <label className="field-label">Base imponible *</label>
              <input type="number" step="0.01" value={form.base_imponible} onChange={f('base_imponible')} className="field-input" placeholder="0.00" />
            </div>
            <div>
              <label className="field-label">IVA %</label>
              <select value={form.tipo_iva} onChange={f('tipo_iva')} className="field-input">
                <option value="0">0%</option>
                <option value="4">4%</option>
                <option value="10">10%</option>
                <option value="21">21%</option>
              </select>
            </div>
            <div>
              <label className="field-label">Retención IRPF %</label>
              <input type="number" step="0.01" value={form.retencion_pct} onChange={f('retencion_pct')} className="field-input" placeholder="0" />
            </div>
            <div className="flex items-end">
              <div className="w-full rounded-xl bg-zinc-900 border border-white/10 px-3 py-2">
                <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-black mb-0.5">Total a pagar</p>
                <p className="text-lg font-black text-white">{total.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</p>
              </div>
            </div>
          </div>
          <div>
            <label className="field-label">Notas</label>
            <textarea value={form.notas} onChange={f('notas')} rows={2} className="field-input resize-none" placeholder="Observaciones…" />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
          <button onClick={onClose} className="px-4 py-2 text-xs font-bold text-zinc-500 hover:text-zinc-300 transition-colors">Cancelar</button>
          <button onClick={() => { void handleSave(); }} disabled={saving} className="px-5 py-2 text-xs font-black uppercase tracking-widest bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-colors disabled:opacity-50">
            {saving ? <Loader2 size={14} className="animate-spin" /> : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Tab: Facturas Recibidas ───────────────────────────────────────────────────

type RecibTab = {
  isPrivateMode: boolean;
  sociedades: { id: string; nombre: string }[];
};

function TabRecibidas({ isPrivateMode, sociedades }: RecibTab) {
  const [facturas, setFacturas]   = useState<FacturaRecibida[]>([]);
  const [loading, setLoading]     = useState(true);
  const [modal, setModal]         = useState(false);
  const [filtroEstado, setFiltro] = useState('');

  const load = async () => {
    setLoading(true);
    try { setFacturas(await getFacturasRecibidas()); } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const visible = filtroEstado ? facturas.filter(f => f.estado === filtroEstado) : facturas;
  const totalPendiente = facturas
    .filter(f => f.estado === 'pendiente_pago' || f.estado === 'vencida')
    .reduce((s, f) => s + f.total_a_pagar, 0);

  const markAs = (id: string, estado: EstadoFacturaRecibida) => {
    void updateFacturaRecibida(id, { estado });
    setFacturas(prev => prev.map(f => f.id === id ? { ...f, estado } : f));
  };

  const remove = (id: string) => {
    void deleteFacturaRecibida(id);
    setFacturas(prev => prev.filter(f => f.id !== id));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => setModal(true)} className="flex items-center gap-2 px-4 py-2 text-xs font-black uppercase tracking-widest bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-colors">
          <Plus size={13} />Nueva factura
        </button>
        <select value={filtroEstado} onChange={e => setFiltro(e.target.value)} className="field-input w-40">
          <option value="">Todos los estados</option>
          {(Object.keys(ESTADO_REC) as EstadoFacturaRecibida[]).map(e => (
            <option key={e} value={e}>{ESTADO_REC[e].label}</option>
          ))}
        </select>
        <button onClick={() => { void load(); }} className="ml-auto text-zinc-600 hover:text-zinc-300 transition-colors">
          <RefreshCw size={14} />
        </button>
        {!isPrivateMode && totalPendiente > 0 && (
          <span className="text-xs text-amber-400 font-bold">Pendiente: {fmt(totalPendiente, false)}</span>
        )}
      </div>

      <div className="rounded-2xl border border-white/5 overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center"><Loader2 size={20} className="animate-spin text-zinc-600" /></div>
        ) : visible.length === 0 ? (
          <div className="py-16 text-center text-zinc-600 text-sm">No hay facturas. Crea una nueva.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 bg-zinc-900/60">
                {['Proveedor', 'Fecha', 'Nº', 'Base', 'IVA', 'Total', 'Vto.', 'Estado', ''].map(h => (
                  <th key={h} className="text-left text-[10px] font-black text-zinc-500 uppercase tracking-widest px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.03]">
              {visible.map(f => {
                const est = ESTADO_REC[f.estado];
                const EstIcon = est.icon;
                return (
                  <tr key={f.id} className="hover:bg-white/[0.02] group transition-colors">
                    <td className="px-4 py-3 text-xs text-zinc-200 max-w-[180px] truncate">{f.proveedor_nombre}</td>
                    <td className="px-4 py-3 text-xs text-zinc-400 font-mono whitespace-nowrap">{f.fecha_factura}</td>
                    <td className="px-4 py-3 text-xs text-zinc-500 font-mono">{f.numero_factura ?? '—'}</td>
                    <td className="px-4 py-3 text-xs text-zinc-300 font-mono text-right">{fmt(f.base_imponible, isPrivateMode)}</td>
                    <td className="px-4 py-3 text-xs text-zinc-400 font-mono text-right">{fmt(f.cuota_iva, isPrivateMode)}</td>
                    <td className="px-4 py-3 text-xs text-white font-bold font-mono text-right">{fmt(f.total_a_pagar, isPrivateMode)}</td>
                    <td className="px-4 py-3 text-xs text-zinc-400 font-mono whitespace-nowrap">{f.fecha_vencimiento ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${est.color}`}>
                        <EstIcon size={9} />{est.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
                        {f.estado === 'recibida' && (
                          <button onClick={() => markAs(f.id, 'pendiente_pago')} className="text-[10px] text-amber-400 hover:text-amber-300 font-bold whitespace-nowrap">→ Pendiente</button>
                        )}
                        {(f.estado === 'pendiente_pago' || f.estado === 'vencida') && (
                          <button onClick={() => markAs(f.id, 'pagada')} className="text-[10px] text-emerald-400 hover:text-emerald-300 font-bold">→ Pagada</button>
                        )}
                        <button onClick={() => { if (confirm('¿Eliminar?')) remove(f.id); }} className="text-zinc-600 hover:text-red-400 transition-colors ml-1">
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {modal && <NuevaRecibidaModal sociedades={sociedades} onClose={() => setModal(false)} onSaved={() => { setModal(false); void load(); }} />}
    </div>
  );
}

// ── Tab: Facturas Emitidas ────────────────────────────────────────────────────

function TabEmitidas({ isPrivateMode }: { isPrivateMode: boolean }) {
  const [facturas, setFacturas]   = useState<FacturaEmitida[]>([]);
  const [loading, setLoading]     = useState(true);
  const [filtroEstado, setFiltro] = useState('');

  const load = async () => {
    setLoading(true);
    try { setFacturas(await getFacturasEmitidas()); } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const visible = filtroEstado ? facturas.filter(f => f.estado === filtroEstado) : facturas;

  const markAs = (id: string, estado: EstadoFacturaEmitida) => {
    void updateFacturaEmitida(id, { estado });
    setFacturas(prev => prev.map(f => f.id === id ? { ...f, estado } : f));
  };

  const totalEmitido = facturas
    .filter(f => f.estado === 'emitida' || f.estado === 'cobrada')
    .reduce((s, f) => s + f.lineas.reduce((ls, l) => ls + l.subtotal, 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <select value={filtroEstado} onChange={e => setFiltro(e.target.value)} className="field-input w-40">
          <option value="">Todos los estados</option>
          {(Object.keys(ESTADO_EMI) as EstadoFacturaEmitida[]).map(e => (
            <option key={e} value={e}>{ESTADO_EMI[e].label}</option>
          ))}
        </select>
        <button onClick={() => { void load(); }} className="ml-auto text-zinc-600 hover:text-zinc-300 transition-colors">
          <RefreshCw size={14} />
        </button>
        {!isPrivateMode && totalEmitido > 0 && (
          <span className="text-xs text-emerald-400 font-bold">Emitido: {fmt(totalEmitido, false)}</span>
        )}
      </div>

      <div className="rounded-2xl border border-white/5 overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center"><Loader2 size={20} className="animate-spin text-zinc-600" /></div>
        ) : visible.length === 0 ? (
          <div className="py-16 text-center text-zinc-600 text-sm">No hay facturas emitidas en el sistema.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 bg-zinc-900/60">
                {['Cliente', 'Serie/Nº', 'Fecha', 'Total', 'Estado', ''].map(h => (
                  <th key={h} className="text-left text-[10px] font-black text-zinc-500 uppercase tracking-widest px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.03]">
              {visible.map(f => {
                const est = ESTADO_EMI[f.estado];
                const totalLineas = f.lineas.reduce((s, l) => s + l.subtotal, 0);
                return (
                  <tr key={f.id} className="hover:bg-white/[0.02] group transition-colors">
                    <td className="px-4 py-3 text-xs text-zinc-200 max-w-[200px] truncate">{f.cliente_nombre}</td>
                    <td className="px-4 py-3 text-xs text-zinc-400 font-mono">{f.serie}-{f.numero_factura}</td>
                    <td className="px-4 py-3 text-xs text-zinc-400 font-mono whitespace-nowrap">{f.fecha_factura}</td>
                    <td className="px-4 py-3 text-xs text-white font-bold font-mono">{fmt(totalLineas, isPrivateMode)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${est.color}`}>{est.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
                        {f.estado === 'emitida' && (
                          <button onClick={() => markAs(f.id, 'cobrada')} className="text-[10px] text-emerald-400 hover:text-emerald-300 font-bold">→ Cobrada</button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

type Props = {
  isPrivateMode: boolean;
  sociedades: { id: string; nombre: string }[];
  reglas: unknown[];
};

export function Facturas({ isPrivateMode, sociedades }: Props) {
  const [tab, setTab] = useState<'recibidas' | 'emitidas'>('recibidas');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 border-b border-white/5">
        {(['recibidas', 'emitidas'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-xs font-black uppercase tracking-widest border-b-2 transition-all -mb-px
              ${tab === t ? 'border-blue-500 text-blue-400' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
          >
            {t === 'recibidas' ? 'Recibidas' : 'Emitidas'}
          </button>
        ))}
      </div>

      {tab === 'recibidas'
        ? <TabRecibidas isPrivateMode={isPrivateMode} sociedades={sociedades} />
        : <TabEmitidas  isPrivateMode={isPrivateMode} />
      }
    </div>
  );
}
