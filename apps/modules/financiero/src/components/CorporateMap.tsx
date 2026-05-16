import { X } from 'lucide-react';
import type { DashboardData, Project } from '@alsari/types';

type Props = {
  data: DashboardData;
  onSelectSociety: (id: string) => void;
  onSelectProject: (id: string) => void;
  onClose: () => void;
};

export function CorporateMap({ data, onSelectSociety, onSelectProject, onClose }: Props) {
  const handleNodeClick = (id: string, type: 'society' | 'project') => {
    if (type === 'project') onSelectProject(id);
    else onSelectSociety(id);
  };

  const societyNameToId: Record<string, string> = {
    'Perisur': 'S-PERISUR', 'Le Toit': 'S-LETOIT', 'Alrive': 'S-ALRIVE',
    'Transporte': 'S-TRANSPORTE', 'Rialsa': 'S-RIALSA',
    'Alsari Inversiones': 'alsari_inversiones', 'Alsari Capital': 'alsari_inversiones',
    'Pavier Legacy Group': 'S-001', 'Armia Group': 'S-002',
    'UTE Lagunas Park': 'S-003-1-2', 'Capellanía': 'S-003-1-1',
  };

  const projectsBySociety: Record<string, Project[]> = {};
  data.proyectos.forEach(project => {
    const societyRef = project['Sociedad-Ref'];
    if (societyRef) {
      const mappedId = societyNameToId[societyRef] ?? societyRef;
      if (!projectsBySociety[mappedId]) projectsBySociety[mappedId] = [];
      projectsBySociety[mappedId].push(project);
    }
  });

  const renderProjects = (societyRef: string, baseX: number, baseY: number) => {
    const projects = projectsBySociety[societyRef] ?? [];
    if (projects.length === 0) return null;
    const projectWidth = 140, projectHeight = 45, projectSpacing = 20, projectsPerRow = 3;
    return projects.map((project, index) => {
      const row = Math.floor(index / projectsPerRow);
      const col = index % projectsPerRow;
      const x = baseX + col * (projectWidth + projectSpacing);
      const y = baseY + row * (projectHeight + 15);
      return (
        <g key={project['ID-Ref']} onClick={() => handleNodeClick(project['ID-Ref'], 'project')} className="cursor-pointer group">
          {index === 0 && <path d={`M ${baseX + 100} ${baseY - 10} L ${baseX + 100} ${baseY + 20} L ${x + 70} ${baseY + 20} L ${x + 70} ${y}`} stroke="#52525b" strokeWidth="1.5" fill="none" />}
          {index > 0 && col === 0 && <path d={`M ${baseX + 100} ${baseY + 20} L ${x + 70} ${baseY + 20} L ${x + 70} ${y}`} stroke="#52525b" strokeWidth="1.5" fill="none" />}
          <rect x={x} y={y} width={projectWidth} height={projectHeight} rx="6" fill="#27272a" stroke="#52525b" strokeWidth="1" className="group-hover:fill-[#3f3f46] transition-all" />
          <text x={x + 10} y={y + 20} fill="#94a3b8" fontSize="10"><tspan>📁</tspan></text>
          <text x={x + 25} y={y + 20} fill="#d4d4d8" fontSize="10" fontWeight="500">
            {project.Nombre.length > 18 ? project.Nombre.substring(0, 18) + '...' : project.Nombre}
          </text>
          <text x={x + 25} y={y + 35} fill="#71717a" fontSize="9">{project['ID-Ref']}</text>
        </g>
      );
    });
  };

  return (
    <div className="w-full h-full min-h-[700px] relative">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-black text-white uppercase tracking-tight">Estructura Societaria</h2>
          <p className="text-sm text-zinc-500 mt-1 font-medium">Mapa jerárquico del holding con proyectos - Click para navegar</p>
        </div>
        <button onClick={onClose} className="px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white font-bold transition-all flex items-center gap-2">
          <X size={18} /> Cerrar
        </button>
      </div>

      <div className="w-full h-[calc(100%-100px)] bg-zinc-900/50 rounded-2xl border border-white/10 p-8 overflow-auto">
        <svg viewBox="0 0 1200 1400" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <defs>
            <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
              <polygon points="0 0, 8 3, 0 6" fill="#52525b" />
            </marker>
          </defs>
          <path d="M 150 90 L 150 140 L 600 140 L 600 170" stroke="#52525b" strokeWidth="2" fill="none" />
          <path d="M 1000 90 L 1000 140 L 600 140 L 600 170" stroke="#52525b" strokeWidth="2" fill="none" />
          <path d="M 600 240 L 600 270 L 480 270 L 480 310" stroke="#52525b" strokeWidth="2" fill="none" />
          <path d="M 600 240 L 600 270 L 720 270 L 720 310" stroke="#52525b" strokeWidth="2" fill="none" />
          <path d="M 150 90 L 150 380 L 600 380 L 600 440" stroke="#3b82f6" strokeWidth="3" fill="none" className="animate-pulse" />
          <path d="M 1000 90 L 1000 380 L 600 380 L 600 440" stroke="#3b82f6" strokeWidth="3" fill="none" className="animate-pulse" />
          <path d="M 600 510 L 600 540 L 430 540 L 430 580" stroke="#3b82f6" strokeWidth="2.5" fill="none" />
          <path d="M 600 510 L 600 540 L 770 540 L 770 580" stroke="#3b82f6" strokeWidth="2.5" fill="none" />
          <g onClick={() => handleNodeClick('S-002', 'society')} className="cursor-pointer group">
            <rect x="50" y="30" width="200" height="70" rx="12" fill="#0f172a" stroke="#64748b" strokeWidth="2" className="group-hover:fill-[#1e293b] transition-all" />
            <rect x="50" y="30" width="200" height="5" rx="12" fill="#64748b" />
            <text x="150" y="70" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="700">ARMIA GROUP</text>
          </g>
          <g onClick={() => handleNodeClick('S-001', 'society')} className="cursor-pointer group">
            <rect x="900" y="30" width="200" height="70" rx="12" fill="#0f172a" stroke="#64748b" strokeWidth="2" className="group-hover:fill-[#1e293b] transition-all" />
            <rect x="900" y="30" width="200" height="5" rx="12" fill="#64748b" />
            <text x="1000" y="60" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="700">PAVIER LEGACY</text>
            <text x="1000" y="80" textAnchor="middle" fill="#94a3b8" fontSize="12">HOLDING PRINCIPAL</text>
          </g>
          <g onClick={() => handleNodeClick('S-RIALSA', 'society')} className="cursor-pointer group">
            <rect x="500" y="170" width="200" height="70" rx="10" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" className="group-hover:fill-[#27272a] transition-all" />
            <text x="600" y="200" textAnchor="middle" fill="#e4e4e7" fontSize="14" fontWeight="600">RIALSA</text>
            <text x="600" y="220" textAnchor="middle" fill="#71717a" fontSize="11">5/35</text>
          </g>
          {renderProjects('S-RIALSA', 500, 250)}
          <g onClick={() => handleNodeClick('S-ALRIVE', 'society')} className="cursor-pointer group">
            <rect x="380" y="310" width="200" height="55" rx="8" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" className="group-hover:fill-[#27272a] transition-all" />
            <text x="480" y="343" textAnchor="middle" fill="#e4e4e7" fontSize="13" fontWeight="500">ALRIVE</text>
          </g>
          {renderProjects('S-ALRIVE', 380, 375)}
          <g onClick={() => handleNodeClick('S-TRANSPORTE', 'society')} className="cursor-pointer group">
            <rect x="620" y="310" width="200" height="55" rx="8" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" className="group-hover:fill-[#27272a] transition-all" />
            <text x="720" y="343" textAnchor="middle" fill="#e4e4e7" fontSize="13" fontWeight="500">TRANSPORTE</text>
          </g>
          {renderProjects('S-TRANSPORTE', 620, 375)}
          <g onClick={() => handleNodeClick('alsari_inversiones', 'society')} className="cursor-pointer group">
            <rect x="500" y="440" width="200" height="70" rx="12" fill="#1e3a8a" stroke="#3b82f6" strokeWidth="3" className="group-hover:fill-[#1e40af] transition-all" />
            <text x="600" y="470" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="800">ALSARI INVERSIONES</text>
            <text x="600" y="490" textAnchor="middle" fill="#93c5fd" fontSize="10">(Filial)</text>
          </g>
          {renderProjects('alsari_inversiones', 500, 520)}
          <g onClick={() => handleNodeClick('S-PERISUR', 'society')} className="cursor-pointer group">
            <rect x="330" y="580" width="200" height="60" rx="10" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" className="group-hover:fill-[#27272a] transition-all" />
            <text x="430" y="607" textAnchor="middle" fill="#e4e4e7" fontSize="14" fontWeight="600">PERISUR</text>
            <text x="430" y="625" textAnchor="middle" fill="#71717a" fontSize="11">50%</text>
          </g>
          {renderProjects('S-PERISUR', 250, 650)}
          <g onClick={() => handleNodeClick('S-003-1-2', 'society')} className="cursor-pointer group">
            <rect x="180" y="710" width="200" height="55" rx="8" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" className="group-hover:fill-[#27272a] transition-all" />
            <text x="280" y="735" textAnchor="middle" fill="#e4e4e7" fontSize="13" fontWeight="500">UTE LAGUNAS PARK</text>
            <text x="280" y="750" textAnchor="middle" fill="#71717a" fontSize="11">50%</text>
          </g>
          <g onClick={() => handleNodeClick('S-003-1-1', 'society')} className="cursor-pointer group">
            <rect x="480" y="710" width="200" height="55" rx="8" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" className="group-hover:fill-[#27272a] transition-all" />
            <text x="580" y="735" textAnchor="middle" fill="#e4e4e7" fontSize="13" fontWeight="500">CAPELLANÍA</text>
            <text x="580" y="750" textAnchor="middle" fill="#71717a" fontSize="11">50%</text>
          </g>
          <path d="M 430 640 L 430 670 L 280 670 L 280 710" stroke="#52525b" strokeWidth="2" fill="none" />
          <path d="M 430 640 L 430 670 L 580 670 L 580 710" stroke="#52525b" strokeWidth="2" fill="none" />
          <g onClick={() => handleNodeClick('S-LETOIT', 'society')} className="cursor-pointer group">
            <rect x="670" y="580" width="200" height="60" rx="10" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" className="group-hover:fill-[#27272a] transition-all" />
            <text x="770" y="607" textAnchor="middle" fill="#e4e4e7" fontSize="14" fontWeight="600">LE TOIT</text>
            <text x="770" y="625" textAnchor="middle" fill="#71717a" fontSize="11">5%</text>
          </g>
          {renderProjects('S-LETOIT', 670, 650)}
          <g onClick={() => handleNodeClick('P-LAGUNAS', 'project')} className="cursor-pointer group">
            <rect x="180" y="800" width="200" height="50" rx="8" fill="#713f12" stroke="#fbbf24" strokeWidth="2" className="group-hover:fill-[#854d0e] transition-all" />
            <text x="280" y="830" textAnchor="middle" fill="#fef3c7" fontSize="13" fontWeight="600">Promoción Lagunas Park</text>
          </g>
          <path d="M 280 765 L 280 800" stroke="#fbbf24" strokeWidth="2" fill="none" />
          <g onClick={() => handleNodeClick('P-ALBORAN', 'project')} className="cursor-pointer group">
            <rect x="480" y="800" width="200" height="50" rx="8" fill="#713f12" stroke="#fbbf24" strokeWidth="2" className="group-hover:fill-[#854d0e] transition-all" />
            <text x="580" y="830" textAnchor="middle" fill="#fef3c7" fontSize="13" fontWeight="600">Alboran Living</text>
          </g>
          <path d="M 580 765 L 580 800" stroke="#fbbf24" strokeWidth="2" fill="none" />
          <g onClick={() => handleNodeClick('P-VILLA-CHORRO', 'project')} className="cursor-pointer group">
            <rect x="200" y="440" width="180" height="60" rx="8" fill="#713f12" stroke="#fbbf24" strokeWidth="2" className="group-hover:fill-[#854d0e] transition-all" />
            <text x="290" y="475" textAnchor="middle" fill="#fef3c7" fontSize="13" fontWeight="600">Villa el Chorro</text>
          </g>
          <path d="M 500 470 L 380 470" stroke="#fbbf24" strokeWidth="2" fill="none" />
          <g onClick={() => handleNodeClick('P-CIUDAD-RIALSA', 'project')} className="cursor-pointer group">
            <rect x="820" y="440" width="180" height="60" rx="8" fill="#713f12" stroke="#fbbf24" strokeWidth="2" className="group-hover:fill-[#854d0e] transition-all" />
            <text x="910" y="475" textAnchor="middle" fill="#fef3c7" fontSize="13" fontWeight="600">Ciudad Rialsa</text>
          </g>
          <path d="M 700 470 L 820 470" stroke="#fbbf24" strokeWidth="2" fill="none" />
        </svg>
      </div>

      <div className="mt-4 flex items-center gap-6 text-xs text-zinc-400">
        <div className="flex items-center gap-2"><div className="w-4 h-4 bg-[#1e3a8a] border-2 border-blue-500 rounded" /><span>Joint Venture</span></div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 bg-[#0f172a] border-2 border-slate-500 rounded" /><span>Holdings Principales</span></div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 bg-[#18181b] border border-zinc-700 rounded" /><span>Filiales</span></div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 bg-[#27272a] border border-zinc-600 rounded" /><span>📁 Proyectos</span></div>
      </div>
    </div>
  );
}
