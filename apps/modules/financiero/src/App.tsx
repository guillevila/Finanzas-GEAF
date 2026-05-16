/// <reference types="vite/client" />
import { useState, useEffect, useMemo } from 'react';
import { DashboardLayout } from './components/DashboardLayout';
import type { DashboardData, SocietyOption, ViewOption } from '@alsari/types';
import { AlertTriangle, RefreshCw, Layers } from 'lucide-react';

export function FinancieroDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [selectedSociety, setSelectedSociety] = useState<SocietyOption>({
    id: 'alsari_capital',
    nombre: 'Alsari Capital',
    idRef: null,
    variant: 'secondary',
    badge: 'Holding principal',
  });

  const [selectedView, setSelectedView] = useState('overview');
  const [isPrivateMode, setIsPrivateMode] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError(false);
    try {
      const apiUrl = import.meta.env['VITE_API_URL'] as string | undefined ?? 'http://127.0.0.1:8787';
      const response = await fetch(apiUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      const result = await response.json() as { success: boolean; data: DashboardData };
      if (result.success && result.data) {
        if (!result.data.sociedades || !result.data.finanzas_sociedades) {
          throw new Error('Invalid data structure: missing sociedades or finanzas_sociedades');
        }
        const cleanProjects = (result.data.proyectos || []).map((row: Record<string, unknown>) => {
          const keys = Object.keys(row);
          const keyTenedora = keys.find(k => k.toLowerCase().includes('tenedora') || k.toLowerCase().includes('holding'));
          const keyNombre =
            keys.find(k => k.toLowerCase().includes('nombre') && k.toLowerCase().includes('proyecto')) ||
            keys.find(k => k.toLowerCase() === 'nombre');
          const keyId =
            keys.find(k => k.toLowerCase().includes('id') && k.toLowerCase().includes('ref')) ||
            keys.find(k => k.toLowerCase() === 'id-ref');
          return {
            ...row,
            clean_id: String(row[keyId ?? ''] ?? '').trim(),
            clean_nombre: String(row[keyNombre ?? ''] ?? '').trim(),
            clean_tenedora: String(row[keyTenedora ?? ''] ?? '').trim(),
          };
        });
        setData({ ...result.data, proyectos: cleanProjects as unknown as DashboardData['proyectos'] });
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void fetchData(); }, []);

  const availableSocieties = useMemo<SocietyOption[]>(() => {
    if (!data?.sociedades || data.sociedades.length === 0) return [];
    const societies: SocietyOption[] = [];
    const pavier_raw = data.sociedades.find(s => s?.['Nombre de la Sociedad']?.toLowerCase().includes('pavier'));
    const armia_raw = data.sociedades.find(s => s?.['Nombre de la Sociedad']?.toLowerCase().includes('armia'));
    const cif = (raw: typeof pavier_raw) => raw?.['CIF'] ? { cif: raw['CIF'] } : {};
    if (pavier_raw) societies.push({ id: 'javier_alarcon', nombre: 'Javier Alarcón', idRef: pavier_raw['ID-Ref'], ...cif(pavier_raw), variant: 'primary', showCrown: true });
    if (armia_raw) societies.push({ id: 'ivan_alarcon', nombre: 'Iván Alarcón', idRef: armia_raw['ID-Ref'], ...cif(armia_raw), variant: 'primary', showCrown: true });
    societies.push({ id: 'alsari_capital', nombre: 'Alsari Capital', idRef: null, variant: 'secondary', badge: 'Consolidado Total' });
    if (pavier_raw) societies.push({ id: pavier_raw['ID-Ref'], nombre: pavier_raw['Nombre de la Sociedad'], idRef: pavier_raw['ID-Ref'], ...cif(pavier_raw), variant: 'secondary', badge: 'Holding Principal' });
    if (armia_raw) societies.push({ id: armia_raw['ID-Ref'], nombre: armia_raw['Nombre de la Sociedad'], idRef: armia_raw['ID-Ref'], ...cif(armia_raw), variant: 'secondary', badge: 'Holding Principal' });
    const filiales = data.sociedades
      .filter(s => s !== pavier_raw && s !== armia_raw)
      .sort((a, b) => (a?.['Nombre de la Sociedad'] || '').localeCompare(b?.['Nombre de la Sociedad'] || ''))
      .map(s => ({ id: s['ID-Ref'], nombre: s['Nombre de la Sociedad'], idRef: s['ID-Ref'], ...(s['CIF'] ? { cif: s['CIF'] } : {}), variant: 'neutral' as const, badge: 'Filial' }));
    societies.push(...filiales);
    return societies;
  }, [data?.sociedades]);

  const availableViews = useMemo<ViewOption[]>(() => {
    const views: ViewOption[] = [{ id: 'overview', nombre: 'Visión General' }];
    if (selectedSociety?.idRef && data?.proyectos && Array.isArray(data.proyectos)) {
      const id = String(selectedSociety.idRef).trim();
      data.proyectos
        .filter(p => p.clean_tenedora === id)
        .forEach(p => {
          const projectId = p?.clean_id || p?.['ID-Ref']?.toString().trim();
          const projectName = p?.clean_nombre || p?.Nombre || p?.['Nombre del proyecto'];
          if (projectId && projectName) views.push({ id: projectId, nombre: projectName });
        });
    }
    return views;
  }, [selectedSociety, data?.proyectos]);

  const handleSocietyChange = (society: SocietyOption) => {
    setSelectedSociety(society);
    setSelectedView('overview');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-zinc-950">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Cargando..." className="h-24 w-auto animate-pulse mb-4 object-contain" />
        <p className="text-zinc-500 text-sm font-medium tracking-wider">NEURAL FINANCE V3.0</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-8">
        <div className="max-w-md w-full glass-panel rounded-3xl p-12 border border-red-500/20 bg-red-950/10">
          <div className="flex flex-col items-center gap-6 text-center">
            <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20">
              <AlertTriangle size={48} className="text-red-500" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white mb-2">Critical Connection Error</h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Unable to establish connection with backend data source. Please verify the server is running.
              </p>
            </div>
            <button
              onClick={() => { void fetchData(); }}
              className="flex items-center gap-3 px-6 py-3 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-bold transition-all duration-200"
            >
              <RefreshCw size={18} />
              RE-ESTABLISH LINK
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (availableSocieties.length === 0 || availableViews.length === 0) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-6 text-zinc-500">
          <Layers size={64} className="animate-pulse text-purple-500" />
          <div className="flex flex-col items-center gap-2">
            <p className="text-lg font-black uppercase tracking-widest">Initializing Neural Core</p>
            <p className="text-xs font-mono opacity-60">Building society structure...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 selection:bg-blue-500/30">
      <DashboardLayout
        data={data}
        selectedSociety={selectedSociety}
        selectedView={selectedView}
        availableSocieties={availableSocieties}
        availableViews={availableViews}
        isPrivateMode={isPrivateMode}
        onSocietyChange={handleSocietyChange}
        onViewChange={setSelectedView}
        onTogglePrivacy={() => setIsPrivateMode(!isPrivateMode)}
      />
      <div className="fixed bottom-8 right-8 z-50">
        <div className="w-12 h-12 rounded-full bg-blue-500/20 border border-blue-500/40 backdrop-blur-xl flex items-center justify-center text-blue-400 hover:scale-110 active:scale-90 transition-all cursor-crosshair shadow-[0_0_30px_rgba(59,130,246,0.3)]">
          <Layers size={20} />
        </div>
      </div>
    </div>
  );
}
