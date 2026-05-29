import { useState, useEffect, useMemo } from 'react';
import { BarChart3, TrendingDown, TrendingUp, Landmark, AlertTriangle, Info, ChevronDown, ChevronRight } from 'lucide-react';
import type { SaldoBancario, CompromisoTesoreria, SociedadRow } from '../../lib/proyectosApi';
import { getSaldosBancarios, getCompromisosTesoreria, getSociedades } from '../../lib/proyectosApi';

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(n: number, priv: boolean) {
  if (priv) return '•••• €';
  const abs = Math.abs(n);
  const s = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(abs);
  return n < 0 ? `−${s}` : s;
}

function fmtDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
}

function fmtMonth(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
}

function weekLabel(d: string) {
  const date = new Date(d + 'T00:00:00');
  const startOfWeek = new Date(date);
  startOfWeek.setDate(date.getDate() - date.getDay() + 1);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
  return `${startOfWeek.toLocaleDateString('es-ES', opts)} – ${endOfWeek.toLocaleDateString('es-ES', opts)}`;
}

function getWeekKey(d: string) {
  const date = new Date(d + 'T00:00:00');
  const day  = date.getDay() || 7;
  date.setDate(date.getDate() - day + 1);
  return date.toISOString().slice(0, 10);
}

function getMonthKey(d: string) { return d.slice(0, 7); }

const ORIGEN_META: Record<CompromisoTesoreria['origen'], { label: string; color: string }> = {
  presupuesto: { label: 'Presupuesto', color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
  vencimiento: { label: 'Vencimiento', color: 'text-violet-400 bg-violet-500/10 border-violet-500/20' },
  factura:     { label: 'Factura',     color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
};

// ── Timeline grouping ─────────────────────────────────────────────────────────

type GroupedItem = {
  key: string;
  label: string;
  isWeek: boolean;
  items: CompromisoTesoreria[];
  total: number;
  runningBalance: number;
};

function buildTimeline(
  compromisos: CompromisoTesoreria[],
  saldoActual: number,
): GroupedItem[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const in30d = new Date(today);
  in30d.setDate(today.getDate() + 30);

  // Group by week (<30d) or month (>30d)
  const map = new Map<string, { label: string; isWeek: boolean; items: CompromisoTesoreria[] }>();
  for (const c of compromisos) {
    const date = new Date(c.fecha + 'T00:00:00');
    const isWeek = date <= in30d;
    const key = isWeek ? getWeekKey(c.fecha) : getMonthKey(c.fecha);
    if (!map.has(key)) {
      map.set(key, {
        label:  isWeek ? weekLabel(c.fecha) : fmtMonth(c.fecha),
        isWeek,
        items:  [],
      });
    }
    map.get(key)!.items.push(c);
  }

  // Sort keys chronologically and compute running balance
  const sorted = Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  let running = saldoActual;
  return sorted.map(([key, { label, isWeek, items }]) => {
    // Only confirmed (non-contingente) items affect running balance
    const total = items.filter(i => !i.contingente).reduce((s, i) => s + Number(i.importe), 0);
    running += total;
    return { key, label, isWeek, items, total, runningBalance: running };
  });
}

// ── KPI Card ──────────────────────────────────────────────────────────────────

function KpiCard({ label, value, sub, color, icon: Icon }: {
  label: string; value: string; sub?: string | undefined;
  color: string; icon: typeof BarChart3;
}) {
  return (
    <div className="bg-zinc-900/60 border border-white/[0.06] rounded-xl p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon size={13} className={color} />
        <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{label}</span>
      </div>
      <p className={`text-xl font-black ${color}`}>{value}</p>
      {sub && <p className="text-xs text-zinc-600 mt-0.5">{sub}</p>}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

type Props = { isPrivateMode: boolean };

export function Tesoreria({ isPrivateMode }: Props) {
  const [saldos, setSaldos]         = useState<SaldoBancario[]>([]);
  const [compromisos, setCompromisos] = useState<CompromisoTesoreria[]>([]);
  const [sociedades, setSociedades] = useState<SociedadRow[]>([]);
  const [loading, setLoading]       = useState(true);
  const [selectedSociedad, setSelectedSociedad] = useState<string>('all');
  const [collapsed, setCollapsed]   = useState<Set<string>>(new Set());
  const [showContingente, setShowContingente] = useState(false);

  useEffect(() => {
    Promise.all([
      getSaldosBancarios(),
      getCompromisosTesoreria(),
      getSociedades(),
    ])
      .then(([s, c, soc]) => {
        setSaldos(s);
        setCompromisos(c);
        setSociedades(soc);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // When society filter changes, refetch compromisos
  useEffect(() => {
    if (loading) return;
    getCompromisosTesoreria(selectedSociedad === 'all' ? undefined : selectedSociedad)
      .then(setCompromisos)
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSociedad]);

  const sociedadName = (id: string) => sociedades.find(s => s.id_ref === id)?.nombre ?? id;

  const saldoActual = useMemo(() => {
    if (selectedSociedad === 'all') {
      return saldos.reduce((s, b) => s + Number(b.saldo_actual), 0);
    }
    return Number(saldos.find(b => b.sociedad_id_ref === selectedSociedad)?.saldo_actual ?? 0);
  }, [saldos, selectedSociedad]);

  const lastUpdate = useMemo(() => {
    const dates = saldos
      .filter(b => b.ultimo_movimiento)
      .map(b => b.ultimo_movimiento as string);
    if (!dates.length) return null;
    return dates.sort().at(-1)!;
  }, [saldos]);

  const filteredCompromisos = useMemo(() =>
    showContingente ? compromisos : compromisos.filter(c => !c.contingente),
    [compromisos, showContingente]
  );

  const timeline = useMemo(() =>
    buildTimeline(filteredCompromisos, saldoActual),
    [filteredCompromisos, saldoActual]
  );

  // KPI calculations (confirmed only for balance)
  const compromisos30d = useMemo(() =>
    compromisos.filter(c => !c.contingente).reduce((s, c) => {
      const date = new Date(c.fecha + 'T00:00:00');
      const in30 = new Date(); in30.setDate(in30.getDate() + 30);
      return date <= in30 ? s + Number(c.importe) : s;
    }, 0),
    [compromisos]
  );

  const compromisos90d = useMemo(() =>
    compromisos.filter(c => !c.contingente).reduce((s, c) => {
      const date = new Date(c.fecha + 'T00:00:00');
      const in90 = new Date(); in90.setDate(in90.getDate() + 90);
      return date <= in90 ? s + Number(c.importe) : s;
    }, 0),
    [compromisos]
  );

  const posicionNeta30d = saldoActual + compromisos30d;
  const posicionNeta90d = saldoActual + compromisos90d;

  // Alert: first week where running balance goes negative
  const alertWeek = useMemo(() =>
    timeline.find(g => g.runningBalance < 0),
    [timeline]
  );

  function toggleCollapse(key: string) {
    setCollapsed(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40 text-zinc-600 text-sm">
        Cargando tesorería...
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-black text-white tracking-tight">Tesorería forward</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Posición neta proyectada · {lastUpdate ? `Último movimiento: ${fmtDate(lastUpdate)}` : 'Sin movimientos importados'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Society selector */}
          <select
            value={selectedSociedad}
            onChange={e => setSelectedSociedad(e.target.value)}
            className="bg-zinc-900 border border-white/10 rounded-lg text-xs text-zinc-300 px-3 py-1.5 outline-none"
          >
            <option value="all">Consolidado</option>
            {saldos.map(b => (
              <option key={b.sociedad_id_ref} value={b.sociedad_id_ref}>
                {sociedadName(b.sociedad_id_ref)}
              </option>
            ))}
          </select>
          {/* Contingente toggle */}
          <button
            onClick={() => setShowContingente(v => !v)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-all ${
              showContingente
                ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                : 'border-zinc-700/30 text-zinc-600 hover:text-zinc-400'
            }`}
          >
            <Info size={10} />
            Contingentes
          </button>
        </div>
      </div>

      {/* Alert */}
      {alertWeek && (
        <div className="bg-red-500/8 border border-red-500/20 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle size={16} className="text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-red-300">
              Posición negativa prevista en la semana del {alertWeek.label}
            </p>
            <p className="text-xs text-red-500/80 mt-0.5">
              Saldo proyectado: {fmt(alertWeek.runningBalance, isPrivateMode)} — revisar financiación o aplazar compromisos
            </p>
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Saldo actual"
          value={fmt(saldoActual, isPrivateMode)}
          sub={saldos.length > 1 ? `${saldos.length} cuentas` : undefined}
          color="text-white"
          icon={Landmark}
        />
        <KpiCard
          label="Compromisos 30d"
          value={fmt(compromisos30d, isPrivateMode)}
          sub="Confirmados"
          color={compromisos30d < 0 ? 'text-red-400' : 'text-emerald-400'}
          icon={TrendingDown}
        />
        <KpiCard
          label="Posición neta 30d"
          value={fmt(posicionNeta30d, isPrivateMode)}
          sub={posicionNeta30d < 0 ? 'DÉFICIT' : 'Positiva'}
          color={posicionNeta30d < 0 ? 'text-red-400' : 'text-emerald-400'}
          icon={BarChart3}
        />
        <KpiCard
          label="Posición neta 90d"
          value={fmt(posicionNeta90d, isPrivateMode)}
          sub={posicionNeta90d < 0 ? 'DÉFICIT' : 'Positiva'}
          color={posicionNeta90d < 0 ? 'text-red-400' : 'text-emerald-400'}
          icon={TrendingUp}
        />
      </div>

      {/* Saldos por sociedad (if consolidated) */}
      {selectedSociedad === 'all' && saldos.length > 0 && (
        <div className="bg-zinc-900/40 border border-white/[0.06] rounded-xl p-4">
          <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3">Saldo por sociedad</p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {saldos.map(b => (
              <div key={b.sociedad_id_ref} className="bg-zinc-800/40 rounded-lg p-3">
                <p className="text-[10px] text-zinc-500 font-semibold truncate">{sociedadName(b.sociedad_id_ref)}</p>
                <p className={`text-sm font-black mt-1 ${Number(b.saldo_actual) < 0 ? 'text-red-400' : 'text-white'}`}>
                  {fmt(Number(b.saldo_actual), isPrivateMode)}
                </p>
                {b.ultimo_movimiento && (
                  <p className="text-[9px] text-zinc-600 mt-0.5">{fmtDate(b.ultimo_movimiento)}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Timeline */}
      <div>
        <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3">Línea temporal de compromisos</p>

        {timeline.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-zinc-600 bg-zinc-900/30 border border-white/[0.04] rounded-xl">
            <BarChart3 size={28} className="mb-2" />
            <p className="text-sm font-semibold">Sin compromisos futuros registrados</p>
            <p className="text-xs mt-1">Crea presupuestos, vencimientos o aprueba facturas</p>
          </div>
        ) : (
          <div className="space-y-2">
            {timeline.map(group => {
              const isOpen = !collapsed.has(group.key);
              return (
                <div key={group.key} className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
                  {/* Group header */}
                  <button
                    onClick={() => toggleCollapse(group.key)}
                    className="w-full flex items-center gap-3 px-5 py-3 hover:bg-white/[0.02] transition-colors"
                  >
                    {isOpen
                      ? <ChevronDown size={12} className="text-zinc-600 shrink-0" />
                      : <ChevronRight size={12} className="text-zinc-600 shrink-0" />
                    }
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                        group.isWeek ? 'text-blue-400 border-blue-500/20 bg-blue-500/8' : 'text-zinc-500 border-zinc-700/30 bg-zinc-800/20'
                      }`}>
                        {group.isWeek ? 'Semana' : 'Mes'}
                      </span>
                      <span className="text-xs font-bold text-zinc-300">{group.label}</span>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <span className={`text-sm font-black ${group.total < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                        {fmt(group.total, isPrivateMode)}
                      </span>
                      <div className="text-right">
                        <span className="text-[9px] text-zinc-600 block">Saldo</span>
                        <span className={`text-xs font-black ${group.runningBalance < 0 ? 'text-red-400' : 'text-zinc-300'}`}>
                          {fmt(group.runningBalance, isPrivateMode)}
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Items */}
                  {isOpen && (
                    <div className="divide-y divide-white/[0.03]">
                      {group.items.map((item, idx) => {
                        const ometa = ORIGEN_META[item.origen];
                        return (
                          <div key={`${item.origen_id}-${idx}`} className="flex items-center gap-3 px-5 py-2.5">
                            {/* Date */}
                            <span className="text-[10px] text-zinc-500 font-medium w-24 shrink-0">
                              {fmtDate(item.fecha)}
                            </span>

                            {/* Concepto */}
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-zinc-200 font-medium truncate">{item.concepto}</p>
                              {item.proyecto_nombre && (
                                <p className="text-[9px] text-zinc-600 truncate">{item.proyecto_nombre}</p>
                              )}
                            </div>

                            {/* Chips */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              {selectedSociedad === 'all' && (
                                <span className="text-[9px] text-zinc-600 font-medium">
                                  {sociedadName(item.sociedad_id_ref)}
                                </span>
                              )}
                              <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border ${ometa.color}`}>
                                {ometa.label}
                              </span>
                              {item.contingente && (
                                <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400">
                                  Contingente
                                </span>
                              )}
                            </div>

                            {/* Amount */}
                            <span className={`text-sm font-black w-24 text-right shrink-0 ${Number(item.importe) < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                              {fmt(Number(item.importe), isPrivateMode)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
