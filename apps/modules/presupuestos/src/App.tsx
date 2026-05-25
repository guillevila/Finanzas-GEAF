/// <reference types="vite/client" />
import { useState } from 'react';
import { PresupuestosLayout } from './components/PresupuestosLayout';
import type { PresupuestosView } from './components/PresupuestosSidebar';
import { DashboardPresupuestos } from './components/views/DashboardPresupuestos';
import { CalendarioPagos }       from './components/views/CalendarioPagos';
import { ListaPresupuestos }     from './components/views/ListaPresupuestos';
import { DetallePresupuesto }    from './components/views/DetallePresupuesto';
import { NuevoPresupuesto }      from './components/views/NuevoPresupuesto';

export function PresupuestosDashboard() {
  const [view, setView]                     = useState<PresupuestosView>('dashboard');
  const [isPrivateMode, setPrivate]         = useState(false);
  const [selectedId, setSelectedId]         = useState<string | null>(null);

  function handleSelectPresupuesto(id: string) {
    setSelectedId(id);
    setView('lista'); // la vista lista muestra el detalle cuando hay selectedId
  }

  function handleViewChange(v: PresupuestosView) {
    if (v !== 'lista') setSelectedId(null);
    setView(v);
  }

  return (
    <PresupuestosLayout
      selectedView={view}
      isPrivateMode={isPrivateMode}
      onViewChange={handleViewChange}
      onTogglePrivacy={() => setPrivate(v => !v)}
    >
      {view === 'dashboard' && (
        <DashboardPresupuestos
          isPrivateMode={isPrivateMode}
          onNavigate={handleViewChange}
          onSelectPresupuesto={handleSelectPresupuesto}
        />
      )}
      {view === 'calendario' && (
        <CalendarioPagos isPrivateMode={isPrivateMode} />
      )}
      {view === 'lista' && !selectedId && (
        <ListaPresupuestos
          isPrivateMode={isPrivateMode}
          onNavigate={handleViewChange}
          onSelectPresupuesto={id => setSelectedId(id)}
        />
      )}
      {view === 'lista' && selectedId && (
        <DetallePresupuesto
          presupuestoId={selectedId}
          isPrivateMode={isPrivateMode}
          onBack={() => setSelectedId(null)}
        />
      )}
      {view === 'nuevo' && (
        <NuevoPresupuesto
          onCreated={(id) => { setSelectedId(id); setView('lista'); }}
          onNavigate={handleViewChange}
        />
      )}
    </PresupuestosLayout>
  );
}
