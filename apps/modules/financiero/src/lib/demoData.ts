import type { DashboardData } from '@finanzas-geaf/types';

// ──────────────────────────────────────────────────────────────────────────────
// Dataset DEMO ficticio para que el dashboard arranque poblado sin backend.
// Cuando configures Supabase (tablas sociedades / proyectos / kpis_sociedades /
// kpis_proyectos) estos datos se ignoran y se usan los reales.
// Todos los nombres y cifras de este archivo son INVENTADOS.
//
// Estructura de ejemplo: 2 socios personas físicas (Socio 1 / Socio 2) que
// participan en 2 holdings (Matriz A / Matriz B), y estos en varias sociedades.
// ──────────────────────────────────────────────────────────────────────────────

export const DEMO_DASHBOARD_DATA: DashboardData = {
  sociedades: [
    { 'ID-Ref': '1', 'Nombre de la Sociedad': 'Socio 1', '% Matriz A': 0, '% Matriz B': 0, parent_sociedad_id: null },
    { 'ID-Ref': '2', 'Nombre de la Sociedad': 'Socio 2', '% Matriz A': 0, '% Matriz B': 0, parent_sociedad_id: null },
    { 'ID-Ref': 'H-A', 'Nombre de la Sociedad': 'Matriz A, S.L.', CIF: 'A00000001', '% Matriz A': 0, '% Matriz B': 0, parent_sociedad_id: null },
    { 'ID-Ref': 'H-B', 'Nombre de la Sociedad': 'Matriz B, S.L.', CIF: 'B00000002', '% Matriz A': 0, '% Matriz B': 0, parent_sociedad_id: null },
    { 'ID-Ref': 'S-001', 'Nombre de la Sociedad': 'Empresa Demo Holding, S.L.', CIF: 'C00000003', '% Matriz A': 0.5, '% Matriz B': 0.5, parent_sociedad_id: null },
    { 'ID-Ref': 'S-002', 'Nombre de la Sociedad': 'Sociedad Demo 1, S.L.', CIF: 'D00000004', '% Matriz A': 0.25, '% Matriz B': 0.25, parent_sociedad_id: null },
    { 'ID-Ref': 'S-003', 'Nombre de la Sociedad': 'Sociedad Demo 2, S.L.', CIF: 'E00000005', '% Matriz A': 0.2, '% Matriz B': 0, parent_sociedad_id: null },
  ],
  proyectos: [
    { 'ID-Ref': 'P-001', Nombre: 'Proyecto Demo 1', 'Sociedad-Ref': 'S-001', clean_id: 'P-001', clean_nombre: 'Proyecto Demo 1', clean_tenedora: 'S-001' },
    { 'ID-Ref': 'P-002', Nombre: 'Proyecto Demo 2', 'Sociedad-Ref': 'S-002', clean_id: 'P-002', clean_nombre: 'Proyecto Demo 2', clean_tenedora: 'S-002' },
  ],
  finanzas_sociedades: [
    { 'ID-Ref': '1', Nombre: 'Socio 1', 'Caja Disponible': 500000, 'Patrimonio neto': 5000000, 'Activo Total': 5500000, 'Pasivo Total': 500000 },
    { 'ID-Ref': '2', Nombre: 'Socio 2', 'Caja Disponible': 300000, 'Patrimonio neto': 3000000, 'Activo Total': 3300000, 'Pasivo Total': 300000 },
    { 'ID-Ref': 'H-A', Nombre: 'Matriz A, S.L.', 'Caja Disponible': 2000000, 'Deuda Bancaria': 1000000, 'Patrimonio neto': 8000000, 'Activo Total': 11000000, 'Pasivo Total': 3000000 },
    { 'ID-Ref': 'H-B', Nombre: 'Matriz B, S.L.', 'Caja Disponible': 1500000, 'Deuda Bancaria': 800000, 'Patrimonio neto': 6000000, 'Activo Total': 8300000, 'Pasivo Total': 2300000 },
    { 'ID-Ref': 'S-001', Nombre: 'Empresa Demo Holding, S.L.', 'Caja Disponible': 1000000, 'Deuda Bancaria': 5000000, 'Patrimonio neto': 4000000, 'Activo Total': 10000000, 'Pasivo Total': 6000000 },
    { 'ID-Ref': 'S-002', Nombre: 'Sociedad Demo 1, S.L.', 'Caja Disponible': 750000, 'Deuda Bancaria': 2000000, 'Patrimonio neto': 2500000, 'Activo Total': 5250000, 'Pasivo Total': 2750000 },
    { 'ID-Ref': 'S-003', Nombre: 'Sociedad Demo 2, S.L.', 'Caja Disponible': 400000, 'Deuda Bancaria': 1200000, 'Patrimonio neto': 1500000, 'Activo Total': 3100000, 'Pasivo Total': 1600000 },
  ],
  finanzas_proyectos: [
    { 'ID-Ref': 'P-001', Nombre: 'Proyecto Demo 1', 'Sociedad-Ref': 'S-001', 'Capital Expuesto': 6000000, 'Inversión inicial': 8000000, Deuda: 5000000, 'Beneficio Acumulado': 1500000, Valoración: 11500000, 'Margen latente de salida': 3500000, 'Margen Latente %': 0.43, Presupuesto: 10000000 },
    { 'ID-Ref': 'P-002', Nombre: 'Proyecto Demo 2', 'Sociedad-Ref': 'S-002', 'Capital Expuesto': 3000000, 'Inversión inicial': 4000000, Deuda: 2000000, 'Beneficio Acumulado': 800000, Valoración: 5800000, 'Margen latente de salida': 1800000, 'Margen Latente %': 0.44, Presupuesto: 5000000 },
  ],
  fichas: {},
};
