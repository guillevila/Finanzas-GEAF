import { useMemo } from 'react';
import { KPICard } from '@alsari/ui';
import { formatCurrency, parseCurrency } from '@alsari/utils';
import { Wallet, Landmark, Briefcase, Scale, Banknote, BookOpen } from 'lucide-react';
import type { DashboardData, SocietyOption } from '@alsari/types';
import { Contabilidad } from './Contabilidad';
import { NAVSection } from './NAVSection';

type OverviewProps = {
  data: DashboardData;
  selectedSociety: SocietyOption;
  isPrivateMode: boolean;
};

export function Overview({ data, selectedSociety, isPrivateMode }: OverviewProps) {
  const kpis = useMemo(() => {
    if (!data.finanzas_sociedades) return null;

    if (selectedSociety.idRef === null) {
      const total = data.finanzas_sociedades.reduce((acc, soc) => ({
        caja: acc.caja + parseCurrency(soc['Caja Disponible']),
        deudaBancaria: acc.deudaBancaria + parseCurrency(soc['Deuda Bancaria']),
        deudaBancariaLP: acc.deudaBancariaLP + parseCurrency(soc['Deuda Bancaria L/P']),
        deudaBancariaCP: acc.deudaBancariaCP + parseCurrency(soc['Deuda Bancaria C/P']),
        deudaSocios: acc.deudaSocios + parseCurrency(soc['Deuda de socios']),
        fondoManiobra: acc.fondoManiobra + parseCurrency(soc['Fondo de maniobra']),
        activoCorriente: acc.activoCorriente + parseCurrency(soc['Activo Corriente']),
        pasivoCorriente: acc.pasivoCorriente + parseCurrency(soc['Pasivo Corriente']),
        patrimonioNeto: acc.patrimonioNeto + parseCurrency(soc['Patrimonio neto']),
        activoTotal: acc.activoTotal + parseCurrency(soc['Activo Total']),
        pasivoTotal: acc.pasivoTotal + parseCurrency(soc['Pasivo Total']),
      }), {
        caja: 0, deudaBancaria: 0, deudaBancariaLP: 0, deudaBancariaCP: 0,
        deudaSocios: 0, fondoManiobra: 0, activoCorriente: 0, pasivoCorriente: 0,
        patrimonioNeto: 0, activoTotal: 0, pasivoTotal: 0,
      });
      return { propio: total, consolidated: total, isHolding: false };
    }

    const societyFinancial = data.finanzas_sociedades.find(s =>
      s['ID-Ref'] === selectedSociety.idRef || s.Nombre === selectedSociety.nombre
    );
    if (!societyFinancial) return null;

    const propio = {
      caja: parseCurrency(societyFinancial['Caja Disponible']),
      deudaBancaria: parseCurrency(societyFinancial['Deuda Bancaria']),
      deudaBancariaLP: parseCurrency(societyFinancial['Deuda Bancaria L/P']),
      deudaBancariaCP: parseCurrency(societyFinancial['Deuda Bancaria C/P']),
      deudaSocios: parseCurrency(societyFinancial['Deuda de socios']),
      fondoManiobra: parseCurrency(societyFinancial['Fondo de maniobra']),
      activoCorriente: parseCurrency(societyFinancial['Activo Corriente']),
      pasivoCorriente: parseCurrency(societyFinancial['Pasivo Corriente']),
      patrimonioNeto: parseCurrency(societyFinancial['Patrimonio neto']),
      activoTotal: parseCurrency(societyFinancial['Activo Total']),
      pasivoTotal: parseCurrency(societyFinancial['Pasivo Total']),
    };

    const isHolding = selectedSociety.idRef === 'S-001' || selectedSociety.idRef === 'S-002';

    if (isHolding) {
      const weightCol = selectedSociety.idRef === 'S-001' ? '% Pavier' : '% Armia';
      const consolidated = data.sociedades?.reduce((acc, soc) => {
        if (soc['ID-Ref'] === selectedSociety.idRef) return acc;
        const weight = parseCurrency(soc[weightCol]) / 100;
        if (weight <= 0) return acc;
        const filialFinancial = data.finanzas_sociedades.find(f =>
          f['ID-Ref'] === soc['ID-Ref'] || f.Nombre === soc['Nombre de la Sociedad']
        );
        if (!filialFinancial) return acc;
        return {
          caja: acc.caja + parseCurrency(filialFinancial['Caja Disponible']) * weight,
          deudaBancaria: acc.deudaBancaria + parseCurrency(filialFinancial['Deuda Bancaria']) * weight,
          deudaBancariaLP: acc.deudaBancariaLP + parseCurrency(filialFinancial['Deuda Bancaria L/P']) * weight,
          deudaBancariaCP: acc.deudaBancariaCP + parseCurrency(filialFinancial['Deuda Bancaria C/P']) * weight,
          deudaSocios: acc.deudaSocios + parseCurrency(filialFinancial['Deuda de socios']) * weight,
          fondoManiobra: acc.fondoManiobra + parseCurrency(filialFinancial['Fondo de maniobra']) * weight,
          activoCorriente: acc.activoCorriente + parseCurrency(filialFinancial['Activo Corriente']) * weight,
          pasivoCorriente: acc.pasivoCorriente + parseCurrency(filialFinancial['Pasivo Corriente']) * weight,
          patrimonioNeto: acc.patrimonioNeto + parseCurrency(filialFinancial['Patrimonio neto']) * weight,
          activoTotal: acc.activoTotal + parseCurrency(filialFinancial['Activo Total']) * weight,
          pasivoTotal: acc.pasivoTotal + parseCurrency(filialFinancial['Pasivo Total']) * weight,
        };
      }, { ...propio }) ?? propio;
      return { propio, consolidated, isHolding: true };
    }

    return { propio, consolidated: propio, isHolding: false };
  }, [data, selectedSociety]);

  const mask = (val: number) => isPrivateMode ? '••••' : formatCurrency(val);

  if (!kpis) {
    return (
      <div className="space-y-12">
        <NAVSection data={data} selectedSociety={selectedSociety} isPrivateMode={isPrivateMode} />
        <div className="text-center py-12 text-zinc-600">
          <p className="text-sm font-bold">Sin datos contables · {selectedSociety.nombre}</p>
          <p className="text-xs mt-1">Sube el libro mayor desde Datos Maestros para ver el balance.</p>
        </div>
      </div>
    );
  }

  const { propio, consolidated, isHolding } = kpis;

  const primaryVal = (propioVal: number, consolidatedVal: number) =>
    mask(isHolding ? propioVal : consolidatedVal);

  const secondaryVal = (consolidatedVal: number) =>
    isHolding ? mask(consolidatedVal) : undefined;

  return (
    <div className="space-y-12">
      <NAVSection data={data} selectedSociety={selectedSociety} isPrivateMode={isPrivateMode} />

      <div className="space-y-6">
        <h2 className="text-2xl font-black text-white uppercase tracking-tight flex items-center gap-3">
          <BookOpen className="text-blue-400" size={24} />
          Balance Contable
        </h2>
        <p className="text-xs text-zinc-500 -mt-4 font-medium">
          Posición de liquidez y deuda a valor contable ·{' '}
          {isHolding ? 'Propio + consolidado ponderado' : selectedSociety.nombre}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
        <KPICard
          title="Caja Disponible"
          value={primaryVal(propio.caja, consolidated.caja)}
          secondaryValue={secondaryVal(consolidated.caja)}
          secondaryTitle="Consolidado"
          icon={Wallet}
          color="emerald"
          tooltip="Saldos bancarios y liquidez inmediata operativa."
        />

        <KPICard
          title="Deuda Bancaria"
          value={primaryVal(propio.deudaBancaria, consolidated.deudaBancaria)}
          secondaryValue={secondaryVal(consolidated.deudaBancaria)}
          secondaryTitle="Consolidado"
          icon={Landmark}
          color="rose"
          tooltip={
            <div className="space-y-2 text-left">
              <div className="flex justify-between items-center gap-4">
                <span className="text-zinc-400">Largo Plazo (L/P):</span>
                <span className="text-white font-black">{mask(isHolding ? propio.deudaBancariaLP : consolidated.deudaBancariaLP)}</span>
              </div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-zinc-400">Corto Plazo (C/P):</span>
                <span className="text-white font-black">{mask(isHolding ? propio.deudaBancariaCP : consolidated.deudaBancariaCP)}</span>
              </div>
              {isHolding && (
                <>
                  <div className="border-t border-white/10 my-2" />
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-zinc-400">Consolidado L/P:</span>
                    <span className="text-blue-400 font-black">{mask(consolidated.deudaBancariaLP)}</span>
                  </div>
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-zinc-400">Consolidado C/P:</span>
                    <span className="text-blue-400 font-black">{mask(consolidated.deudaBancariaCP)}</span>
                  </div>
                </>
              )}
            </div>
          }
        />

        <KPICard
          title="Deuda Socios"
          value={primaryVal(propio.deudaSocios, consolidated.deudaSocios)}
          secondaryValue={secondaryVal(consolidated.deudaSocios)}
          secondaryTitle="Consolidado"
          icon={Briefcase}
          color="amber"
        />

        <KPICard
          title="Fondo de Maniobra"
          value={primaryVal(propio.fondoManiobra, consolidated.fondoManiobra)}
          secondaryValue={secondaryVal(consolidated.fondoManiobra)}
          secondaryTitle="Consolidado"
          icon={Scale}
          color="blue"
          tooltip={
            <div className="space-y-2 text-left">
              <div className="flex justify-between items-center gap-4">
                <span className="text-zinc-400">Activo Corriente:</span>
                <span className="text-white font-black">{mask(isHolding ? propio.activoCorriente : consolidated.activoCorriente)}</span>
              </div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-zinc-400">Pasivo Corriente:</span>
                <span className="text-white font-black">{mask(isHolding ? propio.pasivoCorriente : consolidated.pasivoCorriente)}</span>
              </div>
              {isHolding && (
                <>
                  <div className="border-t border-white/10 my-2" />
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-zinc-400">Consolidado Activo:</span>
                    <span className="text-blue-400 font-black">{mask(consolidated.activoCorriente)}</span>
                  </div>
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-zinc-400">Consolidado Pasivo:</span>
                    <span className="text-blue-400 font-black">{mask(consolidated.pasivoCorriente)}</span>
                  </div>
                </>
              )}
            </div>
          }
        />

        <KPICard
          title="Patrimonio Neto"
          value={primaryVal(propio.patrimonioNeto, consolidated.patrimonioNeto)}
          secondaryValue={secondaryVal(consolidated.patrimonioNeto)}
          secondaryTitle="Consolidado"
          icon={Banknote}
          color="blue"
          tooltip={
            <div className="space-y-2 text-left">
              <div className="flex justify-between items-center gap-4">
                <span className="text-zinc-400">Activo Total:</span>
                <span className="text-white font-black">{mask(isHolding ? propio.activoTotal : consolidated.activoTotal)}</span>
              </div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-zinc-400">Pasivo Total:</span>
                <span className="text-white font-black">{mask(isHolding ? propio.pasivoTotal : consolidated.pasivoTotal)}</span>
              </div>
              {isHolding && (
                <>
                  <div className="border-t border-white/10 my-2" />
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-zinc-400">Consolidado Activo:</span>
                    <span className="text-blue-400 font-black">{mask(consolidated.activoTotal)}</span>
                  </div>
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-zinc-400">Consolidado Pasivo:</span>
                    <span className="text-blue-400 font-black">{mask(consolidated.pasivoTotal)}</span>
                  </div>
                </>
              )}
            </div>
          }
        />
      </div>

      {selectedSociety.idRef && data.proyectos && (() => {
        const societyProjects = data.proyectos.filter(p =>
          p?.clean_tenedora === selectedSociety.idRef
        );
        if (societyProjects.length === 0) return null;

        return (
          <div className="space-y-6 mt-12">
            <div>
              <h3 className="text-2xl font-black text-white uppercase tracking-tight flex items-center gap-3">
                <Briefcase className="text-blue-500" size={24} />
                Cartera de Proyectos
              </h3>
              <p className="text-xs text-zinc-500 mt-1 font-medium">
                Proyectos participados por {selectedSociety.nombre}
              </p>
            </div>

            <div className="glass-panel overflow-hidden rounded-[2rem] border border-white/5 shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white/[0.02] border-b border-white/5">
                      <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Proyecto</th>
                      <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest text-right">Capital Expuesto</th>
                      <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest text-right">Valoración Actual</th>
                      <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-widest text-right">Margen %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.02]">
                    {societyProjects.map((project, idx) => {
                      const projectId = project?.clean_id ?? project?.['ID-Ref'];
                      const projectName = project?.clean_nombre ?? project?.Nombre ?? project?.['Nombre del proyecto'];
                      const projectFinancial = data.finanzas_proyectos?.find(f =>
                        f?.['ID-Ref']?.toString().trim() === projectId
                      );
                      const capitalExpuesto = parseCurrency(projectFinancial?.['Capital Expuesto'] ?? projectFinancial?.['Capital expuesto']);
                      const valoracion = parseCurrency(projectFinancial?.['Valoración']);
                      const margenStr = (projectFinancial?.['Margen latente de salida %']?.toString() ?? projectFinancial?.['Margen Latente %']?.toString() ?? '0')
                        .replace(/[%€\s]/g, '').replace(',', '.');
                      let margenPct = parseFloat(margenStr);
                      if (margenPct > 1000) margenPct /= 100;
                      if (isNaN(margenPct)) margenPct = 0;
                      const margenColor = margenPct > 0 ? 'text-emerald-400' : margenPct < 0 ? 'text-rose-400' : 'text-zinc-400';

                      return (
                        <tr key={idx} className="group hover:bg-white/[0.01] transition-colors">
                          <td className="px-8 py-5 text-sm text-white font-bold group-hover:text-blue-400 transition-colors">
                            {projectName}
                          </td>
                          <td className={`px-8 py-5 text-right font-mono text-sm text-zinc-300 ${isPrivateMode ? 'blur-sm select-none' : ''}`}>
                            {formatCurrency(capitalExpuesto)}
                          </td>
                          <td className={`px-8 py-5 text-right font-mono text-sm text-white font-bold ${isPrivateMode ? 'blur-sm select-none' : ''}`}>
                            {formatCurrency(valoracion)}
                          </td>
                          <td className={`px-8 py-5 text-right font-mono text-sm font-black ${margenColor} ${isPrivateMode ? 'blur-sm select-none' : ''}`}>
                            {margenPct > 0 ? '+' : ''}{margenPct.toFixed(2)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {data.fichas && (
        <div className="mt-12">
          <h2 className="text-2xl font-black text-white mb-6 uppercase tracking-tight">
            Contabilidad
          </h2>
          <Contabilidad
            fichas={data.fichas}
            selectedEntityName={selectedSociety.nombre}
            isPrivateMode={isPrivateMode}
          />
        </div>
      )}
    </div>
  );
}
