import { useState, useEffect, useMemo } from 'react';
import { formatCurrency } from '@alsari/utils';
import type { ActivoPatrimonio, PersonaPatrimonio } from '@alsari/types';
import { getPersonas, getActivosByPersona } from '../../lib/patrimonioImport';
import { Building2, TrendingUp, BarChart2, Anchor, RefreshCw, AlertTriangle, Wallet, ExternalLink } from 'lucide-react';

const CATEGORIA_CONFIG = {
  inmobiliario: { label: 'Inmobiliario',    icon: <Building2 size={14} />, color: 'text-blue-400 bg-blue-500/15 border-blue-500/20' },
  fondo:        { label: 'Fondos',          icon: <TrendingUp size={14} />, color: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/20' },
  cotizado:     { label: 'Cotizados',       icon: <BarChart2 size={14} />, color: 'text-violet-400 bg-violet-500/15 border-violet-500/20' },
  bien_valor:   { label: 'Bienes de Valor', icon: <Anchor size={14} />, color: 'text-amber-400 bg-amber-500/15 border-amber-500/20' },
} as const;

function valorNeto(a: ActivoPatrimonio): number {
  return (a.valor_actual * a.porcentaje_propiedad / 100) - (a.deuda_viva ?? 0);
}

type Props = {
  personaNombre: string;           // 'Javier' | 'Iván'
  holdingNombre: string;           // 'Pavier S.L.' | 'Armia S.L.'
  isPrivateMode: boolean;
  onViewHolding: () => void;
};

export function PersonaView({ personaNombre, holdingNombre, isPrivateMode, onViewHolding }: Props) {
  const [, setPersonas]   = useState<PersonaPatrimonio[] | null>(null);
  const [activos, setActivos]     = useState<ActivoPatrimonio[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const ps = await getPersonas();
      setPersonas(ps);
      const persona = ps.find(p => p.nombre.toLowerCase().includes(personaNombre.toLowerCase().split(' ')[0] ?? ''));
      if (persona) {
        const a = await getActivosByPersona(persona.id);
        setActivos(a);
      } else {
        setActivos([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, [personaNombre]); // eslint-disable-line react-hooks/exhaustive-deps

  const kpis = useMemo(() => {
    const neto = activos.reduce((s, a) => s + valorNeto(a), 0);
    const bycat = Object.fromEntries(
      Object.keys(CATEGORIA_CONFIG).map(k => [k, activos.filter(a => a.categoria === k).reduce((s, a) => s + valorNeto(a), 0)])
    ) as Record<keyof typeof CATEGORIA_CONFIG, number>;
    return { neto, bycat };
  }, [activos]);

  const v = (n: number) => isPrivateMode ? '••••' : formatCurrency(n);

  if (loading) return (
    <div className="flex items-center justify-center py-32">
      <RefreshCw size={28} className="animate-spin text-blue-500" />
    </div>
  );

  if (error) return (
    <div className="flex flex-col items-center justify-center py-20 gap-3">
      <AlertTriangle size={36} className="text-rose-500" />
      <p className="text-sm text-zinc-400">{error}</p>
    </div>
  );

  const firstName = personaNombre.split(' ')[0] ?? personaNombre;

  return (
    <div className="space-y-10">
      {/* KPI cards personales */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black text-white uppercase tracking-tight flex items-center gap-3">
            <Wallet className="text-emerald-400" size={22} />
            Patrimonio Personal · {firstName}
          </h2>
          <button onClick={() => { void load(); }} className="p-2 rounded-xl bg-zinc-900 border border-white/10 text-zinc-500 hover:text-zinc-300 transition-all">
            <RefreshCw size={14} />
          </button>
        </div>
        <p className="text-xs text-zinc-500 -mt-2">Activos a nombre propio (no a través de {holdingNombre})</p>

        {activos.length === 0 ? (
          <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-10 text-center space-y-2">
            <Wallet size={32} className="text-zinc-700 mx-auto" />
            <p className="text-sm font-black uppercase tracking-widest text-zinc-600">Sin activos personales registrados</p>
            <p className="text-xs text-zinc-600">Añádelos desde la sección Patrimonio del sidebar</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="col-span-2 lg:col-span-1 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Patrimonio Neto</p>
                <p className="text-2xl font-black text-white mt-1">{v(kpis.neto)}</p>
              </div>
              {(Object.entries(CATEGORIA_CONFIG) as [keyof typeof CATEGORIA_CONFIG, typeof CATEGORIA_CONFIG[keyof typeof CATEGORIA_CONFIG]][]).map(([id, cfg]) => (
                <div key={id} className={`rounded-2xl border p-5 ${cfg.color}`}>
                  <div className="flex items-center gap-2">
                    {cfg.icon}
                    <p className="text-[10px] font-black uppercase tracking-widest">{cfg.label}</p>
                  </div>
                  <p className="text-xl font-black text-white mt-1">{v(kpis.bycat[id])}</p>
                </div>
              ))}
            </div>

            {/* Lista de activos por categoría */}
            <div className="space-y-6 pt-2">
              {(Object.entries(CATEGORIA_CONFIG) as [keyof typeof CATEGORIA_CONFIG, typeof CATEGORIA_CONFIG[keyof typeof CATEGORIA_CONFIG]][]).map(([id, cfg]) => {
                const items = activos.filter(a => a.categoria === id);
                if (!items.length) return null;
                return (
                  <div key={id} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg border ${cfg.color}`}>{cfg.icon}</div>
                      <span className="text-xs font-black text-zinc-400 uppercase tracking-widest">{cfg.label}</span>
                    </div>
                    {items.map(a => (
                      <div key={a.id} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-5 py-4 flex items-center justify-between">
                        <div>
                          <span className="text-sm font-bold text-white">{a.nombre}</span>
                          {a.subcategoria && <span className="ml-2 text-[9px] font-black uppercase tracking-widest text-zinc-600">{a.subcategoria}</span>}
                          {a.deuda_viva > 0 && (
                            <span className="ml-2 text-[9px] font-black text-rose-400">Deuda: {v(a.deuda_viva)}</span>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-black text-emerald-400">{v(valorNeto(a))}</p>
                          <p className="text-[10px] text-zinc-600">neto</p>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Enlace al holding */}
      <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/15 border border-blue-500/20 text-blue-400">
            <Building2 size={18} />
          </div>
          <div>
            <p className="text-sm font-black text-white">{holdingNombre}</p>
            <p className="text-xs text-zinc-500">Holding personal de {firstName} — ver sus sociedades y proyectos</p>
          </div>
        </div>
        <button onClick={onViewHolding}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-300 text-xs font-bold hover:bg-blue-600/30 transition-all">
          <ExternalLink size={13} /> Ver holding
        </button>
      </div>
    </div>
  );
}

// ── Sección compacta para insertar en Overview de sociedad ────────────────────

type ActivosSociedadSectionProps = {
  sociedadIdRef: string;
  isPrivateMode: boolean;
  onNavigateToPatrimonio: () => void;
};

export function ActivosSociedadSection({ sociedadIdRef, isPrivateMode, onNavigateToPatrimonio }: ActivosSociedadSectionProps) {
  const [activos, setActivos]   = useState<ActivoPatrimonio[]>([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    setLoading(true);
    // reuse getActivosBySociedad via dynamic import to avoid circular dep
    import('../../lib/patrimonioImport').then(({ getActivosBySociedad }) =>
      getActivosBySociedad(sociedadIdRef)
        .then(setActivos)
        .catch(() => setActivos([]))
        .finally(() => setLoading(false))
    ).catch(() => setLoading(false));
  }, [sociedadIdRef]);

  const v = (n: number) => isPrivateMode ? '••••' : formatCurrency(n);

  const totalActivos = activos.reduce((s, a) => s + (a.valor_actual * a.porcentaje_propiedad / 100), 0);
  const totalDeuda   = activos.reduce((s, a) => s + (a.deuda_viva ?? 0), 0);
  const totalNeto    = totalActivos - totalDeuda;

  if (loading || activos.length === 0) return null;

  return (
    <div className="space-y-4 pt-4 border-t border-white/5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-black text-white uppercase tracking-wide flex items-center gap-2">
          <Wallet size={16} className="text-emerald-400" />
          Activos Patrimoniales
        </h3>
        <button onClick={onNavigateToPatrimonio}
          className="flex items-center gap-1.5 text-[10px] font-black text-emerald-500 hover:text-emerald-300 uppercase tracking-widest transition-colors">
          <ExternalLink size={11} /> Gestionar
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4 text-center">
          <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Activos</p>
          <p className="text-base font-black text-white mt-1">{v(totalActivos)}</p>
        </div>
        <div className="rounded-xl border border-rose-500/10 bg-rose-500/[0.03] p-4 text-center">
          <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Deuda</p>
          <p className="text-base font-black text-rose-400 mt-1">{v(totalDeuda)}</p>
        </div>
        <div className="rounded-xl border border-emerald-500/10 bg-emerald-500/[0.03] p-4 text-center">
          <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Neto</p>
          <p className="text-base font-black text-emerald-400 mt-1">{v(totalNeto)}</p>
        </div>
      </div>

      <div className="space-y-1.5">
        {activos.map(a => (
          <div key={a.id} className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-zinc-200">{a.nombre}</span>
              {a.subcategoria && <span className="text-[9px] font-black uppercase tracking-widest text-zinc-600">{a.subcategoria}</span>}
            </div>
            <span className="text-xs font-black text-zinc-300">{v(valorNeto(a))}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
