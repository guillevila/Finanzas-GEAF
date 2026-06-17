// Simulador "¿merece la pena financiar?" — 3 niveles de apalancamiento vs. base sin financiar.
import { useState, useMemo } from 'react';
import { Landmark, TrendingUp, TrendingDown, Info, ShieldCheck } from 'lucide-react';
import type { AnalisisFinanciero } from '../../../../lib/analisisFinanciero';
import type { ProyectoRow } from '../../../../lib/proyectosApi';
import {
  simularFinanciacion,
  SUPUESTOS_DEFAULT_RENTA,
  SUPUESTOS_DEFAULT_CV,
  type OpcionFinanciacion,
} from '../../../../lib/simulacionFinanciacion';
import { semaforoDSCR, semaforoTir, SEMAFORO_COLORS } from '../../../../lib/analisisFinanciero';
import { fmt, fmtPct, fmtX, lbl, inp } from './shared';

type Props = { analisis: AnalisisFinanciero; proyecto: ProyectoRow };

// ── Estilos por nivel ─────────────────────────────────────────────────────────

const NIVEL_STYLE: Record<string, { color: string; border: string; bg: string }> = {
  sin:          { color: 'text-zinc-300',    border: 'border-white/[0.08]',   bg: 'bg-zinc-900/40' },
  conservadora: { color: 'text-emerald-400', border: 'border-emerald-500/20', bg: 'bg-emerald-500/5' },
  moderada:     { color: 'text-blue-400',    border: 'border-blue-500/20',    bg: 'bg-blue-500/5' },
  agresiva:     { color: 'text-amber-400',   border: 'border-amber-500/20',   bg: 'bg-amber-500/5' },
};

function MetricRow({ label, value, semaforo }: { label: string; value: string; semaforo?: keyof typeof SEMAFORO_COLORS }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-zinc-500">{label}</span>
      <span className={`font-medium ${value === '—' ? 'text-zinc-700' : semaforo ? SEMAFORO_COLORS[semaforo] : 'text-zinc-200'}`}>
        {value}
      </span>
    </div>
  );
}

function OpcionCard({
  opcion, tipo, mejora,
}: {
  opcion: OpcionFinanciacion;
  tipo: 'renta' | 'compra_venta';
  mejora: number | null; // puntos porcentuales de mejora de rentabilidad vs sin financiar
}) {
  const style = NIVEL_STYLE[opcion.id] ?? NIVEL_STYLE.sin;
  const esSin = opcion.id === 'sin';

  return (
    <div className={`rounded-2xl border p-5 space-y-3 ${style!.border} ${style!.bg}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className={`text-sm font-semibold ${style!.color}`}>{opcion.label}</p>
          <p className="text-2xs text-zinc-600 leading-tight mt-0.5">
            {esSin ? 'Compra 100% con capital propio' : `Deuda ${(opcion.ltv * 100).toFixed(0)}% sobre referencia`}
          </p>
        </div>
        {!esSin && mejora != null && (
          <span className={`px-2 py-0.5 text-2xs font-semibold rounded-full uppercase tracking-widest border ${
            mejora >= 0
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
          }`}>
            {mejora >= 0 ? '+' : ''}{(mejora * 100).toFixed(1)} pp
          </span>
        )}
      </div>

      <div className="space-y-2 pt-1">
        <MetricRow label="Deuda" value={esSin ? '—' : fmt(opcion.deuda)} />
        <MetricRow label="Capital propio necesario" value={fmt(opcion.equity)} />
        {!esSin && <MetricRow label="Capital liberado" value={fmt(opcion.equityLiberado)} />}

        {tipo === 'renta' && (
          <>
            <MetricRow label="Cuota mensual" value={opcion.cuotaMensual != null ? fmt(opcion.cuotaMensual) : '—'} />
            <MetricRow
              label="Cobertura deuda (DSCR)"
              value={opcion.dscr != null ? fmtX(opcion.dscr) : '—'}
              semaforo={opcion.dscr != null ? semaforoDSCR(opcion.dscr) : 'neutro'}
            />
            <MetricRow
              label="Rentab. s/ capital propio"
              value={opcion.rentabilidadEquity != null ? fmtPct(opcion.rentabilidadEquity) : '—'}
              semaforo={opcion.rentabilidadEquity != null ? semaforoTir(opcion.rentabilidadEquity) : 'neutro'}
            />
            <MetricRow
              label="TIR con valor residual"
              value={opcion.tir != null ? fmtPct(opcion.tir) : '—'}
              semaforo={opcion.tir != null ? semaforoTir(opcion.tir) : 'neutro'}
            />
          </>
        )}

        {tipo === 'compra_venta' && (
          <>
            {!esSin && <MetricRow label="Coste financiero total" value={opcion.costeFinancieroTotal != null ? fmt(opcion.costeFinancieroTotal) : '—'} />}
            <MetricRow label="MOIC neto" value={opcion.moic != null ? fmtX(opcion.moic) : '—'} />
            <MetricRow
              label="TIR neta s/ capital propio"
              value={opcion.tir != null ? fmtPct(opcion.tir) : '—'}
              semaforo={opcion.tir != null ? semaforoTir(opcion.tir) : 'neutro'}
            />
          </>
        )}
      </div>
    </div>
  );
}

export function Financiacion({ analisis, proyecto }: Props) {
  const defaults = analisis.tipo_analisis === 'compra_venta' ? SUPUESTOS_DEFAULT_CV : SUPUESTOS_DEFAULT_RENTA;

  const [interes, setInteres] = useState(String(defaults.tipoInteresPct));
  const [plazo, setPlazo]     = useState(String(defaults.plazoAnios));

  const sim = useMemo(() => simularFinanciacion(
    analisis, proyecto.fecha_inicio, proyecto.fecha_prevista_salida,
    { tipoInteresPct: parseFloat(interes) || 0, plazoAnios: parseFloat(plazo) || 1 },
  ), [analisis, proyecto.fecha_inicio, proyecto.fecha_prevista_salida, interes, plazo]);

  // ── No aplica ───────────────────────────────────────────────────────────────
  if (!sim.aplica) {
    return (
      <div className="flex flex-col items-center justify-center py-10 rounded-2xl border border-dashed border-white/10 gap-2 text-center px-6">
        <Landmark size={26} className="text-zinc-700" />
        <p className="text-sm text-zinc-500 max-w-md">{sim.motivoNoAplica}</p>
      </div>
    );
  }

  const tipo = sim.tipo as 'renta' | 'compra_venta';
  const sinOpcion = sim.opciones.find(o => o.id === 'sin');
  const rentBase  = sinOpcion?.rentabilidadEquity ?? sinOpcion?.tir ?? null;

  // Mejor opción: la de mayor rentabilidad de equity que mantenga DSCR sano (renta).
  const candidatas = sim.opciones.filter(o => o.id !== 'sin');
  const rentOf = (o: OpcionFinanciacion) => (tipo === 'renta' ? o.tir ?? o.rentabilidadEquity : o.tir) ?? null;
  const segura = (o: OpcionFinanciacion) => tipo !== 'renta' || o.dscr == null || o.dscr >= 1.2;
  const mejor = candidatas
    .filter(o => rentOf(o) != null && segura(o))
    .sort((a, b) => (rentOf(b) ?? -Infinity) - (rentOf(a) ?? -Infinity))[0] ?? null;

  return (
    <div className="space-y-5">

      {/* Encabezado + supuestos */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Landmark size={14} className="text-violet-400" />
          <p className="text-2xs font-semibold text-zinc-500 uppercase tracking-widest">¿Merece la pena financiar?</p>
        </div>
        <div className="flex items-end gap-3">
          <div className="w-32">
            <label className={lbl}>Tipo de interés</label>
            <div className="relative">
              <input type="number" min="0" step="0.1" className={`${inp} pr-8`} value={interes} onChange={e => setInteres(e.target.value)} />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-600">%</span>
            </div>
          </div>
          {tipo === 'renta' && (
            <div className="w-32">
              <label className={lbl}>Plazo</label>
              <div className="relative">
                <input type="number" min="1" step="1" className={`${inp} pr-12`} value={plazo} onChange={e => setPlazo(e.target.value)} />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-600">años</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Banner ya financiado */}
      {sim.yaFinanciado && (
        <div className="flex items-start gap-2 text-xs text-amber-400 bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3">
          <Info size={13} className="mt-px shrink-0" />
          <span>Este proyecto ya tiene deuda registrada. La simulación es un análisis teórico de cuánto cambiarían los retornos con distintos niveles de financiación.</span>
        </div>
      )}

      {/* Veredicto apalancamiento */}
      <div className={`flex items-start gap-2.5 rounded-xl px-4 py-3 border ${
        sim.apalancamientoPositivo
          ? 'bg-emerald-500/5 border-emerald-500/20'
          : 'bg-rose-500/5 border-rose-500/20'
      }`}>
        {sim.apalancamientoPositivo
          ? <TrendingUp size={15} className="text-emerald-400 mt-0.5 shrink-0" />
          : <TrendingDown size={15} className="text-rose-400 mt-0.5 shrink-0" />}
        <div className="text-xs leading-relaxed">
          {sim.apalancamientoPositivo ? (
            <p className="text-zinc-300">
              <strong className="text-emerald-400">Apalancamiento positivo.</strong>{' '}
              La rentabilidad del activo ({sim.rentabilidadActivo != null ? fmtPct(sim.rentabilidadActivo) : '—'}{tipo === 'compra_venta' ? ' anual' : ' s/ coste'})
              {' '}supera el coste de la deuda ({fmtPct(sim.tipoInteres)}): financiar aumenta la rentabilidad de tu capital y libera dinero para otras inversiones.
            </p>
          ) : (
            <p className="text-zinc-300">
              <strong className="text-rose-400">Apalancamiento negativo.</strong>{' '}
              La rentabilidad del activo ({sim.rentabilidadActivo != null ? fmtPct(sim.rentabilidadActivo) : '—'}{tipo === 'compra_venta' ? ' anual' : ' s/ coste'})
              {' '}no supera el coste de la deuda ({fmtPct(sim.tipoInteres)}): financiar restaría rentabilidad. Conviene comprar con capital propio o renegociar el tipo.
            </p>
          )}
          {mejor && (
            <p className="text-zinc-500 mt-1.5 flex items-center gap-1.5">
              <ShieldCheck size={12} className="text-zinc-600" />
              Opción recomendada: <strong className="text-zinc-300">{mejor.label}</strong> (deuda {(mejor.ltv * 100).toFixed(0)}%
              {tipo === 'renta' && mejor.dscr != null ? `, DSCR ${fmtX(mejor.dscr)}` : ''}
              {rentOf(mejor) != null ? `, rentab. ${fmtPct(rentOf(mejor)!)}` : ''}).
            </p>
          )}
        </div>
      </div>

      {/* Tarjetas de opciones */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {sim.opciones.map(o => {
          const r = rentOf(o);
          const mejora = (o.id !== 'sin' && r != null && rentBase != null) ? r - rentBase : null;
          return <OpcionCard key={o.id} opcion={o} tipo={tipo} mejora={mejora} />;
        })}
      </div>

      <p className="text-xs text-zinc-600 bg-zinc-900/60 border border-white/[0.05] rounded-lg px-3 py-2">
        {tipo === 'renta'
          ? 'Hipoteca a tipo y plazo indicados (sistema francés). El DSCR mide si la renta neta cubre la cuota: por encima de 1,2-1,3 es holgado. La rentabilidad sobre capital propio (cash-on-cash) sube al financiar si el apalancamiento es positivo.'
          : 'Préstamo promotor tipo bullet: los intereses se acumulan y el principal se devuelve a la venta. El coste financiero reduce el beneficio, pero al necesitar menos capital propio la TIR del equity se amplifica si el apalancamiento es positivo.'}
        {' '}Simulación orientativa; no se guarda.
      </p>
    </div>
  );
}
