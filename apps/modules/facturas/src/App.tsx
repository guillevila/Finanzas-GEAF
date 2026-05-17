/// <reference types="vite/client" />
import { useState, useEffect, useMemo } from 'react';
import { formatCurrency } from '@alsari/utils';
import type { Invoice, InvoiceStatus } from '@alsari/types';
import {
  Receipt, RefreshCw, AlertTriangle, Search, CheckCircle2,
  Clock, XCircle, Archive, ChevronRight, Filter,
  FileText, Building2, Calendar,
} from 'lucide-react';

const API_URL = ((import.meta.env?.['VITE_API_URL'] as string | undefined) ?? 'http://127.0.0.1:8787') + '/api/invoices';

const STATUS_CONFIG: Record<InvoiceStatus, { label: string; color: string; badge: string; icon: typeof Clock }> = {
  pending: { label: 'Pendiente', color: 'text-amber-400', badge: 'bg-amber-500/15 border-amber-500/30 text-amber-400', icon: Clock },
  en_propiedad: { label: 'En Propiedad', color: 'text-blue-400', badge: 'bg-blue-500/15 border-blue-500/30 text-blue-400', icon: Building2 },
  en_finanzas: { label: 'En Finanzas', color: 'text-purple-400', badge: 'bg-purple-500/15 border-purple-500/30 text-purple-400', icon: FileText },
  paid: { label: 'Pagada', color: 'text-emerald-400', badge: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400', icon: CheckCircle2 },
  paid_archived: { label: 'Archivada', color: 'text-zinc-500', badge: 'bg-zinc-800 border-zinc-700 text-zinc-500', icon: Archive },
  rejected: { label: 'Rechazada', color: 'text-rose-400', badge: 'bg-rose-500/15 border-rose-500/30 text-rose-400', icon: XCircle },
};

const ALL_STATUSES: InvoiceStatus[] = ['pending', 'en_propiedad', 'en_finanzas', 'paid', 'paid_archived', 'rejected'];

function StatusBadge({ status }: { status: InvoiceStatus }) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-widest ${cfg.badge}`}>
      <Icon size={10} />
      {cfg.label}
    </span>
  );
}

export function FacturasApp() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | 'all'>('all');
  const [selected, setSelected] = useState<Invoice | null>(null);

  const fetchInvoices = async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json() as { success: boolean; data: Invoice[] };
      if (json.success && Array.isArray(json.data)) setInvoices(json.data);
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void fetchInvoices(); }, []);

  const filtered = useMemo(() => invoices.filter(inv => {
    const matchSearch = !search ||
      inv.provider.toLowerCase().includes(search.toLowerCase()) ||
      inv.project.toLowerCase().includes(search.toLowerCase()) ||
      inv.id.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || inv.status === statusFilter;
    return matchSearch && matchStatus;
  }), [invoices, search, statusFilter]);

  const summary = useMemo(() => ({
    total: invoices.length,
    pending: invoices.filter(i => i.status === 'pending').length,
    enRevision: invoices.filter(i => i.status === 'en_propiedad' || i.status === 'en_finanzas').length,
    paid: invoices.filter(i => i.status === 'paid' || i.status === 'paid_archived').length,
    totalAmount: invoices.reduce((s, i) => s + i.amount, 0),
    pendingAmount: invoices.filter(i => ['pending', 'en_propiedad', 'en_finanzas'].includes(i.status)).reduce((s, i) => s + i.amount, 0),
  }), [invoices]);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <RefreshCw size={32} className="animate-spin text-blue-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-8">
        <div className="text-center space-y-4">
          <AlertTriangle size={48} className="text-rose-500 mx-auto" />
          <p className="text-white font-black text-xl">Error de conexión</p>
          <p className="text-zinc-500 text-sm">No se pudo cargar la lista de facturas.</p>
          <button
            onClick={() => { void fetchInvoices(); }}
            className="flex items-center gap-2 mx-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all"
          >
            <RefreshCw size={16} /> Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-40 bg-zinc-950/80 backdrop-blur-xl border-b border-white/5 px-8 py-5">
        <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1">
          <span>ALSARI CAPITAL</span>
          <ChevronRight size={10} />
          <span className="text-blue-400">Facturas</span>
        </div>
        <h1 className="text-3xl font-black tracking-tighter text-white flex items-center gap-3">
          <Receipt size={24} className="text-blue-500" />
          Control de Facturas
        </h1>
      </header>

      <main className="px-8 py-8 space-y-8">
        {/* Summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Facturas', value: String(summary.total), sub: 'en el sistema', color: 'text-white' },
            { label: 'Pendientes de Revisión', value: String(summary.pending + summary.enRevision), sub: formatCurrency(summary.pendingAmount), color: 'text-amber-400' },
            { label: 'Pagadas', value: String(summary.paid), sub: 'completadas', color: 'text-emerald-400' },
            { label: 'Importe Total', value: formatCurrency(summary.totalAmount), sub: 'todas las facturas', color: 'text-blue-400' },
          ].map(({ label, value, sub, color }) => (
            <div key={label} className="glass-panel rounded-2xl p-5">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2">{label}</p>
              <p className={`text-xl font-black ${color}`}>{value}</p>
              <p className="text-xs text-zinc-600 mt-1">{sub}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              placeholder="Buscar por proveedor, proyecto o ID..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-zinc-900/60 border border-white/10 rounded-2xl text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/40 transition-all font-medium"
            />
          </div>
          <div className="relative">
            <Filter size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as InvoiceStatus | 'all')}
              className="appearance-none pl-9 pr-8 py-3 bg-zinc-900/60 border border-white/10 rounded-2xl text-sm font-bold text-zinc-200 focus:outline-none focus:border-blue-500/40 transition-all cursor-pointer"
            >
              <option value="all">Todos los estados</option>
              {ALL_STATUSES.map(s => (
                <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Invoice list */}
        {invoices.length === 0 ? (
          <div className="glass-panel rounded-2xl p-16 text-center">
            <Receipt size={48} className="text-zinc-700 mx-auto mb-4" />
            <p className="text-zinc-500 font-black uppercase tracking-widest text-sm">Sin facturas registradas</p>
            <p className="text-zinc-700 text-xs mt-2">El servidor no devolvió facturas en este momento.</p>
          </div>
        ) : (
          <div className="glass-panel rounded-2xl overflow-hidden border border-white/5">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white/[0.02] border-b border-white/5">
                    {['ID', 'Fecha', 'Proveedor', 'Proyecto', 'Importe', 'Estado', ''].map(h => (
                      <th key={h} className="px-6 py-4 text-[10px] font-black text-zinc-500 uppercase tracking-widest whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.02]">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-16 text-center text-zinc-600 font-bold">
                        No se encontraron facturas con estos filtros
                      </td>
                    </tr>
                  ) : filtered.map(inv => (
                    <tr
                      key={inv.id}
                      onClick={() => setSelected(inv === selected ? null : inv)}
                      className={`group cursor-pointer transition-colors ${selected?.id === inv.id ? 'bg-blue-500/5' : 'hover:bg-white/[0.02]'}`}
                    >
                      <td className="px-6 py-4 font-mono text-xs text-zinc-400">{inv.id}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-sm text-zinc-400">
                          <Calendar size={12} className="text-zinc-600" />
                          {new Date(inv.date).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">
                          {inv.provider}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-zinc-400">{inv.project}</td>
                      <td className="px-6 py-4 font-mono text-sm font-black text-white">{formatCurrency(inv.amount)}</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="px-6 py-4">
                        <ChevronRight size={16} className={`transition-colors ${selected?.id === inv.id ? 'text-blue-400 rotate-90' : 'text-zinc-700 group-hover:text-zinc-400'}`} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Detail drawer */}
        {selected && (
          <div className="glass-panel rounded-2xl p-6 border border-blue-500/20 bg-blue-500/5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1">Detalle Factura</p>
                <h3 className="text-lg font-black text-white">{selected.provider}</h3>
                <p className="text-sm text-zinc-400">{selected.project}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black text-white">{formatCurrency(selected.amount)}</p>
                <p className="text-xs text-zinc-500 mt-0.5">{new Date(selected.date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <StatusBadge status={selected.status} />
              <span className="font-mono text-xs text-zinc-600">{selected.id}</span>
              {selected.fileUrl && (
                <a
                  href={selected.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-xs font-bold text-blue-400 hover:text-blue-300 transition-colors"
                >
                  <FileText size={12} /> Ver documento
                </a>
              )}
            </div>
            {selected.rejectionReason && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest mb-1">Motivo de Rechazo</p>
                <p className="text-sm text-rose-300">{selected.rejectionReason}</p>
              </div>
            )}
          </div>
        )}

        <div className="text-center text-[10px] font-mono text-zinc-700 pt-4">
          Mostrando {filtered.length} de {invoices.length} facturas
        </div>
      </main>
    </div>
  );
}
