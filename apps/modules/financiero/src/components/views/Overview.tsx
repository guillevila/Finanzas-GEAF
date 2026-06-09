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

type SocietyBreakdown = { nombre: string; valor: number; pct: number }[];

function BreakdownTooltip({ label, items, mask }: {
  label: string;
  items: SocietyBreakdown;
  mask: (n: number) => string;
}) {
  const sorted = [...items].filter(i => i.valor !== 0).sort((a, b) => Math.abs(b.valor) - Math.abs(a.valor));
  if (!sorted.length) return <span>{label} — sin datos</span>;
  return (
    <div className="text-left w-72">
      <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-3">{label} por sociedad</p>
      <div className="space-y-2.5">
        {sorted.map(({ nombre, valor, pct }) => (
          <div key={nombre} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[9px] font-bold text-zinc-600 shrink-0">{(pct * 100).toFixed(0)}%</span>
              <span className="text-zinc-300 text-[11px] truncate">{nombre}</span>
            </div>
            <span className="text-white font-black text-[11px] shrink-0">{mask(valor)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Devuelve el % efectivo de participación del grupo en una sociedad (0-1).
// Sube la cadena parent_sociedad_id multiplicando participaciones.
function effectiveGroupPct(
  idRef: string,
  sociedades: DashboardData['sociedades'],
  visited: Set<string> = new Set()
): number {
  if (visited.has(idRef)) return 0;
  visited.add(idRef);
  const soc = sociedades?.find(s => s['ID-Ref'] === idRef);
  if (!soc) return 1;
  const pPavier = (soc['% Pavier'] as number ?? 0);
  const pArmia  = (soc['% Armia']  as number ?? 0);
  // Los valores pueden venir como 0-1 o 0-100
  const norm = (v: number) => v > 1 ? v / 100 : v;
  const direct = Math.min(1, norm(pPavier) + norm(pArmia));
  if (direct > 0) return direct;
  if (soc.parent_sociedad_id) {
    const parentEff = effectiveGroupPct(soc.parent_sociedad_id, sociedades, visited);
    const childPct  = soc.pct_en_sociedad_padre ?? 0;
    return parentEff * norm(childPct);
  }
  return 1; // entidad de primer nivel (holding): 100%
}

export function Overview({ data, selectedSociety, isPrivateMode }: OverviewProps) {
  const kpis = useMemo(() => {
    if (!data.finanzas_sociedades) return null;

    if (selectedSociety.idRef === null) {
      // Pondera cada sociedad por su % efectivo de participación del grupo
      const zero = { caja: 0, deudaBancaria: 0, deudaBancariaLP: 0, deudaBancariaCP: 0,
        deudaSocios: 0, fondoManiobra: 0, activoCorriente: 0, pasivoCorriente: 0,
        patrimonioNeto: 0, activoTotal: 0, pasivoTotal: 0 };
      const total = (data.finanzas_sociedades ?? []).reduce((acc, soc) => {
        const w = effectiveGroupPct(soc['ID-Ref'] as string, data.sociedades);
        return {
          caja:            acc.caja            + parseCurrency(soc['Caja Disponible'])   * w,
          deudaBancaria:   acc.deudaBancaria   + parseCurrency(soc['Deuda Bancaria'])    * w,
          deudaBancariaLP: acc.deudaBancariaLP + parseCurrency(soc['Deuda Bancaria L/P'])* w,
          deudaBancariaCP: acc.deudaBancariaCP + parseCurrency(soc['Deuda Bancaria C/P'])* w,
          deudaSocios:     acc.deudaSocios     + parseCurrency(soc['Deuda de socios'])   * w,
          fondoManiobra:   acc.fondoManiobra   + parseCurrency(soc['Fondo de maniobra']) * w,
          activoCorriente: acc.activoCorriente + parseCurrency(soc['Activo Corriente'])  * w,
          pasivoCorriente: acc.pasivoCorriente + parseCurrency(soc['Pasivo Corriente'])  * w,
          patrimonioNeto:  acc.patrimonioNeto  + parseCurrency(soc['Patrimonio neto'])   * w,
          activoTotal:     acc.activoTotal     + parseCurrency(soc['Activo Total'])       * w,
          pasivoTotal:     acc.pasivoTotal     + parseCurrency(soc['Pasivo Total'])       * w,
        };
      }, zero);
      const breakdown = (data.finanzas_sociedades ?? []).map(soc => {
        const pct = effectiveGroupPct(soc['ID-Ref'] as string, data.sociedades);
        return {
          nombre:         (soc.Nombre as string) ?? (soc['ID-Ref'] as string) ?? '—',
          pct,
          caja:           parseCurrency(soc['Caja Disponible'])   * pct,
          deudaBancaria:  parseCurrency(soc['Deuda Bancaria'])    * pct,
          deudaSocios:    parseCurrency(soc['Deuda de socios'])   * pct,
          fondoManiobra:  parseCurrency(soc['Fondo de maniobra']) * pct,
          patrimonioNeto: parseCurrency(soc['Patrimonio neto'])   * pct,
        };
      });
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

    return { propio, consolidated: propio, isHolding: false, breakdown: null };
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
      ? <BreakdownTooltip label={label} items={breakdown.map(b => ({ nombre: b.nombre, valor: b[field], pct: b.pct }))} mask={mask} />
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
