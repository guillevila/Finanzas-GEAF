// KPI view components por tipo de proyecto
import {
  type AnalisisFinanciero,
  calcKpisAlternativo,
  semaforoTir,
  duracionAnos,
} from '../../../../lib/analisisFinanciero';
import type { ProyectoRow } from '../../../../lib/proyectosApi';
import { KpiCard, KpiGrid, fmt, fmtPct, fmtX, safe } from './shared';

// ── Compra / reforma / venta ──────────────────────────────────────────────────
// Vista ejecutiva (veredicto, calidad, KPIs, VAN/TIR, escenarios, desglose). Vive en CompraVentaView.
export { CompraVentaView as KpisCV } from './CompraVentaView';

// ── Patrimonial en renta ──────────────────────────────────────────────────────
// La vista de renta se reorganizó a una lectura ejecutiva (veredicto, calidad del
// dato, KPIs clave, VAN/TIR, escenarios y detalle desplegable). Vive en RentaView.
export { RentaAnalisisView as KpisRentaView } from './RentaView';

// ── Negocio operativo ─────────────────────────────────────────────────────────
// Vista ejecutiva (veredicto, calidad, KPIs, VAN/TIR, escenarios, desglose). Vive en ExplotacionView.
export { ExplotacionView as KpisExplotacionView } from './ExplotacionView';

// ── Préstamo / Inversión financiera ──────────────────────────────────────────
// Vista ejecutiva (veredicto, calidad, KPIs, VAN/TIR, garantías, riesgo). Vive en PrestamoView.
export { PrestamoView as KpisPrestamoView } from './PrestamoView';

// ── CAPEX interno ─────────────────────────────────────────────────────────────
// Vista ejecutiva (veredicto, calidad, KPIs, VAN/TIR, desglose). Vive en CapexView.
export { CapexView as KpisCapexView } from './CapexView';

// ── Alternativo ───────────────────────────────────────────────────────────────

export function KpisAlternativoView({ analisis, proyecto }: { analisis: AnalisisFinanciero; proyecto: ProyectoRow }) {
  const k = calcKpisAlternativo(analisis, proyecto.fecha_inicio, proyecto.fecha_prevista_salida);
  const anos = duracionAnos(proyecto.fecha_inicio, proyecto.fecha_prevista_salida);

  return (
    <div className="space-y-4">
      {analisis.descripcion_operacion && (
        <p className="text-sm text-zinc-400 bg-zinc-900/40 border border-white/[0.06] rounded-xl px-4 py-3">
          {analisis.descripcion_operacion}
        </p>
      )}
      <KpiGrid cols={4}>
        <KpiCard
          label="Rentabilidad estimada (TIR)"
          value={safe(k.tirEquity, fmtPct)}
          sub={anos ? `${anos.toFixed(1)} años` : undefined}
          semaforo={semaforoTir(k.tirEquity)}
          tooltip="Rentabilidad anualizada estimada de la inversión o posición."
        />
        <KpiCard
          label="Múltiplo sobre capital (MOIC)"
          value={safe(k.moic, fmtX)}
          sub="Capital recuperado / capital invertido"
          semaforo={k.moic != null ? (k.moic >= 2 ? 'verde' : k.moic >= 1.5 ? 'ambar' : 'rojo') : 'neutro'}
          tooltip="Dinero total recuperado dividido entre dinero invertido. Un MOIC de 2x significa recuperar 2 euros por cada euro invertido."
        />
        <KpiCard
          label="Valor actual neto (VAN)"
          value={safe(k.van, fmt)}
          sub={`Tasa ${fmtPct(analisis.tasa_descuento ?? 0.08)}`}
          semaforo={k.van != null ? (k.van > 0 ? 'verde' : 'rojo') : 'neutro'}
          tooltip="Valor presente de los flujos esperados descontados a la tasa exigida. Un VAN positivo indica que la operación crea valor."
        />
        {k.margenLatente != null && (
          <KpiCard
            label="Plusvalía latente"
            value={fmt(k.margenLatente)}
            sub="Valor actual estimado menos capital invertido"
            semaforo={k.margenLatente > 0 ? 'verde' : 'rojo'}
            tooltip="Diferencia entre el valor actual estimado y el capital invertido."
          />
        )}
      </KpiGrid>
    </div>
  );
}
