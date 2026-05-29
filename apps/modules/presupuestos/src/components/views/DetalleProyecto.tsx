import { ArrowLeft, MapPin, Building2, Target, ListTodo, Wallet, TrendingUp } from 'lucide-react';
import type { ProyectoRow } from '../../lib/proyectosApi';
import type { ProyectoTab } from '../ProyectosSidebar';
import { TabOKRs }        from './tabs/TabOKRs';
import { TabKanban }      from './tabs/TabKanban';
import { TabPresupuesto } from './tabs/TabPresupuesto';
import { TabNumeros }     from './tabs/TabNumeros';

const TABS: { id: ProyectoTab; label: string; icon: typeof Target }[] = [
  { id: 'objetivos',   label: 'Objetivos',   icon: Target },
  { id: 'tareas',      label: 'Tareas',      icon: ListTodo },
  { id: 'presupuesto', label: 'Presupuesto', icon: Wallet },
  { id: 'numeros',     label: 'Números',     icon: TrendingUp },
];

function estadoBadge(estado: string | null) {
  const map: Record<string, string> = {
    activo:  'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
    cerrado: 'bg-zinc-700/30 text-zinc-500 border-zinc-600/20',
    pausado: 'bg-amber-500/15 text-amber-400 border-amber-500/20',
  };
  return map[estado ?? ''] ?? 'bg-zinc-700/30 text-zinc-500 border-zinc-600/20';
}

type Props = {
  proyecto: ProyectoRow;
  selectedTab: ProyectoTab;
  isPrivateMode: boolean;
  onTabChange: (t: ProyectoTab) => void;
  onBack: () => void;
};

export function DetalleProyecto({ proyecto, selectedTab, isPrivateMode, onTabChange, onBack }: Props) {
  return (
    <div className="space-y-5 animate-fade-in">

      {/* Header */}
      <div>
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300 transition-colors mb-3"
        >
          <ArrowLeft size={13} /> Todos los proyectos
        </button>

        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-black text-white">{proyecto.nombre}</h1>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              {proyecto.sociedad_tenedora && (
                <div className="flex items-center gap-1 text-zinc-500">
                  <Building2 size={11} />
                  <span className="text-xs">{proyecto.sociedad_tenedora}</span>
                </div>
              )}
              {proyecto.ubicacion && (
                <div className="flex items-center gap-1 text-zinc-500">
                  <MapPin size={11} />
                  <span className="text-xs">{proyecto.ubicacion}</span>
                </div>
              )}
              {proyecto.tipo_activo && (
                <span className="text-xs text-zinc-600 capitalize">{proyecto.tipo_activo}</span>
              )}
            </div>
          </div>
          <span className={`shrink-0 text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg border ${estadoBadge(proyecto.estado)}`}>
            {proyecto.estado ?? '—'}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-white/[0.06] pb-0">
        {TABS.map(tab => {
          const Icon = tab.icon;
          const active = selectedTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all -mb-px ${
                active
                  ? 'border-blue-500 text-white'
                  : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Icon size={13} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div>
        {selectedTab === 'objetivos'   && <TabOKRs proyectoId={proyecto.id_ref} />}
        {selectedTab === 'tareas'      && <TabKanban proyectoId={proyecto.id_ref} />}
        {selectedTab === 'presupuesto' && (
          <TabPresupuesto
            proyectoId={proyecto.id_ref}
            proyectoNombre={proyecto.nombre}
            isPrivateMode={isPrivateMode}
          />
        )}
        {selectedTab === 'numeros' && <TabNumeros proyecto={proyecto} />}
      </div>
    </div>
  );
}
