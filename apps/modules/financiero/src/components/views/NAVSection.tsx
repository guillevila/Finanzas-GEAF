import { useMemo } from 'react';
import { TrendingUp, TrendingDown, Scale, BarChart3, PieChart } from 'lucide-react';
import { KPICard } from '@alsari/ui';
import { formatCurrency, parseCurrency } from '@alsari/utils';
import type { DashboardData, SocietyOption } from '@alsari/types';

type Props = {
  data: DashboardData;
  selectedSociety: SocietyOption;
  isPrivateMode: boolean;
};

type ProjectEntry = {
  id: string;
  nombre: string;
  sociedadNombre: string;
  valoracion: number;
  capitalExpuesto: number;
  margenPct: number;
  pctEfectivo: number;
};

// Handles both DB formats: 0–1 fraction (e.g. 0.70) and 0–100 percentage (e.g. 70)
function normPct(val: number): number {
  return val > 1 ? val / 100 : val;
}

export function NAVSection({ data, selectedSociety, isPrivateMode }: Props) {
  const nav = useMemo(() => {
    if (!data.proyectos?.length || !data.finanzas_proyectos?.length) return null;

    const isGroup = selectedSociety.idRef === null;
    const isHolding = selectedSociety.idRef === 'S-001' || selectedSociety.idRef === 'S-002';
    const weightCol = selectedSociety.idRef === 'S-002' ? '% Armia' : '% Pavier';

    const entries: ProjectEntry[] = [];

    for (const project of data.proyectos) {
      const projectId = project?.clean_id ?? project?.['ID-Ref']?.toString().trim() ?? '';
      const projectNombre = project?.clean_nombre ?? project?.Nombre ?? '';
      const tenedoraId = project?.clean_tenedora ?? project?.['Sociedad-Ref'] ?? '';

      if (!isGroup && !isHolding && tenedoraId !== selectedSociety.idRef) continue;

      const fin = data.finanzas_proyectos.find(f =>
        f?.['ID-Ref']?.toString().trim() === projectId
      );
      if (!fin) continue;

      const valoracion = parseCurrency(fin['Valoración']);
      const capitalExpuesto = parseCurrency(fin['Capital Expuesto']);
      if (valoracion === 0 && capitalExpuesto === 0) continue;

      let pctEfectivo = 1.0;
      let sociedadNombre = '';

      if (isGroup || isHolding) {
        const soc = data.sociedades?.find(s => s['ID-Ref'] === tenedoraId);
        sociedadNombre = soc?.['Nombre de la Sociedad'] ?? tenedoraId;
        if (isHolding) {
          pctEfectivo = normPct(parseCurrency(soc?.[weightCol] ?? 0));
          if (pctEfectivo <= 0) continue;
        }
      }

      const margenPct = capitalExpuesto > 0
        ? ((valoracion - capitalExpuesto) / capitalExpuesto) * 100
        : 0;

      entries.push({
        id: projectId,
        nombre: projectNombre,
        sociedadNombre,
        valoracion,
        capitalExpuesto,
        margenPct,
        pctEfectivo,
      });
    }

    if (entries.length === 0) return null;

    // For holdings: weights are applied; for group/society: pctEfectivo = 1
    const totalValoracionEfectiva = entries.reduce((s, e) => s + e.valoracion * e.pctEfectivo, 0);
    const totalValoracionBruta = entries.reduce((s, e) => s + e.valoracion, 0);
    const totalCapitalEfectivo = entries.reduce((s, e) => s + e.capitalExpuesto * e.pctEfectivo, 0);
    const totalCapitalBruto = entries.reduce((s, e) => s + e.capitalExpuesto, 0);
    const plusvalia = totalValoracionEfectiva - totalCapitalEfectivo;
    const margenTotal = totalCapitalEfectivo > 0 ? (plusvalia / totalCapitalEfectivo) * 100 : 0;

    // Weighted bank debt across relevant societies
    const totalDeuda = data.finanzas_sociedades?.reduce((sum, fin) => {
      const socId = fin['ID-Ref'] as string | undefined;
      const deuda = parseCurrency(fin['Deuda Bancaria']);
      if (isGroup) return sum + deuda;
      if (isHolding) {
        const soc = data.sociedades?.find(s => s['ID-Ref'] === socId);
        const pct = normPct(parseCurrency(soc?.[weightCol] ?? 0));
        return sum + deuda * pct;
      }
      if (socId === selectedSociety.idRef) return sum + deuda;
      return sum;
    }, 0) ?? 0;

    const navNeto = totalValoracionEfectiva - totalDeuda;

    return {
      entries: [...entries].sort((a, b) => b.valoracion * b.pctEfectivo - a.valoracion * a.pctEfectivo),
      totalValoracionEfectiva,
      totalValoracionBruta,
      totalCapitalEfectivo,
      totalCapitalBruto,
      plusvalia,
      margenTotal,
      totalDeuda,
      navNeto,
      isHolding,
      isGroup,
    };
  }, [data, selectedSociety]);

  if (!nav) return null;

  const mask = (val: number) => isPrivateMode ? '••••' : formatCurrency(val);
  const {
    entries, totalValoracionEfectiva, totalValoracionBruta,
    totalCapitalEfectivo, totalCapitalBruto,
    plusvalia, margenTotal, totalDeuda, navNeto,
    isHolding, isGroup,
  } = nav;

  const showSociety = isGroup || isHolding;
  const showPct = isHolding;

  const footerColSpan = 1 + (showSociety ? 1 : 0) + (showPct ? 1 : 0);

  const label = isGroup
    ? 'Grupo Alsari Capital completo'
    : isHolding
    ? `Cartera ${selectedSociety.nombre} — participación efectiva`
    : selectedSociety.nombre;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-black text-white uppercase tracking-tight flex items-center gap-3">
          <PieChart className="text-violet-400" size={24} />
          Valor Neto de Activos (NAV)
        </h2>
        <p className="text-xs text-zinc-500 mt-1 font-medium">
          Valoración a mercado actual · {label}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <KPICard
          title={isHolding ? 'Valor de Cartera Efectivo' : 'Valor de Cartera'}
          value={mask(totalValoracionEfectiva)}
          icon={BarChart3}
          color="violet"
          tooltip={
            isHolding
              ? `Suma de valoraciones de mercado ponderadas por % de participación efectiva. Bruto 100%: ${formatCurrency(totalValoracionBruta)}`
              : 'Suma de valoraciones de mercado actuales. No incluye precio de compra original.'
          }
        />
        <KPICard
          title="Capital Desplegado"
          value={mask(totalCapitalEfectivo)}
          icon={BarChart3}
          color="blue"
          tooltip={
            isHolding
              ? `Capital invertido ponderado por participación. Bruto 100%: ${formatCurrency(totalCapitalBruto)}`
              : 'Capital total invertido: inversión inicial + re-inversiones (ReCapex).'
          }
        />
        <KPICard
          title={plusvalia >= 0 ? 'Plusvalía Latente' : 'Minusvalía Latente'}
          value={mask(Math.abs(plusvalia))}
          secondaryValue={`${plusvalia >= 0 ? '+' : ''}${margenTotal.toFixed(1)}%`}
          secondaryTitle="sobre capital"
          icon={plusvalia >= 0 ? TrendingUp : TrendingDown}
          color={plusvalia >= 0 ? 'emerald' : 'rose'}
          tooltip="Diferencia entre valor de mercado actual y capital invertido. No realizada hasta la venta."
        />
        <KPICard
          title="NAV Neto de Deuda"
          value={mask(navNeto)}
          icon={Scale}
          color={navNeto >= 0 ? 'emerald' : 'rose'}
          tooltip={`Valor de cartera (${isPrivateMode ? '••••' : formatCurrency(totalValoracionEfectiva)}) menos deuda bancaria (${isPrivateMode ? '••••' : formatCurrency(totalDeuda)}). Patrimonio neto a mercado.`}
        />
      </div>

      <div className="glass-panel overflow-hidden rounded-[2rem] border border-white/5 shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/[0.02] border-b border-white/5">
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Proyecto</th>
                {showSociety && (
                  <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Sociedad</th>
                )}
                {showPct && (
                  <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest text-center">Part.</th>
                )}
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest text-right">Capital</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest text-right">Valoración</th>
                {isHolding && (
                  <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest text-right">Val. Efectiva</th>
                )}
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest text-right">Margen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.02]">
              {entries.map((e) => {
                const mc = e.margenPct > 0
                  ? 'text-emerald-400'
                  : e.margenPct < 0
                  ? 'text-rose-400'
                  : 'text-zinc-400';
                return (
                  <tr key={e.id} className="group hover:bg-white/[0.01] transition-colors">
                    <td className="px-8 py-5 text-sm text-white font-bold group-hover:text-violet-400 transition-colors">
                      {e.nombre}
                    </td>
                    {showSociety && (
                      <td className="px-8 py-5 text-xs text-zinc-500 font-medium">
                        {e.sociedadNombre}
                      </td>
                    )}
                    {showPct && (
                      <td className="px-8 py-5 text-center">
                        <span className="px-2 py-1 rounded-md bg-violet-500/10 border border-violet-500/20 text-violet-400 text-xs font-black">
                          {(e.pctEfectivo * 100).toFixed(0)}%
                        </span>
                      </td>
                    )}
                    <td className={`px-8 py-5 text-right font-mono text-sm text-zinc-400 ${isPrivateMode ? 'blur-sm select-none' : ''}`}>
                      {formatCurrency(e.capitalExpuesto)}
                    </td>
                    <td className={`px-8 py-5 text-right font-mono text-sm text-white font-bold ${isPrivateMode ? 'blur-sm select-none' : ''}`}>
                      {formatCurrency(e.valoracion)}
                    </td>
                    {isHolding && (
                      <td className={`px-8 py-5 text-right font-mono text-sm text-violet-300 font-bold ${isPrivateMode ? 'blur-sm select-none' : ''}`}>
                        {formatCurrency(e.valoracion * e.pctEfectivo)}
                      </td>
                    )}
                    <td className={`px-8 py-5 text-right font-mono text-sm font-black ${mc} ${isPrivateMode ? 'blur-sm select-none' : ''}`}>
                      {e.margenPct > 0 ? '+' : ''}{e.margenPct.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-white/10 bg-white/[0.02]">
                <td
                  className="px-8 py-5 text-xs font-black text-zinc-400 uppercase tracking-widest"
                  colSpan={footerColSpan}
                >
                  TOTAL
                </td>
                <td className={`px-8 py-5 text-right font-mono text-sm text-zinc-300 font-black ${isPrivateMode ? 'blur-sm select-none' : ''}`}>
                  {mask(totalCapitalBruto)}
                </td>
                <td className={`px-8 py-5 text-right font-mono text-sm text-white font-black ${isPrivateMode ? 'blur-sm select-none' : ''}`}>
                  {mask(totalValoracionBruta)}
                </td>
                {isHolding && (
                  <td className={`px-8 py-5 text-right font-mono text-sm text-violet-300 font-black ${isPrivateMode ? 'blur-sm select-none' : ''}`}>
                    {mask(totalValoracionEfectiva)}
                  </td>
                )}
                <td className={`px-8 py-5 text-right font-mono text-sm font-black ${margenTotal >= 0 ? 'text-emerald-400' : 'text-rose-400'} ${isPrivateMode ? 'blur-sm select-none' : ''}`}>
                  {margenTotal > 0 ? '+' : ''}{margenTotal.toFixed(1)}%
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {totalDeuda > 0 && (
        <p className="text-xs text-zinc-600 text-right">
          Deuda financiera:{' '}
          <span className={`font-bold text-zinc-400 ${isPrivateMode ? 'blur-sm' : ''}`}>
            {formatCurrency(totalDeuda)}
          </span>
          {' '}· NAV neto:{' '}
          <span className={`font-bold ${navNeto >= 0 ? 'text-emerald-400' : 'text-rose-400'} ${isPrivateMode ? 'blur-sm' : ''}`}>
            {formatCurrency(navNeto)}
          </span>
        </p>
      )}
    </div>
  );
}
