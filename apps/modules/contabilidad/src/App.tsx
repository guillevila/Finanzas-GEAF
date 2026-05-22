/// <reference types="vite/client" />
import { useState, useEffect } from 'react';
import { ContabilidadLayout } from './components/ContabilidadLayout';
import type { ContabilidadView } from './components/ContabilidadSidebar';
import { DashboardContabilidad } from './components/views/DashboardContabilidad';
import { MovimientosBancarios } from './components/views/MovimientosBancarios';
import { Facturas } from './components/views/Facturas';
import { FacturasEmitidas } from './components/views/FacturasEmitidas';
import { Contactos } from './components/views/Contactos';
import { DiarioBorrador } from './components/views/DiarioBorrador';
import { Reconciliacion } from './components/views/Reconciliacion';
import { getReglas, getCurrentUserEmail } from './lib/contabilidadApi';
import type { ReglaCategorizacion } from '@alsari/types';

const SB_URL = 'https://swtyxysvnfcfxziclteq.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3dHl4eXN2bmZjZnh6aWNsdGVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0MzA4NzMsImV4cCI6MjA5MjAwNjg3M30.aSHBdsXyT-TAdA7rv79qZFbLyMjVd25kX1E0GwBZTQ8';

async function getSociedades(): Promise<{ id: string; nombre: string }[]> {
  const base = (import.meta.env?.['VITE_SUPABASE_URL'] as string | undefined) ?? SB_URL;
  const key  = (import.meta.env?.['VITE_SUPABASE_ANON_KEY'] as string | undefined) ?? SB_KEY;
  try {
    const ref    = new URL(base).hostname.split('.')[0] ?? '';
    const stored = localStorage.getItem(`sb-${ref}-auth-token`);
    const jwt    = stored ? ((JSON.parse(stored) as { access_token?: string }).access_token ?? key) : key;
    const res    = await fetch(`${base}/rest/v1/sociedades?select=id_ref,nombre&order=nombre`, {
      headers: { apikey: key, Authorization: `Bearer ${jwt}` },
    });
    if (!res.ok) return [];
    const rows = await res.json() as { id_ref: string; nombre: string }[];
    return rows.map(r => ({ id: r.id_ref, nombre: r.nombre }));
  } catch {
    return [];
  }
}

export function ContabilidadDashboard() {
  const [view, setView]             = useState<ContabilidadView>('dashboard');
  const [isPrivateMode, setPrivate] = useState(false);
  const [sociedades, setSociedades] = useState<{ id: string; nombre: string }[]>([]);
  const [reglas, setReglas]         = useState<ReglaCategorizacion[]>([]);
  const [userEmail, setUserEmail]   = useState<string | null>(null);

  useEffect(() => {
    void getSociedades().then(setSociedades).catch(() => {});
    void getReglas().then(setReglas).catch(() => {});
    void getCurrentUserEmail().then(setUserEmail).catch(() => {});
  }, []);

  const shared = { isPrivateMode, sociedades, reglas, userEmail };

  return (
    <ContabilidadLayout
      selectedView={view}
      isPrivateMode={isPrivateMode}
      onViewChange={setView}
      onTogglePrivacy={() => setPrivate(v => !v)}
    >
      {view === 'dashboard'         && <DashboardContabilidad  {...shared} onNavigate={setView} />}
      {view === 'movimientos'       && <MovimientosBancarios   {...shared} />}
      {view === 'facturas'          && <Facturas               {...shared} />}
      {view === 'facturas_emitidas' && <FacturasEmitidas       {...shared} />}
      {view === 'contactos'         && <Contactos              {...shared} />}
      {view === 'diario'            && <DiarioBorrador         {...shared} />}
      {view === 'reconciliacion'    && <Reconciliacion         {...shared} />}
    </ContabilidadLayout>
  );
}
