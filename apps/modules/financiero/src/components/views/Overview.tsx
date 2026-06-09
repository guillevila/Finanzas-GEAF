import { useMemo } from 'react';
import { KPICard } from '@alsari/ui';
import { formatCurrency, parseCurrency } from '@alsari/utils';
import { Wallet, Landmark, Briefcase, Scale, Banknote, BookOpen, Table2 } from 'lucide-react';
import type { DashboardData, SocietyOption } from '@alsari/types';
import { NAVSection } from './NAVSection';
import { BssSaldosSection } from './BssSaldosSection';

type OverviewProps = {
  data: DashboardData;
  selectedSociety: SocietyOption;
  isPrivateMode: boolean;
};

type SocietyBreakdown = { nombre: string; valor: number }[];

function BreakdownTooltip({ label, items, mask }: {
  label: string;
  items: SocietyBreakdown;
  mask: (n: number) => string;
}) {
  const sorted = [...items].filter(i => i.valor !== 0).sort((a, b) => Math.abs(b.valor) - Math.abs(a.valor));
  if (!sorted.length) return <span>{label} — sin datos</span>;
  return (
    <div className="space-y-1.5 text-left min-w-[200px]">
      <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-2">{label} por sociedad</p>
      {sorted.map(({ nombre, valor }) => (
        <div key={nombre} className="flex items-center justify-between gap-3">
          <span className="text-zinc-400 text-[11px] truncate max-w-[120px]">{nombre}</span>
          <span className="text-white font-black text-[11px] shrink-0">{mask(valor)}</span>
        </div>
      ))}
    </div>
  );
}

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
      const breakdown = (data.finanzas_sociedades ?? []).map(soc => ({
        nombre:         (soc.Nombre as string) ?? (soc['ID-Ref'] as string) ?? '—',
        caja:           parseCurrency(soc['Caja Disponible']),
        deudaBancaria:  parseCurrency(soc['Deuda Bancaria']),
        deudaSocios:    parseCurrency(soc['Deuda de socios']),
        fondoManiobra:  parseCurrency(soc['Fondo de maniobra']),
        patrimonioNeto: parseCurrency(soc['Patrimonio neto']),
      }));
      return { propio: total, consolidated: total, isHolding: false, breakdown };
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
      return { propio, consolidated, isHolding: true, breakdown: null };
    }

    // Desglose por sociedad para la vista consolidada
    const breakdown = selectedSociety.idRef === null
      ? (data.finanzas_sociedades ?? []).map(soc => {
          const nombre = soc.Nombre as string ?? soc['ID-Ref'] as string ?? '—';
          return {
            nombre,
            caja:           parseCurrency(soc['Caja Disponible']),
            deudaBancaria:  parseCurrency(soc['Deuda Bancaria']),
            deudaSocios:    parseCurrency(soc['Deuda de socios']),
            fondoManiobra:  parseCurrency(soc['Fondo de maniobra']),
            patrimonioNeto: parseCurrency(soc['Patrimonio neto']),
          };
        })
      : null;

    return { propio, consolidated: propio, isHolding: false, breakdown };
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

  const { propio, consolidated, isHolding, breakdown } = kpis;

  const bdTooltip = (label: string, field: 'caja' | 'deudaBancaria' | 'deudaSocios' | 'fondoManiobra' | 'patrimonioNeto') =>
    breakdown
      ? <BreakdownTooltip label={label} items={breakdown.map(b => ({ nombre: b.nombre, valor: b[field] }))} mask={mask} />
      : undefined;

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
          tooltip={bdTooltip('Caja disponible', 'caja') ?? 'Saldos bancarios y liquidez inmediata operativa.'}
        />

        <KPICard
          title="Deuda Bancaria"
          value={primaryVal(propio.deudaBancaria, consolidated.deudaBancaria)}
          secondaryValue={secondaryVal(consolidated.deudaBancaria)}
          secondaryTitle="Consolidado"
          icon={Landmark}
          color="rose"
          tooltip={bdTooltip('Deuda bancaria', 'deudaBancaria') ?? (
            <div className="space-y-2 text-left">
              <div className="flex justify-between items-center gap-4">
                <span className="text-zinc-400">Largo Plazo (L/P):</span>
                <span className="text-white font-black">{mask(isHolding ? propio.deudaBancariaLP : consolidated.deudaBancariaLP)}</span>
              </div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-zinc-400">Corto Plazo (C/P):</span>
                <span className="text-white font-black">{mask(isHolding ? propio.deudaBancariaCP : consolidated.deudaBancariaCP)}</span>
              </div>
            </div>
          )}
        />

        <KPICard
          title="Deuda Socios"
          value={primaryVal(propio.deudaSocios, consolidated.deudaSocios)}
          secondaryValue={secondaryVal(consolidated.deudaSocios)}
          secondaryTitle="Consolidado"
          icon={Briefcase}
          color="amber"
          tooltip={bdTooltip('Deuda socios', 'deudaSocios') ?? 'Préstamos de socios y cuentas corrientes con socios.'}
        />

        <KPICard
          title="Fondo de Maniobra"
          value={primaryVal(propio.fondoManiobra, consolidated.fondoManiobra)}
          secondaryValue={secondaryVal(consolidated.fondoManiobra)}
          secondaryTitle="Consolidado"
          icon={Scale}
          color="blue"
          tooltip={bdTooltip('Fondo de maniobra', 'fondoManiobra') ?? (
            <div className="space-y-2 text-left">
              <div className="flex justify-between items-center gap-4">
                <span className="text-zinc-400">Activo Corriente:</span>
                <span className="text-white font-black">{mask(isHolding ? propio.activoCorriente : consolidated.activoCorriente)}</span>
              </div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-zinc-400">Pasivo Corriente:</span>
                <span className="text-white font-black">{mask(isHolding ? propio.pasivoCorriente : consolidated.pasivoCorriente)}</span>
              </div>
            </div>
          )}
        />

        <KPICard
          title="Patrimonio Neto"
          value={primaryVal(propio.patrimonioNeto, consolidated.patrimonioNeto)}
          secondaryValue={secondaryVal(consolidated.patrimonioNeto)}
          secondaryTitle="Consolidado"
          icon={Banknote}
          color="blue"
          tooltip={bdTooltip('Patrimonio neto', 'patrimonioNeto') ?? (
            <div className="space-y-2 text-left">
              <div className="flex justify-between items-center gap-4">
                <span className="text-zinc-400">Activo Total:</span>
                <span className="text-white font-black">{mask(isHolding ? propio.activoTotal : consolidated.activoTotal)}</span>
              </div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-zinc-400">Pasivo Total:</span>
                <span className="text-white font-black">{mask(isHolding ? propio.pasivoTotal : consolidated.pasivoTotal)}</span>
              </div>
            </div>
          )}
        />
      </div>

      {/* ── Sumas y Saldos ─────────────────────────────────────────────── */}
      {selectedSociety.idRef !== null && (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-black text-white uppercase tracking-tight flex items-center gap-3">
              <Table2 className="text-blue-400" size={24} />
              Sumas y Saldos
            </h2>
            <p className="text-xs text-zinc-500 mt-2 font-medium">
              Detalle de cuentas PGC del último balance importado
            </p>
          </div>
          <BssSaldosSection societyIdRef={selectedSociety.idRef} />
        </div>
      )}

    </div>
  );
}
