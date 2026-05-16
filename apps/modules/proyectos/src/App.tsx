/// <reference types="vite/client" />
import { useState, useEffect, useMemo } from 'react';
import { formatCurrency, parseCurrency } from '@alsari/utils';
import type { DashboardData, Project, FinancialProject } from '@alsari/types';
import {
  RefreshCw, AlertTriangle, Building2, Search, TrendingUp,
  TrendingDown, Layers, ChevronRight, ArrowLeft,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from 'recharts';

const API_URL = import.meta.env['VITE_API_URL'] as string | undefined ?? 'http://127.0.0.1:8787';

type EnrichedProject = Project & {
  clean_id: string;
  clean_nombre: string;
  clean_tenedora: string;
  financial?: FinancialProject | undefined;
  capitalExpuesto: number;
  valoracion: number;
  margenPct: number;
};

function parseMargenPct(raw: unknown): number {
  let s = String(raw ?? '0').replace(/[%€\s]/g, '').replace(',', '.');
  let n = parseFloat(s);
  if (n > 10000) n /= 100;
  return isNaN(n) ? 0 : n;
}

function ProjectDetail({ project, onBack }: { project: EnrichedProject; onBack: () => void }) {
  const { financial } = project;
  const inversion = parseCurrency(financial?.['Inversión inicial']);
  const capex = parseCurrency(financial?.['ReCapex Acumulado']);
  const beneficio = parseCurrency(financial?.['Beneficio Acumulado']);
  const margen = parseCurrency(financial?.['Margen latente de salida'] ?? financial?.['Margen Latente']);
  const { capitalExpuesto, valoracion, margenPct } = project;
  const multiplicador = capitalExpuesto > 0 ? valoracion / capitalExpuesto : 0;

  const chartData = [
    { name: 'Coste', valor: capitalExpuesto, fill: '#3b82f6' },
    { name: 'Valor', valor: valoracion, fill: '#10b981' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm font-bold"
      >
        <ArrowLeft size={16} /> Volver a Proyectos
      </button>

      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tight">{project.clean_nombre}</h2>
          <p className="text-zinc-500 text-sm mt-1">
            {project.clean_id} · Tenedora: {project.clean_tenedora}
          </p>
        </div>
        <div className={`px-4 py-1.5 rounded-full text-sm font-black ${margenPct >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
          {margenPct >= 0 ? 'Rentable' : 'En Pérdida'}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Capital Expuesto', value: formatCurrency(capitalExpuesto), sub: `Inv: ${formatCurrency(inversion)} · Capex: ${formatCurrency(capex)}`, color: 'text-white' },
          { label: 'Valoración Actual', value: formatCurrency(valoracion), sub: 'Valor de mercado estimado', color: 'text-emerald-400' },
          { label: 'Margen Latente', value: formatCurrency(margen), sub: `ROI: ${margenPct > 0 ? '+' : ''}${margenPct.toFixed(2)}%`, color: margenPct >= 0 ? 'text-emerald-400' : 'text-rose-400' },
        ].map(({ label, value, sub, color }) => (
          <div key={label} className="p-6 rounded-2xl bg-white/5 border border-white/10">
            <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest mb-2">{label}</p>
            <p className={`text-2xl font-black ${color}`}>{value}</p>
            <p className="text-xs text-zinc-500 mt-1">{sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-72">
        <div className="glass-panel rounded-2xl p-6 flex flex-col">
          <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest mb-4">Análisis de Valor</p>
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="name" stroke="#71717a" fontSize={11} />
                <YAxis stroke="#71717a" fontSize={10} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#3f3f46', borderRadius: '12px' }}
                  formatter={(v: number) => [formatCurrency(v), 'Valor']}
                />
                <Bar dataKey="valor" radius={[6, 6, 0, 0]}>
                  {chartData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 flex flex-col items-center justify-center gap-4">
          <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest">Multiplicador</p>
          <p className="text-6xl font-black text-white">x{multiplicador.toFixed(2)}</p>
          <div className={`text-3xl font-black ${margenPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
            {margenPct > 0 ? '+' : ''}{margenPct.toFixed(2)}%
          </div>
          <div className="w-full max-w-xs h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${margenPct >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`}
              style={{ width: `${Math.min(Math.abs(margenPct), 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Inversión Inicial', value: formatCurrency(inversion), color: 'text-white' },
          { label: 'ReCapex Acumulado', value: formatCurrency(capex), color: 'text-blue-400' },
          { label: 'Beneficio Acumulado', value: formatCurrency(beneficio), color: beneficio >= 0 ? 'text-emerald-400' : 'text-rose-400' },
          { label: 'ROI Potencial', value: `${margenPct > 0 ? '+' : ''}${margenPct.toFixed(2)}%`, color: margenPct >= 0 ? 'text-emerald-400' : 'text-rose-400' },
        ].map(({ label, value, color }) => (
          <div key={label} className="p-4 rounded-xl bg-white/[0.03] border border-white/5">
            <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mb-1">{label}</p>
            <p className={`text-base font-black font-mono ${color}`}>{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProyectosDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json() as { success: boolean; data: DashboardData };
      if (json.success && json.data) setData(json.data);
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void fetchData(); }, []);

  const projects = useMemo<EnrichedProject[]>(() => {
    if (!data?.proyectos) return [];
    return data.proyectos.map(p => {
      const rawRow = p as Record<string, unknown>;
      const keys = Object.keys(rawRow);
      const keyId = keys.find(k => k.toLowerCase().includes('id') && k.toLowerCase().includes('ref')) ?? 'ID-Ref';
      const keyNombre = keys.find(k => k.toLowerCase().includes('nombre') && k.toLowerCase().includes('proyecto'))
        ?? keys.find(k => k.toLowerCase() === 'nombre') ?? 'Nombre';
      const keyTenedora = keys.find(k => k.toLowerCase().includes('tenedora') || k.toLowerCase().includes('holding')) ?? '';
      const clean_id = String(rawRow[keyId] ?? '').trim();
      const clean_nombre = String(rawRow[keyNombre] ?? '').trim();
      const clean_tenedora = String(rawRow[keyTenedora] ?? '').trim();

      const financial = data.finanzas_proyectos?.find(f =>
        f?.['ID-Ref']?.toString().trim() === clean_id
      );
      const capitalExpuesto = parseCurrency(financial?.['Capital Expuesto'] ?? financial?.['Capital expuesto']);
      const valoracion = parseCurrency(financial?.['Valoración']);
      const margenPct = parseMargenPct(financial?.['Margen latente de salida %'] ?? financial?.['Margen Latente %']);

      return { ...p, clean_id, clean_nombre, clean_tenedora, financial, capitalExpuesto, valoracion, margenPct };
    });
  }, [data]);

  const filtered = useMemo(() =>
    projects.filter(p =>
      p.clean_nombre.toLowerCase().includes(search.toLowerCase()) ||
      p.clean_id.toLowerCase().includes(search.toLowerCase()) ||
      p.clean_tenedora.toLowerCase().includes(search.toLowerCase())
    ), [projects, search]);

  const selected = useMemo(() => projects.find(p => p.clean_id === selectedId) ?? null, [projects, selectedId]);

  const totalCapital = projects.reduce((s, p) => s + p.capitalExpuesto, 0);
  const totalValor = projects.reduce((s, p) => s + p.valoracion, 0);
  const profitable = projects.filter(p => p.margenPct > 0).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Cargando..." className="h-20 w-auto animate-pulse object-contain" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-8">
        <div className="text-center space-y-4">
          <AlertTriangle size={48} className="text-rose-500 mx-auto" />
          <p className="text-white font-black text-xl">Error de conexión</p>
          <p className="text-zinc-500 text-sm">No se pudo conectar con el servidor.</p>
          <button
            onClick={() => { void fetchData(); }}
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
          <span className="text-blue-400">Proyectos</span>
          {selected && (
            <>
              <ChevronRight size={10} />
              <span className="text-zinc-300">{selected.clean_nombre}</span>
            </>
          )}
        </div>
        <h1 className="text-3xl font-black tracking-tighter text-white flex items-center gap-3">
          <Layers size={24} className="text-blue-500" />
          Cartera de Proyectos
        </h1>
      </header>

      <main className="px-8 py-8">
        {selected ? (
          <ProjectDetail project={selected} onBack={() => setSelectedId(null)} />
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { label: 'Total Proyectos', value: String(projects.length), icon: Building2, color: 'text-blue-400' },
                { label: 'Capital Total Expuesto', value: formatCurrency(totalCapital), icon: TrendingDown, color: 'text-amber-400' },
                { label: 'Valoración Total', value: formatCurrency(totalValor), icon: TrendingUp, color: 'text-emerald-400' },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="glass-panel rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{label}</p>
                    <Icon size={18} className={color} />
                  </div>
                  <p className={`text-2xl font-black ${color}`}>{value}</p>
                  {label === 'Total Proyectos' && (
                    <p className="text-xs text-zinc-600 mt-1">{profitable} rentables · {projects.length - profitable} en seguimiento</p>
                  )}
                </div>
              ))}
            </div>

            <div className="relative">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Buscar proyecto por nombre, ID o sociedad..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 bg-zinc-900/60 border border-white/10 rounded-2xl text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/40 transition-all font-medium"
              />
            </div>

            <div className="glass-panel rounded-2xl overflow-hidden border border-white/5">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white/[0.02] border-b border-white/5">
                      {['Proyecto', 'Sociedad Tenedora', 'Capital Expuesto', 'Valoración', 'Margen %', ''].map(h => (
                        <th key={h} className="px-6 py-4 text-[10px] font-black text-zinc-500 uppercase tracking-widest whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.02]">
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-16 text-center text-zinc-600 font-bold">
                          No se encontraron proyectos
                        </td>
                      </tr>
                    ) : filtered.map(p => (
                      <tr
                        key={p.clean_id}
                        onClick={() => setSelectedId(p.clean_id)}
                        className="group hover:bg-white/[0.02] cursor-pointer transition-colors"
                      >
                        <td className="px-6 py-5">
                          <div className="font-black text-sm text-white group-hover:text-blue-400 transition-colors">
                            {p.clean_nombre || 'Sin nombre'}
                          </div>
                          <div className="text-[10px] font-mono text-zinc-600 mt-0.5 uppercase">{p.clean_id}</div>
                        </td>
                        <td className="px-6 py-5 text-sm text-zinc-400 font-medium">{p.clean_tenedora || '—'}</td>
                        <td className="px-6 py-5 font-mono text-sm text-zinc-300">{formatCurrency(p.capitalExpuesto)}</td>
                        <td className="px-6 py-5 font-mono text-sm text-white font-bold">{formatCurrency(p.valoracion)}</td>
                        <td className="px-6 py-5">
                          <span className={`font-mono text-sm font-black flex items-center gap-1 ${p.margenPct > 0 ? 'text-emerald-400' : p.margenPct < 0 ? 'text-rose-400' : 'text-zinc-500'}`}>
                            {p.margenPct > 0 ? <TrendingUp size={12} /> : p.margenPct < 0 ? <TrendingDown size={12} /> : null}
                            {p.margenPct > 0 ? '+' : ''}{p.margenPct.toFixed(2)}%
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <ChevronRight size={16} className="text-zinc-700 group-hover:text-zinc-400 transition-colors" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
