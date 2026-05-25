'use client';
import dynamic from 'next/dynamic';

const PresupuestosDashboard = dynamic(
  () => import('@alsari/presupuestos').then(m => ({ default: m.PresupuestosDashboard })),
  { ssr: false },
);

export function PresupuestosClient() {
  return <PresupuestosDashboard />;
}
