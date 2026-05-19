import type { DashboardData, SocietyOption, ViewOption } from '@alsari/types';
import { FinancialSidebar } from './FinancialSidebar';
import { Overview } from './views/Overview';
import { ProjectView } from './views/ProjectView';
import { CorporateMap } from './CorporateMap';
import { Workspace } from './views/Workspace';
import { BalanceView } from './views/BalanceView';
import { MaestroView } from './views/MaestroView';
import { PatrimonioView } from './views/PatrimonioView';
import { PersonaView, ActivosSociedadSection } from './views/PersonaView';
import { ChevronRight } from 'lucide-react';

const PERSONA_IDS: Record<string, string> = {
  javier_alarcon: 'Javier',
  ivan_alarcon: 'Iván',
};

type DashboardLayoutProps = {
  data: DashboardData;
  selectedSociety: SocietyOption;
  selectedView: string;
  availableSocieties: SocietyOption[];
  availableViews: ViewOption[];
  isPrivateMode: boolean;
  onSocietyChange: (society: SocietyOption) => void;
  onViewChange: (viewId: string) => void;
  onTogglePrivacy: () => void;
  onRefreshData?: () => void;
};

export function DashboardLayout({
  data,
  selectedSociety,
  selectedView,
  availableSocieties,
  availableViews,
  isPrivateMode,
  onSocietyChange,
  onViewChange,
  onTogglePrivacy,
  onRefreshData,
}: DashboardLayoutProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-zinc-950 text-zinc-100 font-sans">
      <FinancialSidebar
        selectedSociety={selectedSociety}
        selectedView={selectedView}
        availableSocieties={availableSocieties}
        availableViews={availableViews}
        isPrivateMode={isPrivateMode}
        onSocietyChange={onSocietyChange}
        onViewChange={onViewChange}
        onTogglePrivacy={onTogglePrivacy}
      />
      <main className="flex-1 ml-72 h-full overflow-y-auto relative bg-[#09090b]">
        <header className="sticky top-0 z-40 bg-zinc-950/80 backdrop-blur-xl border-b border-white/5 px-10 py-6">
          <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1.5">
            <span>ALSARI CAPITAL</span>
            <ChevronRight size={10} className="text-zinc-700" />
            <span className="text-zinc-400">{selectedSociety.nombre}</span>
            <ChevronRight size={10} className="text-zinc-700" />
            <span className="text-blue-400 uppercase">
              {availableViews.find(v => v.id === selectedView)?.nombre ?? selectedView}
            </span>
          </div>
          <h1 className="text-4xl font-black tracking-tighter text-white">{selectedSociety.nombre}</h1>
          {selectedSociety.cif && (
            <p className="text-sm font-medium text-zinc-500 mt-1 tracking-wider">CIF: {selectedSociety.cif}</p>
          )}
        </header>
        <div className="px-10 py-8">
          {/* Vista persona física (Javier / Iván personal) */}
          {selectedView === 'overview' && selectedSociety.id in PERSONA_IDS ? (
            <PersonaView
              personaNombre={PERSONA_IDS[selectedSociety.id] ?? selectedSociety.nombre}
              holdingNombre={selectedSociety.nombre}
              isPrivateMode={isPrivateMode}
              onViewHolding={() => {
                const holding = availableSocieties.find(s => s.idRef === selectedSociety.idRef && s.id !== selectedSociety.id);
                if (holding) { onSocietyChange(holding); }
              }}
            />
          ) : selectedView === 'map' ? (
            <CorporateMap
              data={data}
              onSelectSociety={(id) => {
                let society = availableSocieties.find(s => s.id === id || s.idRef === id);
                if (!society) {
                  const searchName = id.replace(/^S-/, '').replace(/_/g, ' ').toLowerCase();
                  society = availableSocieties.find(s =>
                    s.nombre.toLowerCase().includes(searchName) || searchName.includes(s.nombre.toLowerCase())
                  );
                }
                if (society) { onSocietyChange(society); onViewChange('overview'); }
              }}
              onSelectProject={(projectId) => {
                const project = data.proyectos.find(p => p['ID-Ref'] === projectId || p.id === projectId);
                if (!project) return;
                const parentSocietyId = project['Sociedad-Ref'];
                const parentSociety = availableSocieties.find(s => s.idRef === parentSocietyId || s.id === parentSocietyId);
                if (!parentSociety) return;
                onSocietyChange(parentSociety);
                setTimeout(() => { onViewChange(projectId); }, 100);
              }}
              onClose={() => onViewChange('overview')}
            />
          ) : selectedView === 'overview' ? (
            <div className="space-y-12">
              <Overview data={data} selectedSociety={selectedSociety} isPrivateMode={isPrivateMode} />
              {selectedSociety.idRef && (
                <ActivosSociedadSection
                  sociedadIdRef={selectedSociety.idRef}
                  isPrivateMode={isPrivateMode}
                  onNavigateToPatrimonio={() => onViewChange('patrimonio')}
                />
              )}
            </div>
          ) : selectedView === 'workspace' ? (
            <Workspace />
          ) : selectedView === 'balance' ? (
            <BalanceView
              {...(selectedSociety.idRef ? { entityId: selectedSociety.idRef } : {})}
              entityName={selectedSociety.nombre}
            />
          ) : selectedView === 'maestro' ? (
            <MaestroView
              {...(onRefreshData ? { onRefresh: onRefreshData } : {})}
              onNavigateToPatrimonio={() => onViewChange('patrimonio')}
            />
          ) : selectedView === 'patrimonio' ? (
            <PatrimonioView
              isPrivateMode={isPrivateMode}
              sociedadOptions={data.sociedades.map(s => ({ id: s['ID-Ref'], nombre: s['Nombre de la Sociedad'] }))}
            />
          ) : (
            <ProjectView data={data} projectId={selectedView} isPrivateMode={isPrivateMode} />
          )}
        </div>
      </main>
    </div>
  );
}
