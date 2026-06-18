// KPI view components por tipo de proyecto
import {
  type AnalisisFinanciero,
  calcKpisAlternativo,
  calcKpisExplotacion, calcKpisPrestamo, calcKpisCapexInterno,
  semaforoTir,
  semaforoMargenEbitda, semaforoPayback, semaforoProbImpago,
  duracionAnos,
} from '../../../../lib/analisisFinanciero';
import type { ProyectoRow } from '../../../../lib/proyectosApi';
import { KpiCard, KpiGrid, SectionHint, fmt, fmtPct, fmtX, fmtAno, safe } from './shared';

// ── Compra / reforma / venta ──────────────────────────────────────────────────
// Vista ejecutiva (veredicto, calidad, KPIs, VAN/TIR, escenarios, desglose). Vive en CompraVentaView.
export { CompraVentaView as KpisCV } from './CompraVentaView';

// ── Patrimonial en renta ──────────────────────────────────────────────────────
// La vista de renta se reorganizó a una lectura ejecutiva (veredicto, calidad del
// dato, KPIs clave, VAN/TIR, escenarios y detalle desplegable). Vive en RentaView.
export { RentaAnalisisView as KpisRentaView } from './RentaView';

// ── Negocio operativo ─────────────────────────────────────────────────────────

export function KpisExplotacionView({ analisis }: { analisis: AnalisisFinanciero }) {
  const k = calcKpisExplotacion(analisis);

  return (
    <div className="space-y-4">
      <KpiGrid cols={4}>
        <KpiCard
          label="Ingresos anuales previstos"
          value={safe(k.ingresosAnuales, fmt)}
          sub="Facturación anual esperada"
          tooltip="Facturación anual esperada del negocio o explotación."
        />
        <KpiCard
          label="Run-rate mensual"
          value={safe(k.rentaMensualMedia, fmt)}
          sub="Ingresos anuales / 12"
          tooltip="Proyección mensualizada de ingresos usando el ritmo previsto."
        />
        <KpiCard
          label="EBITDA anual"
          value={safe(k.ebitdaAnual, fmt)}
          sub="Ingresos − costes variables − costes fijos"
          semaforo={k.ebitdaAnual != null ? (k.ebitdaAnual > 0 ? 'verde' : 'rojo') : 'neutro'}
          tooltip="Beneficio operativo antes de intereses, impuestos, depreciaciones y amortizaciones. Mide la capacidad operativa real del negocio."
        />
        <KpiCard
          label="Margen EBITDA"
          value={safe(k.margenEbitda, fmtPct)}
          sub="EBITDA / ingresos"
          semaforo={semaforoMargenEbitda(k.margenEbitda)}
          tooltip="EBITDA dividido entre ingresos. Indica qué porcentaje de la facturación se convierte en beneficio operativo."
        />
      </KpiGrid>
      <KpiGrid cols={3}>
        <KpiCard
          label="Punto de equilibrio de ingresos"
          value={safe(k.breakEvenIngresos, fmt)}
          sub="Ingresos mínimos para cubrir costes fijos"
          tooltip="Ingresos necesarios para cubrir todos los costes operativos. Por debajo de este nivel, el negocio pierde dinero."
        />
        <KpiCard
          label="Flujo de caja libre anual (FCF)"
          value={safe(k.fcfAnual, fmt)}
          sub="EBITDA − CAPEX de mantenimiento"
          semaforo={k.fcfAnual != null ? (k.fcfAnual > 0 ? 'verde' : 'rojo') : 'neutro'}
          tooltip="Caja operativa estimada después de restar CAPEX de mantenimiento y necesidades de inversión recurrente."
        />
        {k.paybackOperativo != null && (
          <KpiCard
            label="Recuperación de la inversión"
            value={fmtAno(k.paybackOperativo)}
            sub="Inversión / flujo de caja libre anual"
            semaforo={semaforoPayback(k.paybackOperativo)}
            tooltip="Años necesarios para recuperar la inversión inicial con el flujo de caja operativo generado."
          />
        )}
      </KpiGrid>
      {analisis.anio_break_even_previsto && (
        <SectionHint>Año de equilibrio estimado por management: {analisis.anio_break_even_previsto}</SectionHint>
      )}
    </div>
  );
}

// ── Préstamo / Inversión financiera ──────────────────────────────────────────

export function KpisPrestamoView({ analisis }: { analisis: AnalisisFinanciero }) {
  const k = calcKpisPrestamo(analisis);
  const nominal = analisis.nominal_prestamo;

  return (
    <div className="space-y-4">
      <KpiGrid cols={4}>
        {nominal != null && (
          <KpiCard
            label="Capital prestado"
            value={fmt(nominal)}
            sub={analisis.tipo_instrumento ?? 'préstamo'}
            tooltip="Importe nominal invertido o prestado."
          />
        )}
        {k.cuotaMensual != null && (
          <KpiCard
            label="Cuota estimada"
            value={fmt(k.cuotaMensual)}
            sub={`${analisis.sistema_amortizacion ?? 'francés'} · ${analisis.plazo_meses ?? '—'} meses`}
            tooltip="Pago periódico estimado según el sistema de amortización seleccionado."
          />
        )}
        {k.interesTotales != null && (
          <KpiCard
            label="Intereses esperados"
            value={fmt(k.interesTotales)}
            sub="Suma de todos los intereses del préstamo"
            tooltip="Intereses totales previstos durante la vida del préstamo."
          />
        )}
        {k.tirInstrumento != null && (
          <KpiCard
            label="TIR del instrumento"
            value={fmtPct(k.tirInstrumento)}
            sub="Tipo efectivo anual aproximado"
            semaforo={semaforoTir(k.tirInstrumento)}
            tooltip="Rentabilidad anualizada teniendo en cuenta desembolso inicial y calendario de cobros."
          />
        )}
      </KpiGrid>
      <KpiGrid cols={3}>
        {k.perdidaEsperada != null && (
          <KpiCard
            label="Pérdida esperada"
            value={fmt(k.perdidaEsperada)}
            sub="Probabilidad de impago × pérdida × exposición"
            semaforo={k.perdidaEsperada > (nominal ?? 0) * 0.1 ? 'rojo' : k.perdidaEsperada > (nominal ?? 0) * 0.03 ? 'ambar' : 'verde'}
            tooltip="Estimación de pérdida por riesgo de impago. Se calcula como: probabilidad de impago × pérdida dado el impago × exposición."
          />
        )}
        {analisis.probabilidad_impago_pct != null && (
          <KpiCard
            label="Probabilidad de impago"
            value={`${analisis.probabilidad_impago_pct}%`}
            semaforo={semaforoProbImpago(analisis.probabilidad_impago_pct / 100)}
            tooltip="Evaluación cuantitativa del riesgo de que el deudor no pague."
          />
        )}
        {analisis.colateral && (
          <KpiCard
            label="Garantía"
            value={analisis.colateral}
            semaforo="neutro"
            tooltip="Activos o derechos que respaldan el pago del préstamo."
          />
        )}
      </KpiGrid>
      {analisis.fecha_vencimiento_instrumento && (
        <SectionHint>Vencimiento: {new Date(analisis.fecha_vencimiento_instrumento).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' })}</SectionHint>
      )}
    </div>
  );
}

// ── CAPEX interno ─────────────────────────────────────────────────────────────

export function KpisCapexView({ analisis }: { analisis: AnalisisFinanciero }) {
  const k = calcKpisCapexInterno(analisis);

  return (
    <div className="space-y-4">
      <KpiGrid cols={4}>
        {analisis.precio_adquisicion && (
          <KpiCard
            label="Inversión CAPEX"
            value={fmt(analisis.precio_adquisicion)}
            sub="Coste del activo"
            tooltip="Inversión realizada en activo, mejora, software, maquinaria o infraestructura interna."
          />
        )}
        {analisis.beneficio_esperado_anual && (
          <KpiCard
            label="Beneficio o ahorro anual esperado"
            value={fmt(analisis.beneficio_esperado_anual)}
            sub="Impacto anual estimado en resultados"
            tooltip="Impacto económico anual estimado del CAPEX, ya sea por ahorro de costes o aumento de ingresos."
          />
        )}
        {k.paybackCapex != null && (
          <KpiCard
            label="Recuperación del CAPEX"
            value={fmtAno(k.paybackCapex)}
            sub="Inversión / beneficio o ahorro anual"
            semaforo={semaforoPayback(k.paybackCapex)}
            tooltip="Años necesarios para recuperar la inversión mediante el ahorro o beneficio anual esperado."
          />
        )}
        {k.vanCapex != null && (
          <KpiCard
            label="Valor actual neto del CAPEX (VAN)"
            value={fmt(k.vanCapex)}
            sub={`Tasa ${fmtPct(analisis.tasa_descuento_interna ?? analisis.tasa_descuento ?? 0.08)}`}
            semaforo={k.vanCapex > 0 ? 'verde' : k.vanCapex > -10000 ? 'ambar' : 'rojo'}
            tooltip="Valor actual neto de los beneficios futuros del CAPEX descontados a la tasa exigida."
          />
        )}
      </KpiGrid>
      <KpiGrid cols={3}>
        {k.tirCapex != null && (
          <KpiCard
            label="TIR del CAPEX"
            value={fmtPct(k.tirCapex)}
            sub="Rentabilidad anualizada estimada"
            semaforo={semaforoTir(k.tirCapex)}
            tooltip="Rentabilidad anualizada estimada de la inversión interna."
          />
        )}
        {k.depreciacionAnual != null && (
          <KpiCard
            label="Depreciación anual"
            value={fmt(k.depreciacionAnual)}
            sub={analisis.depreciacion_tipo ?? 'lineal'}
            tooltip="Pérdida contable anual estimada del valor del activo según su vida útil."
          />
        )}
        {k.valorResidual != null && (
          <KpiCard
            label="Valor residual del activo"
            value={fmt(k.valorResidual)}
            sub={`${analisis.valor_residual_pct ?? 0}% del coste`}
            tooltip="Valor estimado del activo al final de su vida útil."
          />
        )}
      </KpiGrid>
      <SectionHint>
        Este análisis mide eficiencia operativa, ahorro o impacto estratégico — no necesariamente implica venta del activo.
      </SectionHint>
    </div>
  );
}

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
