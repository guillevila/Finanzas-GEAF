import { useMemo } from 'react';
import { formatCurrency, parseCurrency } from '@alsari/utils';
import type { DashboardData } from '@alsari/types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

type ProjectViewProps = {
  data: DashboardData;
  projectId: string;
  isPrivateMode: boolean;
};

export function ProjectView({ data, projectId, isPrivateMode }: ProjectViewProps) {
  const project = useMemo(
    () => data.proyectos?.find(p => p?.clean_id === projectId || p?.['ID-Ref'] === projectId),
    [data.proyectos, projectId]
  );

  const projectFinancial = useMemo(
    () => data.finanzas_proyectos?.find(f => f?.['ID-Ref']?.toString().trim() === projectId),
    [data.finanzas_proyectos, projectId]
  );

  if (!project || !projectFinancial) {
    return (
      <div className="flex items-center justify-center py-32 text-zinc-600">
        <p className="text-lg font-black uppercase tracking-widest">Proyecto no encontrado</p>
      </div>
    );
  }

  const inversion = parseCurrency(projectFinancial['Inversión inicial']);
  const capex = parseCurrency(projectFinancial['ReCapex Acumulado']);
  const capitalExpuesto = parseCurrency(projectFinancial['Capital Expuesto'] ?? projectFinancial['Capital expuesto']);
  const valoracion = parseCurrency(projectFinancial['Valoración']);
  const margen = parseCurrency(projectFinancial['Margen latente de salida'] ?? projectFinancial['Margen Latente']);
  const beneficio = parseCurrency(projectFinancial['Beneficio Acumulado']);

  const margenStr = (projectFinancial['Margen latente de salida %']?.toString() ?? projectFinancial['Margen Latente %']?.toString() ?? '0')
    .replace(/[%€\s]/g, '').replace(',', '.');
  let margenPorcentaje = parseFloat(margenStr);
  if (margenPorcentaje > 10000) margenPorcentaje /= 100;
  if (isNaN(margenPorcentaje)) margenPorcentaje = 0;

  const projectName = project?.clean_nombre ?? project?.Nombre ?? project?.['Nombre del proyecto'] ?? 'Sin nombre';
  const projectType = project?.Tipo ?? 'Proyecto';

  const mask = (val: number) => isPrivateMode ? '••••' : formatCurrency(val);

  const chartData = [
    { name: 'Coste', valor: capitalExpuesto, fill: '#3b82f6' },
    { name: 'Valor', valor: valoracion, fill: '#10b981' },
  ];

  const multiplicador = capitalExpuesto > 0 ? valoracion / capitalExpuesto : 0;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">{projectName}</h2>
          <p className="text-zinc-400">ID: {projectId} • {projectType}</p>
        </div>
        <div className={`px-4 py-1 rounded-full text-sm font-medium ${margen >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
          {margen >= 0 ? 'Rentable' : 'En Pérdida'}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md">
          <p className="text-zinc-400 text-sm mb-1">Capital Expuesto</p>
          <p className="text-2xl font-bold text-white">{mask(capitalExpuesto)}</p>
          <div className="mt-2 text-xs text-zinc-500 flex justify-between">
            <span>Inv: {mask(inversion)}</span>
            <span>Capex: {mask(capex)}</span>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md">
          <p className="text-zinc-400 text-sm mb-1">Valoración Actual</p>
          <p className="text-2xl font-bold text-emerald-400">{mask(valoracion)}</p>
          <p className="text-xs text-zinc-500 mt-2">Valor de mercado estimado</p>
        </div>

        <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md">
          <p className="text-zinc-400 text-sm mb-1">Margen Latente</p>
          <p className={`text-2xl font-bold ${margen >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {mask(margen)}
          </p>
          <p className="text-xs text-zinc-500 mt-2">
            Rentabilidad: {isPrivateMode ? '••' : `${margenPorcentaje.toFixed(2)}%`}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-80">
        <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md flex flex-col">
          <h3 className="text-zinc-300 font-medium mb-4">Análisis de Valor</h3>
          <div className="flex-1 w-full">
            {isPrivateMode ? (
              <div className="h-full flex items-center justify-center text-zinc-600 text-sm font-bold">
                Datos ocultos
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                  <XAxis dataKey="name" stroke="#666" />
                  <YAxis stroke="#666" tickFormatter={(val: number) => `${(val / 1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#333', borderRadius: '8px' }}
                    labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                    formatter={(value: number) => [formatCurrency(value), 'Valor']}
                  />
                  <Bar dataKey="valor" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="p-6 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md flex flex-col justify-center items-center">
          <div className="text-center">
            <p className="text-zinc-400 mb-2">Rentabilidad s/Capital</p>
            <div className={`text-5xl font-bold ${isPrivateMode ? 'blur-sm select-none' : ''} ${margenPorcentaje >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
              {margenPorcentaje > 0 ? '+' : ''}{margenPorcentaje.toFixed(2)}%
            </div>
            <p className="text-sm text-zinc-500 mt-4">
              Multiplicador: {isPrivateMode ? '••' : `x${multiplicador.toFixed(2)}`}
            </p>
            <div className="mt-6 w-full max-w-xs">
              <div className="h-3 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${margenPorcentaje >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                  style={{ width: `${Math.min(Math.abs(margenPorcentaje), 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md">
          <p className="text-zinc-400 text-xs mb-1">Inversión Inicial</p>
          <p className="text-lg font-bold text-white font-mono">{mask(inversion)}</p>
        </div>
        <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md">
          <p className="text-zinc-400 text-xs mb-1">ReCapex Acumulado</p>
          <p className="text-lg font-bold text-blue-400 font-mono">{mask(capex)}</p>
        </div>
        <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md">
          <p className="text-zinc-400 text-xs mb-1">Beneficio Acumulado</p>
          <p className={`text-lg font-bold font-mono ${beneficio >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {mask(beneficio)}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md">
          <p className="text-zinc-400 text-xs mb-1">ROI Potencial</p>
          <p className={`text-lg font-bold font-mono ${margenPorcentaje >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {isPrivateMode ? '••' : `${margenPorcentaje > 0 ? '+' : ''}${margenPorcentaje.toFixed(2)}%`}
          </p>
        </div>
      </div>
    </div>
  );
}
