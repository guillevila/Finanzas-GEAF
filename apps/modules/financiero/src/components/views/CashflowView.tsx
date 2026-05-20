import { useState, useEffect, useMemo } from 'react';
import { formatCurrency } from '@alsari/utils';
import type { DashboardData, SocietyOption } from '@alsari/types';
import { TrendingUp, TrendingDown, Minus, RefreshCw, AlertTriangle, Plus, X, ChevronDown } from 'lucide-react';
import { getFlujos, insertFlujo, deleteFlujo } from '../../lib/cashflowImport';
import type { FlujoCaja, TipoFlujo } from '../../lib/cashflowImport';

const TIPO_CONFIG: Record<TipoFlujo, { label: string; color: string; esEntrada: boolean }> = {
  inversion:         { label: 'Inversión',          color: 'text-rose-400',    esEntrada: false },
  recapex:           { label: 'ReCapex',             color: 'text-orange-400',  esEntrada: false },
  venta:             { label: 'Venta',               color: 'text-emerald-400', esEntrada: true  },
  dividendo:         { label: 'Dividendo',           color: 'text-blue-400',    esEntrada: true  },
  ingreso_operativo: { label: 'Ingreso Operativo',   color: 'text-green-400',   esEntrada: true  },
  gasto_operativo:   { label: 'Gasto Operativo',     color: 'text-red-400',     esEntrada: false },
  otro:              { label: 'Otro',                color: 'text-zinc-400',    esEntrada: true  },
};

type Props = {
  data: DashboardData;
  selectedSociety: SocietyOption;
  isPrivateMode: boolean;
};

type FormState = {
  proyecto_id: string;
  fecha: string;
  importe: string;
  tipo_flujo: TipoFlujo;
  concepto: string;
};

const EMPTY_FORM: FormState = {
  proyecto_id: '',
  fecha: new Date().toISOString().slice(0, 10),
  importe: '',
  tipo_flujo: 'inversion',
  concepto: '',
};

export function CashflowView({ data, selectedSociety, isPrivateMode }: Props) {
  const [flujos, setFlujos] = useState<FlujoCaja[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true); setError(null);
    try { setFlujos(await getFlujos()); }
    catch (e) { setError(e instanceof Error ? e.message : 'Error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  // Projects accessible to current society filter
  const societyProjects = useMemo(() => {
    if (!data.proyectos) return [];
    const id = selectedSociety.idRef;
    if (!id) return data.proyectos; // consolidated: all projects
    return data.proyectos.filter(p => p.clean_tenedora === id || p['Sociedad-Ref'] === id);
  }, [data.proyectos, selectedSociety]);

  const projectMap = useMemo(() => {
    const m = new Map<string, string>();
    data.proyectos?.forEach(p => {
      const pid = p.clean_id ?? p['ID-Ref'];
      const pname = p.clean_nombre ?? p.Nombre ?? p['Nombre del proyecto'] ?? pid;
      if (pid) m.set(pid, pname);
    });
    return m;
  }, [data.proyectos]);

  const societyProjectIds = useMemo(() =>
    new Set(societyProjects.map(p => p.clean_id ?? p['ID-Ref']).filter(Boolean)),
  [societyProjects]);

  const visibleFlujos = useMemo(() => {
    if (!selectedSociety.idRef) return flujos;
    return flujos.filter(f => societyProjectIds.has(f.proyecto_id));
  }, [flujos, selectedSociety.idRef, societyProjectIds]);

  const kpis = useMemo(() => {
    const entradas = visibleFlujos.filter(f => TIPO_CONFIG[f.tipo_flujo].esEntrada).reduce((s, f) => s + f.importe, 0);
    const salidas  = visibleFlujos.filter(f => !TIPO_CONFIG[f.tipo_flujo].esEntrada).reduce((s, f) => s + Math.abs(f.importe), 0);
    return { entradas, salidas, neto: entradas - salidas };
  }, [visibleFlujos]);

  // Group by YYYY-MM
  const byMonth = useMemo(() => {
    const map = new Map<string, FlujoCaja[]>();
    [...visibleFlujos].sort((a, b) => b.fecha.localeCompare(a.fecha)).forEach(f => {
      const key = f.fecha.slice(0, 7);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(f);
    });
    return Array.from(map.entries());
  }, [visibleFlujos]);

  const v = (n: number) => isPrivateMode ? '••••' : formatCurrency(n);

  const handleSave = async () => {
    if (!form.proyecto_id || !form.fecha || !form.importe) return;
    setSaving(true);
    try {
      const importe = parseFloat(form.importe.replace(',', '.'));
      const sign = TIPO_CONFIG[form.tipo_flujo].esEntrada ? 1 : -1;
      await insertFlujo({
        proyecto_id: form.proyecto_id,
        fecha: form.fecha,
        importe: importe * sign,
        tipo_flujo: form.tipo_flujo,
        concepto: form.concepto || null,
      });
      setForm(EMPTY_FORM);
      setShowForm(false);
      void load();
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    await deleteFlujo(id);
    void load();
  };

  const formatMonth = (yyyymm: string) => {
    const [y, m] = yyyymm.split('-');
    const months = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
    return `${months[parseInt(m ?? '1') - 1] ?? m} ${y}`;
  };

  // KPI from finanzas_sociedades for current society
  const finSoc = useMemo(() => {
    if (!data.finanzas_sociedades) return null;
    if (!selectedSociety.idRef) {
      const caja = data.finanzas_sociedades.reduce((s, f) => s + (Number(f['Caja Disponible']) || 0), 0);
      const deuda = data.finanzas_sociedades.reduce((s, f) => s + (Number(f['Deuda Bancaria']) || 0), 0);
      return { caja, deuda };
    }
    const f = data.finanzas_sociedades.find(f => f['ID-Ref'] === selectedSociety.idRef);
    if (!f) return null;
    return {
      caja: Number(f['Caja Disponible']) || 0,
      deuda: Number(f['Deuda Bancaria']) || 0,
    };
  }, [data.finanzas_sociedades, selectedSociety]);

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-white uppercase tracking-tight flex items-center gap-3">
            <TrendingUp className="text-violet-400" size={22} />
            Cashflow · {selectedSociety.nombre}
          </h2>
          <p className="text-xs text-zinc-500 mt-1">Flujos de proyectos e inversiones</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { void load(); }} className="p-2 rounded-xl bg-zinc-900 border border-white/10 text-zinc-500 hover:text-zinc-300 transition-all">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600/20 border border-violet-500/30 text-violet-300 text-xs font-bold hover:bg-violet-600/30 transition-all">
            <Plus size={13} /> Añadir flujo
          </button>
        </div>
      </div>

      {/* Posición actual (from kpis) */}
      {finSoc && (
        <div>
          <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3">Posición Actual</p>
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Caja Disponible</p>
              <p className="text-2xl font-black text-white mt-1">{v(finSoc.caja)}</p>
            </div>
            <div className="rounded-2xl border border-rose-500/15 bg-rose-500/[0.03] p-5">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Deuda Bancaria</p>
              <p className="text-2xl font-black text-rose-400 mt-1">{v(finSoc.deuda)}</p>
            </div>
            <div className={`rounded-2xl border p-5 ${finSoc.caja - finSoc.deuda >= 0 ? 'border-emerald-500/15 bg-emerald-500/[0.03]' : 'border-rose-500/15 bg-rose-500/[0.03]'}`}>
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Balance Neto</p>
              <p className={`text-2xl font-black mt-1 ${finSoc.caja - finSoc.deuda >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{v(finSoc.caja - finSoc.deuda)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Add form */}
      {showForm && (
        <div className="rounded-2xl border border-violet-500/20 bg-violet-500/[0.03] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-black text-violet-300 uppercase tracking-widest">Nuevo Flujo</p>
            <button onClick={() => setShowForm(false)} className="text-zinc-600 hover:text-zinc-400"><X size={16} /></button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Proyecto</label>
              <select value={form.proyecto_id} onChange={e => setForm(f => ({ ...f, proyecto_id: e.target.value }))}
                className="w-full mt-1.5 bg-zinc-900 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500/50">
                <option value="">Seleccionar proyecto...</option>
                {societyProjects.map(p => {
                  const pid = p.clean_id ?? p['ID-Ref'];
                  const pname = p.clean_nombre ?? p.Nombre ?? pid;
                  return <option key={pid} value={pid}>{pname}</option>;
                })}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Tipo</label>
              <div className="relative mt-1.5">
                <select value={form.tipo_flujo} onChange={e => setForm(f => ({ ...f, tipo_flujo: e.target.value as TipoFlujo }))}
                  className="w-full appearance-none bg-zinc-900 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500/50 pr-8">
                  {Object.entries(TIPO_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Fecha</label>
              <input type="date" value={form.fecha} onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))}
                className="w-full mt-1.5 bg-zinc-900 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500/50" />
            </div>
            <div>
              <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Importe (€)</label>
              <input type="number" placeholder="0" value={form.importe} onChange={e => setForm(f => ({ ...f, importe: e.target.value }))}
                className="w-full mt-1.5 bg-zinc-900 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500/50" />
            </div>
            <div>
              <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Concepto (opcional)</label>
              <input type="text" placeholder="Descripción del flujo" value={form.concepto} onChange={e => setForm(f => ({ ...f, concepto: e.target.value }))}
                className="w-full mt-1.5 bg-zinc-900 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500/50" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border border-white/10 text-zinc-400 text-sm font-bold hover:border-white/20 transition-all">Cancelar</button>
            <button onClick={() => { void handleSave(); }} disabled={saving || !form.proyecto_id || !form.importe}
              className="px-6 py-2 rounded-xl bg-violet-600 text-white text-sm font-bold hover:bg-violet-500 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-2xl border border-rose-500/20 bg-rose-500/[0.03] text-rose-400 text-sm">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* Flujos KPIs */}
      {visibleFlujos.length > 0 && (
        <div>
          <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3">Flujos de Proyectos</p>
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.03] p-5">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp size={14} className="text-emerald-400" />
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Entradas</p>
              </div>
              <p className="text-2xl font-black text-emerald-400">{v(kpis.entradas)}</p>
            </div>
            <div className="rounded-2xl border border-rose-500/15 bg-rose-500/[0.03] p-5">
              <div className="flex items-center gap-2 mb-2">
                <TrendingDown size={14} className="text-rose-400" />
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Salidas</p>
              </div>
              <p className="text-2xl font-black text-rose-400">{v(kpis.salidas)}</p>
            </div>
            <div className={`rounded-2xl border p-5 ${kpis.neto >= 0 ? 'border-blue-500/15 bg-blue-500/[0.03]' : 'border-rose-500/15 bg-rose-500/[0.03]'}`}>
              <div className="flex items-center gap-2 mb-2">
                <Minus size={14} className={kpis.neto >= 0 ? 'text-blue-400' : 'text-rose-400'} />
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Flujo Neto</p>
              </div>
              <p className={`text-2xl font-black ${kpis.neto >= 0 ? 'text-blue-400' : 'text-rose-400'}`}>{v(kpis.neto)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Monthly timeline */}
      {!loading && visibleFlujos.length === 0 ? (
        <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-12 text-center space-y-3">
          <TrendingUp size={36} className="text-zinc-700 mx-auto" />
          <p className="text-sm font-black uppercase tracking-widest text-zinc-600">Sin flujos registrados</p>
          <p className="text-xs text-zinc-600">Añade flujos de inversión, ventas e ingresos desde el botón "Añadir flujo"</p>
        </div>
      ) : (
        <div className="space-y-6">
          {byMonth.map(([month, items]) => {
            const monthNeto = items.reduce((s, f) => s + f.importe, 0);
            return (
              <div key={month} className="rounded-2xl border border-white/5 bg-white/[0.02] overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                  <p className="text-sm font-black text-white uppercase tracking-widest">{formatMonth(month)}</p>
                  <span className={`text-sm font-black ${monthNeto >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {monthNeto >= 0 ? '+' : ''}{v(monthNeto)}
                  </span>
                </div>
                <div className="divide-y divide-white/[0.03]">
                  {items.map(f => {
                    const cfg = TIPO_CONFIG[f.tipo_flujo];
                    const pname = projectMap.get(f.proyecto_id) ?? f.proyecto_id;
                    return (
                      <div key={f.id} className="flex items-center justify-between px-6 py-3.5 group hover:bg-white/[0.01]">
                        <div className="flex items-center gap-3">
                          <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-full bg-white/[0.05] ${cfg.color}`}>{cfg.label}</span>
                          <div>
                            <p className="text-sm font-bold text-zinc-300">{f.concepto ?? pname}</p>
                            {f.concepto && <p className="text-[10px] text-zinc-600">{pname}</p>}
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <p className={`text-sm font-black ${cfg.esEntrada ? 'text-emerald-400' : 'text-rose-400'} ${isPrivateMode ? 'blur-sm' : ''}`}>
                            {cfg.esEntrada ? '+' : ''}{v(f.importe)}
                          </p>
                          <button onClick={() => { void handleDelete(f.id); }}
                            className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-rose-400 transition-all">
                            <X size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
