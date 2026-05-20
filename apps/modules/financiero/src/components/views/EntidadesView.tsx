import { useMemo } from 'react';
import { formatCurrency, parseCurrency } from '@alsari/utils';
import type { DashboardData, SocietyOption } from '@alsari/types';
import { Building2, Globe, Crown, ChevronRight, Wallet, Briefcase } from 'lucide-react';

type Props = {
  data: DashboardData;
  availableSocieties: SocietyOption[];
  isPrivateMode: boolean;
  onSelectSociety: (s: SocietyOption) => void;
};

type Kpis = { caja: number; deuda: number; neto: number };

type CardProps = {
  society: SocietyOption;
  kpis: Kpis | null;
  projectCount: number;
  isPrivateMode: boolean;
  onClick: () => void;
};

function EntityCard({ society, kpis, projectCount, isPrivateMode, onClick }: CardProps) {
  const v = (n: number) => isPrivateMode ? '••••' : formatCurrency(n);

  const isPersona = society.id === 'javier_alarcon' || society.id === 'ivan_alarcon';
  const isGlobal  = society.idRef === null;
  const isHolding = society.badge === 'Holding Principal';

  const accent = isPersona
    ? { border: 'border-amber-500/20 hover:border-amber-400/40', icon: 'bg-amber-500/20 text-amber-400', arrow: 'group-hover:text-amber-400' }
    : isGlobal
    ? { border: 'border-blue-500/20 hover:border-blue-400/40', icon: 'bg-blue-500/20 text-blue-400', arrow: 'group-hover:text-blue-400' }
    : isHolding
    ? { border: 'border-blue-500/15 hover:border-blue-400/30', icon: 'bg-blue-500/15 text-blue-400', arrow: 'group-hover:text-blue-400' }
    : { border: 'border-white/[0.07] hover:border-white/20', icon: 'bg-zinc-800 text-zinc-400', arrow: 'group-hover:text-zinc-300' };

  const Icon = isGlobal ? Globe : (isPersona || society.showCrown) ? Crown : Building2;

  return (
    <button
      onClick={onClick}
      className={`w-full text-left rounded-2xl border bg-white/[0.02] p-5 transition-all group hover:bg-white/[0.04] ${accent.border}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`p-2.5 rounded-xl shrink-0 ${accent.icon}`}>
            <Icon size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-black text-white leading-tight truncate">{society.nombre}</p>
            {society.badge && <p className="text-[9px] font-black uppercase tracking-widest text-zinc-600 mt-0.5">{society.badge}</p>}
            {society.cif && <p className="text-[9px] text-zinc-700 mt-0.5">CIF {society.cif}</p>}
          </div>
        </div>
        <ChevronRight size={15} className={`shrink-0 text-zinc-700 transition-colors mt-0.5 ${accent.arrow}`} />
      </div>

      {isPersona ? (
        <div className="mt-4 pt-3 border-t border-white/[0.05] flex items-center gap-2 text-zinc-600">
          <Wallet size={11} />
          <span className="text-[10px] font-black uppercase tracking-widest">Patrimonio personal</span>
        </div>
      ) : kpis ? (
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div>
            <p className="text-[9px] text-zinc-600 font-black uppercase tracking-widest">Caja</p>
            <p className={`text-[13px] font-black text-white mt-0.5 ${isPrivateMode ? 'blur-sm' : ''}`}>{v(kpis.caja)}</p>
          </div>
          <div>
            <p className="text-[9px] text-zinc-600 font-black uppercase tracking-widest">Deuda</p>
            <p className={`text-[13px] font-black text-rose-400 mt-0.5 ${isPrivateMode ? 'blur-sm' : ''}`}>{v(kpis.deuda)}</p>
          </div>
          <div>
            <p className="text-[9px] text-zinc-600 font-black uppercase tracking-widest">Neto</p>
            <p className={`text-[13px] font-black mt-0.5 ${kpis.neto >= 0 ? 'text-emerald-400' : 'text-rose-400'} ${isPrivateMode ? 'blur-sm' : ''}`}>{v(kpis.neto)}</p>
          </div>
        </div>
      ) : (
        <div className="mt-4 pt-3 border-t border-white/[0.05]">
          <p className="text-[10px] text-zinc-700">Sin datos financieros</p>
        </div>
      )}

      {projectCount > 0 && (
        <div className="mt-3 pt-3 border-t border-white/[0.05] flex items-center gap-2 text-zinc-600">
          <Briefcase size={11} />
          <span className="text-[10px] font-black uppercase tracking-widest">{projectCount} proyecto{projectCount !== 1 ? 's' : ''}</span>
        </div>
      )}
    </button>
  );
}

export function EntidadesView({ data, availableSocieties, isPrivateMode, onSelectSociety }: Props) {
  const kpisMap = useMemo(() => {
    const map = new Map<string, Kpis>();
    data.finanzas_sociedades?.forEach(f => {
      const id = f['ID-Ref'];
      if (!id) return;
      const caja  = parseCurrency(f['Caja Disponible']);
      const deuda = parseCurrency(f['Deuda Bancaria']);
      map.set(id, { caja, deuda, neto: caja - deuda });
    });
    return map;
  }, [data.finanzas_sociedades]);

  const consolidatedKpis = useMemo<Kpis | null>(() => {
    if (!data.finanzas_sociedades?.length) return null;
    return data.finanzas_sociedades.reduce(
      (acc, f) => {
        const caja  = parseCurrency(f['Caja Disponible']);
        const deuda = parseCurrency(f['Deuda Bancaria']);
        return { caja: acc.caja + caja, deuda: acc.deuda + deuda, neto: acc.neto + (caja - deuda) };
      },
      { caja: 0, deuda: 0, neto: 0 },
    );
  }, [data.finanzas_sociedades]);

  const projectCounts = useMemo(() => {
    const map = new Map<string, number>();
    data.proyectos?.forEach(p => {
      const id = p.clean_tenedora ?? p['Sociedad-Ref'];
      if (id) map.set(id, (map.get(id) ?? 0) + 1);
    });
    return map;
  }, [data.proyectos]);

  const personas  = availableSocieties.filter(s => s.id === 'javier_alarcon' || s.id === 'ivan_alarcon');
  const global    = availableSocieties.filter(s => s.idRef === null);
  const holdings  = availableSocieties.filter(s => s.badge === 'Holding Principal');
  const filiales  = availableSocieties.filter(s => s.badge === 'Filial');

  const renderCard = (s: SocietyOption) => (
    <EntityCard
      key={s.id}
      society={s}
      kpis={s.idRef ? (kpisMap.get(s.idRef) ?? null) : consolidatedKpis}
      projectCount={s.idRef ? (projectCounts.get(s.idRef) ?? 0) : 0}
      isPrivateMode={isPrivateMode}
      onClick={() => onSelectSociety(s)}
    />
  );

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-xl font-black text-white uppercase tracking-tight flex items-center gap-3">
          <Building2 className="text-blue-400" size={22} />
          Entidades
        </h2>
        <p className="text-xs text-zinc-500 mt-1">Selecciona una entidad para ver su detalle, proyectos y balance</p>
      </div>

      {personas.length > 0 && (
        <div className="space-y-3">
          <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Personas</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{personas.map(renderCard)}</div>
        </div>
      )}

      {global.length > 0 && (
        <div className="space-y-3">
          <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Consolidado</p>
          <div className="grid grid-cols-1 gap-4">{global.map(renderCard)}</div>
        </div>
      )}

      {holdings.length > 0 && (
        <div className="space-y-3">
          <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Holdings</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{holdings.map(renderCard)}</div>
        </div>
      )}

      {filiales.length > 0 && (
        <div className="space-y-3">
          <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Filiales</p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{filiales.map(renderCard)}</div>
        </div>
      )}
    </div>
  );
}
