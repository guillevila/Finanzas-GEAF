import { useMemo } from 'react';
import { X } from 'lucide-react';
import type { DashboardData } from '@alsari/types';

type Props = {
  data: DashboardData;
  onSelectSociety: (id: string) => void;
  onClose: () => void;
};

// ── Layout types ──────────────────────────────────────────────────────────────

type MapNode = {
  id: string;          // '__root__' for virtual Alsari Capital
  nombre: string;
  level: number;
  x: number;
  y: number;
  isVirtual?: boolean;
  isHolding?: boolean;
  unconfigured?: boolean; // sin % de participación configurado
};

type MapEdge = {
  from: string;
  to: string;
  label?: string | undefined;
};

// ── Layout constants ──────────────────────────────────────────────────────────

const W        = 1500;
const LEVEL_Y  = [90, 280, 470, 660];
const NODE_W   = 164;
const NODE_H   = 56;

function normP(v: number | null | undefined): number {
  if (!v) return 0;
  return v > 1 ? v / 100 : v;
}

function centerX(index: number, total: number): number {
  const spread = Math.min(total * 220, W - 100);
  const start  = W / 2 - spread / 2;
  const step   = total > 1 ? spread / (total - 1) : 0;
  return total <= 1 ? W / 2 : start + index * step;
}

function pushEdge(edges: MapEdge[], e: { from: string; to: string; label?: string }) {
  edges.push(e.label !== undefined ? { from: e.from, to: e.to, label: e.label } : { from: e.from, to: e.to });
}

// ── Build dynamic tree from data.sociedades ───────────────────────────────────

function buildLayout(sociedades: DashboardData['sociedades']): { nodes: MapNode[]; edges: MapEdge[] } {
  const nodes: MapNode[] = [];
  const edges: MapEdge[] = [];

  const socs = sociedades ?? [];

  // Detect top-level holdings by name
  const pavierSoc = socs.find(s => (s['Nombre de la Sociedad'] as string)?.toLowerCase().includes('pavier'));
  const armiaSoc  = socs.find(s => (s['Nombre de la Sociedad'] as string)?.toLowerCase().includes('armia'));
  const PAVIER_ID = (pavierSoc?.['ID-Ref'] as string) ?? '';
  const ARMIA_ID  = (armiaSoc?.['ID-Ref']  as string) ?? '';

  // Level 0 — virtual root
  nodes.push({ id: '__root__', nombre: 'Alsari Capital', level: 0, x: W / 2, y: LEVEL_Y[0] ?? 90, isVirtual: true });

  // Level 1 — holdings
  const holdingIds = [PAVIER_ID, ARMIA_ID].filter(Boolean);
  holdingIds.forEach((id, i) => {
    const soc    = socs.find(s => s['ID-Ref'] === id);
    const nombre = (soc?.['Nombre de la Sociedad'] as string) ?? id;
    nodes.push({ id, nombre, level: 1, x: centerX(i, 2), y: LEVEL_Y[1] ?? 280, isHolding: true });
    pushEdge(edges, { from: '__root__', to: id });
  });

  // Level 2 — direct subsidiaries (pct_pavier > 0 || pct_armia > 0, no parent_sociedad_id)
  const directSubs = socs.filter(s => {
    if ((s['ID-Ref'] as string) === PAVIER_ID || (s['ID-Ref'] as string) === ARMIA_ID) return false;
    if (s.parent_sociedad_id) return false;
    return normP(s['% Pavier'] as number) > 0 || normP(s['% Armia'] as number) > 0;
  });

  directSubs.forEach((soc, i) => {
    const id     = soc['ID-Ref'] as string;
    const nombre = soc['Nombre de la Sociedad'] as string;
    nodes.push({ id, nombre, level: 2, x: centerX(i, directSubs.length), y: LEVEL_Y[2] ?? 470 });

    const pPavier = normP(soc['% Pavier'] as number);
    const pArmia  = normP(soc['% Armia']  as number);
    const noConfig = pPavier === 0 && pArmia === 0;

    // Actualizar el nodo con la marca unconfigured si corresponde
    const nodeIdx = nodes.findIndex(n => n.id === id);
    if (nodeIdx >= 0 && noConfig) nodes[nodeIdx] = { ...nodes[nodeIdx]!, unconfigured: true };

    if (pPavier > 0 && PAVIER_ID) pushEdge(edges, { from: PAVIER_ID, to: id, label: pPavier === pArmia ? `${(pPavier * 100).toFixed(0)}%` : `P:${(pPavier * 100).toFixed(0)}%` });
    if (pArmia  > 0 && ARMIA_ID)  pushEdge(edges, { from: ARMIA_ID,  to: id, label: pPavier === pArmia ? `${(pArmia  * 100).toFixed(0)}%` : `A:${(pArmia  * 100).toFixed(0)}%` });
  });

  // Level 3 — indirect subsidiaries (parent_sociedad_id set)
  const indirectSubs = socs.filter(s => !!s.parent_sociedad_id);

  // Group by parent to keep siblings close
  const byParent = new Map<string, typeof indirectSubs>();
  for (const s of indirectSubs) {
    const pid = s.parent_sociedad_id as string;
    if (!byParent.has(pid)) byParent.set(pid, []);
    byParent.get(pid)!.push(s);
  }

  // Sort parents by their own X position so siblings are clustered
  const parentIds = [...byParent.keys()].sort((a, b) => {
    const xA = nodes.find(n => n.id === a)?.x ?? 0;
    const xB = nodes.find(n => n.id === b)?.x ?? 0;
    return xA - xB;
  });

  // Assign X positions across all level-3 nodes, respecting parent grouping
  const allLevel3 = parentIds.flatMap(pid => byParent.get(pid) ?? []);
  allLevel3.forEach((soc, i) => {
    const id     = soc['ID-Ref'] as string;
    const nombre = soc['Nombre de la Sociedad'] as string;
    const pct    = normP(soc.pct_en_sociedad_padre ?? 0);
    const lv3Y   = LEVEL_Y[3] ?? 660;

    nodes.push({ id, nombre, level: 3, x: centerX(i, allLevel3.length), y: lv3Y, unconfigured: pct === 0 });
    pushEdge(edges, { from: soc.parent_sociedad_id as string, to: id, ...(pct > 0 ? { label: `${(pct * 100).toFixed(0)}%` } : {}) });
  });

  return { nodes, edges };
}

// ── Edge rendering ────────────────────────────────────────────────────────────

function EdgeLine({ from, to, label, nodes }: { from: string; to: string; label?: string | undefined; nodes: MapNode[] }) {
  const a = nodes.find(n => n.id === from);
  const b = nodes.find(n => n.id === to);
  if (!a || !b) return null;

  const x1 = a.x;
  const y1 = a.y + NODE_H;
  const x2 = b.x;
  const y2 = b.y;
  const midY = (y1 + y2) / 2;

  const d    = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
  const midX = (x1 + x2) / 2;

  return (
    <g>
      <path d={d} stroke="#3f3f46" strokeWidth="1.5" fill="none" />
      {label && (
        <>
          <rect x={midX - 18} y={midY - 10} width={36} height={18} rx={4} fill="#18181b" />
          <text x={midX} y={midY + 4} textAnchor="middle" fill="#71717a" fontSize={9} fontWeight="700">{label}</text>
        </>
      )}
    </g>
  );
}

// ── Node rendering ────────────────────────────────────────────────────────────

function NodeBox({ node, onClick }: { node: MapNode; onClick: () => void }) {
  const isRoot    = node.isVirtual;
  const isHolding = node.isHolding;
  const warn      = node.unconfigured;

  const fill    = isRoot ? '#1e3a5f' : isHolding ? '#1e293b' : warn ? '#2a1f0e' : '#1c1c1e';
  const stroke  = isRoot ? '#3b82f6' : isHolding ? '#334155' : warn ? '#d97706' : '#3f3f46';
  const textCol = isRoot ? '#93c5fd' : isHolding ? '#94a3b8' : warn ? '#fbbf24' : '#d4d4d8';

  const short = node.nombre.length > 20 ? node.nombre.slice(0, 19) + '…' : node.nombre;

  return (
    <g onClick={isRoot ? undefined : onClick} className={isRoot ? '' : 'cursor-pointer'}>
      <rect
        x={node.x - NODE_W / 2} y={node.y}
        width={NODE_W} height={NODE_H}
        rx={8} fill={fill} stroke={stroke} strokeWidth={isRoot ? 1.5 : warn ? 1.5 : 1}
        className={isRoot ? '' : 'hover:brightness-125 transition-all'}
      />
      <text x={node.x} y={node.y + NODE_H / 2 + (node.id === '__root__' ? 0 : -5)} textAnchor="middle" fill={textCol} fontSize={isRoot ? 13 : 11} fontWeight="800">
        {short}
      </text>
      {!isRoot && (
        <text x={node.x} y={node.y + NODE_H / 2 + 10} textAnchor="middle" fill="#52525b" fontSize={8} fontFamily="monospace">
          {node.id}
        </text>
      )}
      {/* Badge de aviso cuando falta el % de participación */}
      {warn && (
        <g transform={`translate(${node.x + NODE_W / 2 - 10}, ${node.y - 8})`}>
          <circle r={8} fill="#d97706" />
          <text textAnchor="middle" y={4} fill="white" fontSize={10} fontWeight="900">!</text>
        </g>
      )}
    </g>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function CorporateMap({ data, onSelectSociety, onClose }: Props) {
  const { nodes, edges } = useMemo(() => buildLayout(data.sociedades), [data.sociedades]);

  const maxLevel = Math.max(...nodes.map(n => n.level));
  const svgH     = (LEVEL_Y[maxLevel] ?? 660) + NODE_H + 80;

  const isEmpty  = !nodes.some(n => n.isHolding);

  return (
    <div className="w-full h-full min-h-[700px] relative">
      {/* Cabecera */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-black text-white uppercase tracking-tight">Estructura Societaria</h2>
          <p className="text-sm text-zinc-500 mt-1 font-medium">
            Mapa dinámico del holding · Supabase como fuente única de verdad · Click para navegar
          </p>
        </div>
        <button onClick={onClose} className="px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white font-bold transition-all flex items-center gap-2">
          <X size={18} /> Cerrar
        </button>
      </div>

      {isEmpty ? (
        <div className="flex flex-col items-center justify-center py-32 text-zinc-600 space-y-3">
          <p className="text-sm font-bold uppercase tracking-widest">Sin estructura societaria configurada</p>
          <p className="text-xs text-zinc-700">Configura las sociedades y sus % de participación en Datos Maestros</p>
        </div>
      ) : (
        <div className="w-full bg-zinc-900/50 rounded-2xl border border-white/10 overflow-auto">
          <svg width={W} height={svgH} viewBox={`0 0 ${W} ${svgH}`} className="block mx-auto">
            {/* Conexiones (primero, debajo de los nodos) */}
            {edges.map((e, i) => (
              <EdgeLine key={i} from={e.from} to={e.to} nodes={nodes} {...(e.label ? { label: e.label } : {})} />
            ))}

            {/* Nodos */}
            {nodes.map(node => (
              <NodeBox
                key={node.id}
                node={node}
                onClick={() => {
                  if (node.id === '__root__') return;
                  onSelectSociety(node.id);
                  onClose();
                }}
              />
            ))}

            {/* Leyenda */}
            <g transform={`translate(20, ${svgH - 50})`}>
              <rect x={0} y={0} width={8} height={8} rx={2} fill="#1e3a5f" stroke="#3b82f6" strokeWidth={1.5} />
              <text x={14} y={8} fill="#52525b" fontSize={9}>Alsari Capital (consolidado)</text>
              <rect x={160} y={0} width={8} height={8} rx={2} fill="#1e293b" stroke="#334155" strokeWidth={1} />
              <text x={174} y={8} fill="#52525b" fontSize={9}>Holding</text>
              <rect x={240} y={0} width={8} height={8} rx={2} fill="#1c1c1e" stroke="#3f3f46" strokeWidth={1} />
              <text x={254} y={8} fill="#52525b" fontSize={9}>Filial / Subsidiaria</text>
            </g>
          </svg>
        </div>
      )}
    </div>
  );
}
