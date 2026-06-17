// KPI view components por tipo de proyecto
import {
  type AnalisisFinanciero,
  calcKpisCV, calcKpisAlternativo,
  calcKpisExplotacion, calcKpisPrestamo, calcKpisCapexInterno,
  semaforoTir, semaforoLTV,
  semaforoMargenCV, semaforoMargenEbitda, semaforoPayback, semaforoProbImpago,
  duracionAnos,
} from '../../../../lib/analisisFinanciero';
import type { ProyectoRow } from '../../../../lib/proyectosApi';
import { KpiCard, KpiGrid, SectionHint, fmt, fmtPct, fmtX, fmtAno, safe } from './shared';

// ── Compra / reforma / venta ──────────────────────────────────────────────────

export function KpisCV({ analisis, proyecto }: { analisis: AnalisisFinanciero; proyecto: ProyectoRow }) {
  const k = calcKpisCV(analisis, proyecto.fecha_inicio, proyecto.fecha_prevista_salida, analisis.superficie_arrendable_m2 ?? null);
  const isPct = analisis.impuesto_sociedades_pct ?? 26;
  const deuda = analisis.deuda_promotora ?? 0;
  // Capital propio aportado = coste total − deuda promotora (coherente con la TIR sobre equity).
  const equity = k.inversionTotal != null ? Math.max(k.inversionTotal - deuda, 0) : null;

  return (
    <div className="space-y-5">
      {/* Resumen equity */}
      {k.inversionTotal && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 rounded-xl bg-zinc-800/40 border border-white/[0.06] text-xs text-zinc-400">
          <span>Capital aportado: <strong className="text-white">{equity != null ? fmt(equity) : '—'}</strong></span>
          {deuda > 0 && <><span className="text-zinc-700">·</span><span>Deuda promotora: <strong className="text-zinc-300">{fmt(deuda)}</strong></span></>}
          {k.anosUsados && <><span className="text-zinc-700">·</span><span>Horizonte: <strong className="text-zinc-300">{k.anosUsados.toFixed(1)} años</strong></span></>}
          <span className="text-zinc-700">·</span>
          <span>IS estimado: <strong className="text-zinc-300">{isPct}%</strong></span>
        </div>
      )}

      {/* ── Resultado del proyecto ── */}
      <div className="space-y-2">
        <p className="text-2xs font-semibold text-zinc-600 uppercase tracking-widest">Resultado del proyecto</p>
        <KpiGrid cols={3}>
          <KpiCard
            label="Coste total del proyecto"
            value={safe(k.inversionTotal, fmt)}
            sub="Compra, gastos, obra y financiación"
            tooltip="Suma de compra, gastos de adquisición, obra, financiación, contingencias, IVA no recuperable y gastos de venta."
          />
          <KpiCard
            label="Beneficio antes de impuestos"
            value={safe(k.margenBruto, fmt)}
            sub={k.margenPct != null ? fmtPct(k.margenPct) + ' sobre precio de venta' : undefined}
            semaforo={semaforoMargenCV(k.margenPct)}
            tooltip="Diferencia entre el precio de venta previsto y el coste total del proyecto, antes de aplicar impuesto de sociedades."
          />
          <KpiCard
            label="Impuesto de sociedades estimado"
            value={k.impuestoSociedades != null ? fmt(k.impuestoSociedades) : '—'}
            sub={`${isPct}% sobre beneficio bruto positivo`}
            tooltip={`Impuesto de sociedades estimado al ${isPct}% sobre el beneficio bruto. Solo se aplica si hay beneficio positivo.`}
          />
        </KpiGrid>
        <KpiGrid cols={2}>
          <KpiCard
            label="Beneficio neto esperado"
            value={safe(k.beneficioNeto, fmt)}
            sub="Beneficio antes IS − impuesto estimado"
            semaforo={k.beneficioNeto != null ? (k.beneficioNeto > 0 ? 'verde' : 'rojo') : 'neutro'}
            tooltip="Beneficio después de aplicar el impuesto de sociedades estimado. Es el resultado económico real para el inversor."
          />
          {analisis.precio_venta_previsto && k.inversionTotal && (
            <KpiCard
              label="Precio mínimo de venta"
              value={fmt(k.inversionTotal)}
              sub={`Precio previsto: ${fmt(analisis.precio_venta_previsto)} · Margen: ${safe(k.margenBruto, v => fmtPct(v / (analisis.precio_venta_previsto ?? 1)))}`}
              tooltip="Precio de venta mínimo necesario para no perder dinero en el proyecto."
            />
          )}
        </KpiGrid>
      </div>

      {/* ── Rentabilidad sobre equity ── */}
      <div className="space-y-2">
        <p className="text-2xs font-semibold text-zinc-600 uppercase tracking-widest">Rentabilidad sobre equity</p>
        <KpiGrid cols={4}>
          <KpiCard
            label="TIR neta estimada"
            value={safe(k.tirEquity, fmtPct)}
            sub={k.anosUsados ? `${k.anosUsados.toFixed(1)} años · después IS` : undefined}
            semaforo={semaforoTir(k.tirEquity)}
            tooltip="Rentabilidad anualizada neta del equity invertido, después de aplicar el impuesto de sociedades estimado."
          />
          <KpiCard
            label="MOIC neto"
            value={safe(k.moic, fmtX)}
            sub="(equity + beneficio neto) / equity"
            semaforo={k.moic != null ? (k.moic >= 1.5 ? 'verde' : k.moic >= 1.2 ? 'ambar' : 'rojo') : 'neutro'}
            tooltip="Múltiplo neto sobre el capital invertido, calculado sobre el beneficio después de impuestos."
          />
          <KpiCard
            label="Valor actual neto (VAN)"
            value={safe(k.van, fmt)}
            sub={`Tasa ${fmtPct(analisis.tasa_descuento ?? 0.08)} · neto IS`}
            semaforo={k.van != null ? (k.van > 0 ? 'verde' : 'rojo') : 'neutro'}
            tooltip="Valor presente del beneficio neto descontado a la tasa exigida. Un VAN positivo indica que el proyecto crea valor por encima del coste de capital."
          />
          <KpiCard
            label="TIR antes de impuestos"
            value={safe(k.tirPreTax, fmtPct)}
            sub={k.anosUsados ? `${k.anosUsados.toFixed(1)} años · pre IS` : undefined}
            semaforo="neutro"
            tooltip="TIR calculada sobre el beneficio bruto sin descontar el impuesto de sociedades. Referencia para comparar con proyectos sin IS."
          />
        </KpiGrid>
      </div>

      {/* ── Financiación ── */}
      {(k.ltvDeudaBancaria != null || k.financiacionExternaTotalPct != null) && (
        <div className="space-y-2">
          <p className="text-2xs font-semibold text-zinc-600 uppercase tracking-widest">Financiación</p>
          <KpiGrid cols={4}>
            {analisis.deuda_promotora != null && analisis.deuda_promotora > 0 && (
              <KpiCard
                label="Deuda bancaria / promotora"
                value={fmt(analisis.deuda_promotora)}
                sub="Préstamo promotor"
                tooltip="Importe del préstamo promotor o financiación bancaria de la operación."
              />
            )}
            {analisis.anticipo_comprador != null && analisis.anticipo_comprador > 0 && (
              <KpiCard
                label="Anticipos de compradores"
                value={fmt(analisis.anticipo_comprador)}
                sub="Señal / arras recibidas"
                tooltip="Anticipos o señales recibidas de compradores que financian parcialmente el proyecto."
              />
            )}
            {k.ltvDeudaBancaria != null && (
              <KpiCard
                label="Endeudamiento bancario sobre coste"
                value={fmtPct(k.ltvDeudaBancaria)}
                sub="Deuda promotora / coste total"
                semaforo={semaforoLTV(k.ltvDeudaBancaria)}
                tooltip="Deuda bancaria dividida entre el coste total del proyecto. Mide cuánto del coste se financia con deuda bancaria."
              />
            )}
            {k.financiacionExternaTotalPct != null && (
              <KpiCard
                label="Financiación externa total"
                value={fmtPct(k.financiacionExternaTotalPct)}
                sub="(Deuda + anticipos) / coste total"
                semaforo={semaforoLTV(k.financiacionExternaTotalPct)}
                tooltip="Porcentaje del coste total cubierto por deuda bancaria más anticipos de compradores."
              />
            )}
          </KpiGrid>
        </div>
      )}

      {/* Coste/m² */}
      {k.costeM2 != null && (
        <KpiGrid cols={2}>
          <KpiCard
            label="Coste por metro cuadrado"
            value={fmt(k.costeM2)}
            sub="Coste total / superficie"
            tooltip="Coste total del proyecto dividido entre la superficie. Sirve para comparar activos o promociones similares."
          />
        </KpiGrid>
      )}

      {k.usaFallbackObra && (
        <SectionHint>
          TIR calculada usando el plazo de obra como estimación. Para mayor precisión, introduce el plazo total de la operación en "Editar parámetros" → sección "Duración de la operación".
        </SectionHint>
      )}
      {!k.anosUsados && k.inversionTotal && (
        <SectionHint>
          Añade fecha de inicio y salida prevista, o plazo total de operación, para calcular la TIR.
        </SectionHint>
      )}
    </div>
  );
}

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
