import { useState, useRef, useEffect } from 'react';
import { Building2, Globe, ChevronDown, Crown, Check, Layers, Eye, EyeOff, LayoutGrid, Database, Wallet } from 'lucide-react';
import type { SocietyOption, ViewOption } from '@alsari/types';

type FinancialSidebarProps = {
  selectedSociety: SocietyOption;
  selectedView: string;
  availableSocieties: SocietyOption[];
  availableViews: ViewOption[];
  isPrivateMode: boolean;
  onSocietyChange: (society: SocietyOption) => void;
  onViewChange: (viewId: string) => void;
  onTogglePrivacy: () => void;
};

export function FinancialSidebar({
  selectedSociety,
  selectedView,
  availableSocieties,
  availableViews,
  isPrivateMode,
  onSocietyChange,
  onViewChange,
  onTogglePrivacy,
}: FinancialSidebarProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!availableSocieties || availableSocieties.length === 0) return null;

  const getVariantStyles = (opt: SocietyOption) => {
    if (opt.variant === 'primary') {
      return {
        iconBg: 'bg-amber-500/20 text-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.2)]',
        text: 'text-amber-200',
        badge: 'text-amber-500/70',
        border: 'border-amber-500/30',
      };
    }
    if (opt.variant === 'secondary') {
      return {
        iconBg: 'bg-blue-500/20 text-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.15)]',
        text: 'text-blue-100',
        badge: 'text-blue-400/50',
        border: 'border-blue-500/30',
      };
    }
    return {
      iconBg: 'bg-zinc-800 text-zinc-500',
      text: 'text-zinc-300',
      badge: 'text-zinc-500/40',
      border: 'border-white/10',
    };
  };

  const sStyles = getVariantStyles(selectedSociety);

  return (
    <div className="w-72 h-screen fixed left-16 top-0 bg-zinc-950 border-r border-white/5 flex flex-col z-50 overflow-hidden">
      <div className="p-8 border-b border-white/5 flex items-center justify-center">
        <img src="/logo.png" alt="Alsari Capital" className="h-10 w-auto object-contain transition-opacity hover:opacity-80" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
      </div>

      <div className="px-6 mb-6 mt-6">
        <button onClick={() => onViewChange('map')} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-blue-600/20 to-blue-400/10 border border-blue-500/30 hover:border-blue-400 transition-all group">
          <Globe className="w-5 h-5 text-blue-400 group-hover:text-blue-300" />
          <span className="font-semibold text-blue-100 group-hover:text-white">Mapa del Holding</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-2 space-y-6">
        <div className="space-y-3" ref={dropdownRef}>
          <label className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest px-2">Sociedad / Holding</label>
          <div className="relative">
            <button onClick={() => setIsDropdownOpen(!isDropdownOpen)} className={`w-full flex items-center justify-between bg-zinc-900 border ${isDropdownOpen ? 'border-blue-500/50 shadow-[0_0_15px_rgba(59,130,246,0.1)]' : 'border-white/10'} rounded-xl px-4 py-3 text-sm font-bold text-white hover:border-blue-500/30 transition-all text-left group`}>
              <div className="flex items-center gap-3 truncate">
                <div className={`p-1.5 rounded-lg transition-all ${sStyles.iconBg}`}>
                  {selectedSociety.idRef === null ? <Globe size={16} /> : selectedSociety.showCrown ? <Crown size={16} /> : <Building2 size={16} />}
                </div>
                <div className="flex flex-col truncate">
                  <span className={`truncate leading-tight font-bold ${sStyles.text}`}>{selectedSociety.nombre}</span>
                  {selectedSociety.badge && <span className={`text-[9px] uppercase tracking-tighter font-black mt-0.5 ${sStyles.badge}`}>{selectedSociety.badge}</span>}
                </div>
              </div>
              <ChevronDown className={`text-zinc-500 transition-transform duration-300 ${isDropdownOpen ? 'rotate-180' : ''}`} size={18} />
            </button>
            {isDropdownOpen && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-zinc-950 border border-white/10 rounded-xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-50 max-h-80 overflow-y-auto">
                {availableSocieties.map((society) => {
                  const optStyles = getVariantStyles(society);
                  return (
                    <button key={society.id} onClick={() => { onSocietyChange(society); setIsDropdownOpen(false); }} className={`w-full flex items-center justify-between px-4 py-3.5 text-sm transition-all hover:bg-white/[0.03] border-b border-white/[0.02] last:border-0 ${selectedSociety.id === society.id ? 'bg-blue-500/10' : ''}`}>
                      <div className="flex items-center gap-3 truncate">
                        <div className={`p-1.5 rounded-lg transition-all ${optStyles.iconBg}`}>
                          {society.idRef === null ? <Globe size={15} /> : society.showCrown ? <Crown size={15} /> : <Building2 size={15} />}
                        </div>
                        <div className="flex flex-col items-start truncate text-left">
                          <span className={`font-bold truncate ${optStyles.text}`}>{society.nombre}</span>
                          {society.badge && <span className={`text-[8px] uppercase tracking-tighter font-black mt-0.5 ${optStyles.badge}`}>{society.badge}</span>}
                        </div>
                      </div>
                      {selectedSociety.id === society.id && <div className="w-5 h-5 flex items-center justify-center rounded-full bg-blue-500/20"><Check size={12} className="text-blue-500" /></div>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest px-2">Vista Operativa</label>
          <div className="relative group">
            <select value={selectedView} onChange={(e) => onViewChange(e.target.value)} className="w-full appearance-none bg-zinc-900 border border-white/10 rounded-xl pl-11 pr-10 py-3.5 text-sm font-bold text-white cursor-pointer hover:border-blue-500/30 focus:border-blue-500/50 focus:outline-none transition-all truncate">
              {availableViews?.map((view) => (<option key={view?.id ?? 'unknown'} value={view?.id ?? ''}>{view?.nombre ?? 'Unknown'}</option>))}
            </select>
            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none transition-transform group-focus:rotate-180" size={16} />
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-zinc-800 text-zinc-400 pointer-events-none"><Layers size={14} /></div>
          </div>
        </div>

        <div className="border-t border-white/5 my-6"></div>

        <div className="px-2 space-y-3">
          <button onClick={onTogglePrivacy} className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all ${isPrivateMode ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' : 'bg-white/[0.03] border-white/5 text-zinc-400 hover:border-white/20'}`}>
            <div className="flex items-center gap-3">
              <div className={`p-1.5 rounded-lg ${isPrivateMode ? 'bg-amber-500/20 text-amber-500' : 'bg-zinc-800 text-zinc-500'}`}>{isPrivateMode ? <EyeOff size={16} /> : <Eye size={16} />}</div>
              <span className="text-sm font-bold">Modo Privado</span>
            </div>
          </button>

          <button onClick={() => onViewChange('workspace')} className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all ${selectedView === 'workspace' ? 'bg-indigo-600/10 border-indigo-500/30 text-indigo-200' : 'bg-white/[0.03] border-white/5 text-zinc-400 hover:border-white/20'}`}>
            <div className="flex items-center gap-3">
              <div className={`p-1.5 rounded-lg ${selectedView === 'workspace' ? 'bg-indigo-600/20 text-indigo-400' : 'bg-zinc-800 text-zinc-500'}`}><LayoutGrid size={16} /></div>
              <span className="text-sm font-bold">Workspace</span>
            </div>
          </button>

          <button onClick={() => onViewChange('maestro')} className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all ${selectedView === 'maestro' ? 'bg-violet-600/10 border-violet-500/30 text-violet-200' : 'bg-white/[0.03] border-white/5 text-zinc-400 hover:border-white/20'}`}>
            <div className="flex items-center gap-3">
              <div className={`p-1.5 rounded-lg ${selectedView === 'maestro' ? 'bg-violet-600/20 text-violet-400' : 'bg-zinc-800 text-zinc-500'}`}><Database size={16} /></div>
              <span className="text-sm font-bold">Datos Maestros</span>
            </div>
          </button>

          <button onClick={() => onViewChange('patrimonio')} className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all ${selectedView === 'patrimonio' ? 'bg-emerald-600/10 border-emerald-500/30 text-emerald-200' : 'bg-white/[0.03] border-white/5 text-zinc-400 hover:border-white/20'}`}>
            <div className="flex items-center gap-3">
              <div className={`p-1.5 rounded-lg ${selectedView === 'patrimonio' ? 'bg-emerald-600/20 text-emerald-400' : 'bg-zinc-800 text-zinc-500'}`}><Wallet size={16} /></div>
              <span className="text-sm font-bold">Patrimonio</span>
            </div>
          </button>

        </div>

        <div className="glass-panel rounded-xl p-4 border border-white/5 bg-white/[0.02] shadow-inner">
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3">Terminal Status</p>
          <div className="space-y-3 text-xs">
            <div>
              <span className="text-zinc-600 font-mono text-[10px]">Context:</span>
              <div className={`font-bold mt-1 px-2 py-1 rounded bg-white/[0.02] border border-white/5 transition-colors ${sStyles.text}`}>{selectedSociety.nombre}</div>
            </div>
            <div>
              <span className="text-zinc-600 font-mono text-[10px]">Operation:</span>
              <div className="text-blue-400 font-bold mt-1 px-2 py-1 rounded bg-blue-500/5 border border-blue-500/10 uppercase tracking-tighter">
                {availableViews.find(v => v.id === selectedView)?.nombre ?? selectedView}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-white/5">
        <div className="text-[9px] text-zinc-700 font-mono text-center">
          <p className="flex items-center justify-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>SYSTEM ONLINE</p>
          <p className="mt-1 opacity-20 uppercase tracking-[0.2em] text-[7px]">Neural Core v3.1</p>
        </div>
      </div>
    </div>
  );
}
