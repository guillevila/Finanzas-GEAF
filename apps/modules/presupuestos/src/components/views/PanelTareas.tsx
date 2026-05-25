import { useState, useEffect, useMemo } from 'react';
import {
  CheckSquare, AlertTriangle, Clock, Play, Pause,
  ChevronDown, ChevronRight, Filter, Circle,
} from 'lucide-react';
import type { ProyectoTarea, TareaColumna, TareaCategoria } from '@alsari/types';
import { getAllTareas, updateTarea } from '../../lib/proyectosApi';
import type { ProyectoRow } from '../../lib/proyectosApi';

// ── Urgency logic ─────────────────────────────────────────────────────────────

type UrgencyLevel = 'overdue' | 'this-week' | 'doing' | 'todo' | 'on_hold';

function getUrgency(tarea: ProyectoTarea, today: Date): UrgencyLevel {
  if (tarea.columna === 'on_hold') return 'on_hold';
  if (tarea.fecha_limite) {
    const due = new Date(tarea.fecha_limite + 'T00:00:00');
    if (due < today) return 'overdue';
    const week = new Date(today);
    week.setDate(today.getDate() + 7);
    if (due <= week) return 'this-week';
  }
  if (tarea.columna === 'doing') return 'doing';
  return 'todo';
}

const URGENCY_ORDER: Record<UrgencyLevel, number> = {
  overdue: 0, 'this-week': 1, doing: 2, todo: 3, on_hold: 4,
};

const URGENCY_META: Record<UrgencyLevel, { label: string; color: string; icon: typeof AlertTriangle }> = {
  overdue:   { label: 'Vencida',       color: 'text-red-400 bg-red-500/10 border-red-500/20',    icon: AlertTriangle },
  'this-week': { label: 'Esta semana', color: 'text-amber-400 bg-amber-500/10 border-amber-500/20', icon: Clock },
  doing:     { label: 'En curso',      color: 'text-blue-400 bg-blue-500/10 border-blue-500/20',  icon: Play },
  todo:      { label: 'Pendiente',     color: 'text-zinc-400 bg-zinc-700/20 border-zinc-600/20',  icon: Circle },
  on_hold:   { label: 'En espera',     color: 'text-zinc-500 bg-zinc-800/20 border-zinc-700/20',  icon: Pause },
};

const CATEGORIA_META: Record<TareaCategoria, { label: string; color: string }> = {
  general:    { label: 'General',    color: 'text-zinc-400 bg-zinc-700/30' },
  obra:       { label: 'Obra',       color: 'text-orange-400 bg-orange-500/10' },
  legal:      { label: 'Legal',      color: 'text-violet-400 bg-violet-500/10' },
  financiero: { label: 'Financiero', color: 'text-emerald-400 bg-emerald-500/10' },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtDate(d: string | null) {
  if (!d) return null;
  return new Date(d + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

// ── Filters bar ───────────────────────────────────────────────────────────────

const COLUMNA_FILTER: { id: TareaColumna | 'all'; label: string }[] = [
  { id: 'all',     label: 'Todas'    },
  { id: 'doing',   label: 'En curso' },
  { id: 'todo',    label: 'Pendiente'},
  { id: 'on_hold', label: 'En espera'},
];

// ── Main component ────────────────────────────────────────────────────────────

type Props = {
  proyectos: ProyectoRow[];
  isPrivateMode: boolean;
  onGoToProject: (id: string) => void;
};

export function PanelTareas({ proyectos, onGoToProject }: Props) {
  const [tareas, setTareas]             = useState<ProyectoTarea[]>([]);
  const [loading, setLoading]           = useState(true);
  const [collapsed, setCollapsed]       = useState<Set<string>>(new Set());
  const [filterColumna, setFilterColumna] = useState<TareaColumna | 'all'>('all');
  const [filterCategoria, setFilterCategoria] = useState<TareaCategoria | 'all'>('all');
  const [showDone, setShowDone]         = useState(false);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  useEffect(() => {
    getAllTareas()
      .then(setTareas)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const proyectoMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of proyectos) m.set(p.id_ref, p.nombre);
    return m;
  }, [proyectos]);

  const filtered = useMemo(() => {
    return tareas.filter(t => {
      if (!showDone && (t.columna === 'done' || t.columna === 'backlog')) return false;
      if (filterColumna !== 'all' && t.columna !== filterColumna) return false;
      if (filterCategoria !== 'all' && t.categoria !== filterCategoria) return false;
      return true;
    });
  }, [tareas, showDone, filterColumna, filterCategoria]);

  // Group by project, then sort within each group by urgency
  const groups = useMemo(() => {
    const map = new Map<string, ProyectoTarea[]>();
    for (const t of filtered) {
      if (!map.has(t.proyecto_id)) map.set(t.proyecto_id, []);
      map.get(t.proyecto_id)!.push(t);
    }
    // Sort each group by urgency
    for (const [, arr] of map) {
      arr.sort((a, b) => URGENCY_ORDER[getUrgency(a, today)] - URGENCY_ORDER[getUrgency(b, today)]);
    }
    // Sort groups: most urgent first (min urgency score of first task)
    return Array.from(map.entries()).sort((a, b) => {
      const aScore = URGENCY_ORDER[getUrgency(a[1][0]!, today)];
      const bScore = URGENCY_ORDER[getUrgency(b[1][0]!, today)];
      return aScore - bScore;
    });
  }, [filtered, today]);

  const overdueCount = useMemo(() =>
    tareas.filter(t => t.columna !== 'done' && t.columna !== 'backlog' && getUrgency(t, today) === 'overdue').length,
    [tareas, today]
  );

  function toggleCollapse(id: string) {
    setCollapsed(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  async function handleMoveColumna(tarea: ProyectoTarea, newColumna: TareaColumna) {
    setTareas(prev => prev.map(t => t.id === tarea.id ? { ...t, columna: newColumna } : t));
    await updateTarea(tarea.id, { columna: newColumna }).catch(() => {
      setTareas(prev => prev.map(t => t.id === tarea.id ? tarea : t));
    });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40 text-zinc-600 text-sm">
        Cargando tareas...
      </div>
    );
  }

  const totalVisible = filtered.length;
  const totalTareas  = tareas.filter(t => t.columna !== 'done' && t.columna !== 'backlog').length;

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-black text-white tracking-tight">Cuadro de tareas</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            {totalTareas} tareas activas · {groups.length} proyectos
            {overdueCount > 0 && (
              <span className="ml-2 text-red-400 font-bold">{overdueCount} vencidas</span>
            )}
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2">
          <Filter size={12} className="text-zinc-600" />
          {/* Columna filter */}
          <div className="flex gap-1">
            {COLUMNA_FILTER.map(f => (
              <button
                key={f.id}
                onClick={() => setFilterColumna(f.id as TareaColumna | 'all')}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                  filterColumna === f.id
                    ? 'bg-blue-600/20 border border-blue-500/30 text-blue-300'
                    : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          {/* Categoria filter */}
          <select
            value={filterCategoria}
            onChange={e => setFilterCategoria(e.target.value as TareaCategoria | 'all')}
            className="bg-zinc-900 border border-white/10 rounded-lg text-[10px] text-zinc-400 px-2 py-1 outline-none"
          >
            <option value="all">Categoría: todas</option>
            {(Object.keys(CATEGORIA_META) as TareaCategoria[]).map(c => (
              <option key={c} value={c}>{CATEGORIA_META[c].label}</option>
            ))}
          </select>
          {/* Done toggle */}
          <button
            onClick={() => setShowDone(v => !v)}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border ${
              showDone
                ? 'bg-zinc-700/30 border-zinc-600/30 text-zinc-400'
                : 'border-transparent text-zinc-600 hover:text-zinc-400'
            }`}
          >
            + Completadas
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      {overdueCount > 0 && (
        <div className="bg-red-500/8 border border-red-500/20 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle size={16} className="text-red-400 shrink-0" />
          <div>
            <p className="text-sm font-bold text-red-300">
              {overdueCount} {overdueCount === 1 ? 'tarea vencida' : 'tareas vencidas'}
            </p>
            <p className="text-xs text-red-500/80 mt-0.5">Revisar inmediatamente</p>
          </div>
        </div>
      )}

      {/* Groups */}
      {groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-40 text-zinc-600">
          <CheckSquare size={32} className="mb-2" />
          <p className="text-sm font-semibold">No hay tareas pendientes</p>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map(([proyectoId, groupTareas]) => {
            const nombre  = proyectoMap.get(proyectoId) ?? proyectoId;
            const isOpen  = !collapsed.has(proyectoId);
            const urgent  = groupTareas.filter(t => getUrgency(t, today) === 'overdue' || getUrgency(t, today) === 'this-week').length;

            return (
              <div key={proyectoId} className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
                {/* Group header */}
                <button
                  onClick={() => toggleCollapse(proyectoId)}
                  className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-white/[0.02] transition-colors"
                >
                  {isOpen ? <ChevronDown size={13} className="text-zinc-500 shrink-0" /> : <ChevronRight size={13} className="text-zinc-500 shrink-0" />}
                  <span className="flex-1 text-left text-sm font-black text-white">{nombre}</span>
                  <div className="flex items-center gap-2">
                    {urgent > 0 && (
                      <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-500/10 border border-red-500/20 text-red-400">
                        {urgent} urgente{urgent > 1 ? 's' : ''}
                      </span>
                    )}
                    <span className="text-[10px] text-zinc-500 font-semibold">{groupTareas.length} tareas</span>
                    <button
                      onClick={e => { e.stopPropagation(); onGoToProject(proyectoId); }}
                      className="text-[9px] text-zinc-600 hover:text-blue-400 transition-colors uppercase tracking-wider font-bold ml-1"
                    >
                      Ver proyecto →
                    </button>
                  </div>
                </button>

                {/* Tasks list */}
                {isOpen && (
                  <div className="divide-y divide-white/[0.04]">
                    {groupTareas.map(tarea => {
                      const urgency  = getUrgency(tarea, today);
                      const umeta    = URGENCY_META[urgency];
                      const cmeta    = CATEGORIA_META[tarea.categoria as TareaCategoria] ?? CATEGORIA_META.general;
                      const UIcon    = umeta.icon;

                      return (
                        <div key={tarea.id} className="flex items-center gap-3 px-5 py-3 group hover:bg-white/[0.02] transition-colors">
                          {/* Urgency icon */}
                          <UIcon size={12} className={umeta.color.split(' ')[0]} />

                          {/* Title */}
                          <span className="flex-1 text-sm text-zinc-200 font-medium leading-snug">
                            {tarea.titulo}
                          </span>

                          {/* Metadata chips */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            {/* Categoria */}
                            <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${cmeta.color}`}>
                              {cmeta.label}
                            </span>

                            {/* Due date */}
                            {tarea.fecha_limite && (
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                                urgency === 'overdue'
                                  ? 'text-red-400 border-red-500/30 bg-red-500/10'
                                  : urgency === 'this-week'
                                  ? 'text-amber-400 border-amber-500/30 bg-amber-500/10'
                                  : 'text-zinc-500 border-zinc-700/30 bg-zinc-800/20'
                              }`}>
                                {fmtDate(tarea.fecha_limite)}
                              </span>
                            )}

                            {/* Urgency badge */}
                            <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border ${umeta.color}`}>
                              {umeta.label}
                            </span>

                            {/* Quick move buttons */}
                            {tarea.columna !== 'doing' && tarea.columna !== 'done' && (
                              <button
                                onClick={() => handleMoveColumna(tarea, 'doing')}
                                className="hidden group-hover:flex text-[9px] text-blue-400 hover:text-blue-300 border border-blue-500/20 hover:border-blue-500/40 px-1.5 py-0.5 rounded transition-all"
                              >
                                → En curso
                              </button>
                            )}
                            {tarea.columna !== 'done' && (
                              <button
                                onClick={() => handleMoveColumna(tarea, 'done')}
                                className="hidden group-hover:flex text-[9px] text-emerald-400 hover:text-emerald-300 border border-emerald-500/20 hover:border-emerald-500/40 px-1.5 py-0.5 rounded transition-all"
                              >
                                ✓ Hecho
                              </button>
                            )}
                          </div>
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

      <p className="text-center text-[10px] text-zinc-700 pb-4">
        {totalVisible} de {tareas.length} tareas · Completadas y backlog {showDone ? 'incluidos' : 'ocultos'}
      </p>
    </div>
  );
}
