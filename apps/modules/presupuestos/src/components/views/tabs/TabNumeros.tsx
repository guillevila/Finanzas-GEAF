import { useState, useEffect } from 'react';
import { Save, Loader2, AlertTriangle, TrendingUp, PiggyBank, BarChart3, Pencil, Building2, Landmark, Wrench } from 'lucide-react';
import {
  type AnalisisFinanciero, type TipoAnalisis, type Semaforo,
  calcKpisCV, calcKpisRenta, calcKpisAlternativo,
  semaforoTir, semaforoYield, SEMAFORO_COLORS, SEMAFORO_BG,
  duracionAnos,
} from '../../../lib/analisisFinanciero';
import { getAnalisisFinanciero, upsertAnalisisFinanciero } from '../../../lib/proyectosApi';
import type { ProyectoRow } from '../../../lib/proyectosApi';

// ── Helpers visuales ──────────────────────────────────────────────────────────

const fmt = (n: number) => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const fmtPct = (n: number) => `${(n * 100).toFixed(1)}%`;
const fmtX = (n: number) => `${n.toFixed(2)}x`;

function KpiCard({ label, value, sub, semaforo = 'neutro' }: {
  label: string; value: string; sub?: string | undefined; semaforo?: Semaforo | undefined;
}) {
  return (
    <div className={`rounded-xl border p-4 ${SEMAFORO_BG[semaforo]}`}>
      <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1">{label}</p>
      <p className={`text-xl font-black ${SEMAFORO_COLORS[semaforo]}`}>{value}</p>
      {sub && <p className="text-xs text-zinc-600 mt-0.5">{sub}</p>}
    </div>
  );
}

// ── Campos de formulario ──────────────────────────────────────────────────────

const lbl = 'block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1';
const inp = 'w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50 transition-colors [color-scheme:dark]';

function NumInput({ label, value, onChange, placeholder, hint }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: string;
}) {
  return (
    <div>
      <label className={lbl}>{label}</label>
      <div className="relative">
        <input
          type="number" min="0" step="1000"
          className={`${inp} pr-8`}
          value={value} placeholder={placeholder ?? '0'}
          onChange={e => onChange(e.target.value)}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-600">€</span>
      </div>
      {hint && <p className="text-[10px] text-zinc-600 mt-0.5">{hint}</p>}
    </div>
  );
}

// ── Formulario por tipo ───────────────────────────────────────────────────────

type FormData = Record<string, string>;

function FormCV({ form, set }: { form: FormData; set: (k: string, v: string) => void }) {
  // Calcula total dinámicamente para mostrar el desglose equity/deuda
  const total = ['precio_adquisicion','gastos_adquisicion','presupuesto_obra','gastos_venta','coste_financiero_deuda']
    .reduce((s, k) => s + (parseFloat(form[k] ?? '0') || 0), 0);
  const pct  = parseFloat(form['porcentaje_equity'] ?? '100') || 100;
  const equityCalc = total * pct / 100;

  return (
    <div className="grid grid-cols-2 gap-4">
      <NumInput label="Precio de adquisición *" value={form['precio_adquisicion'] ?? ''} onChange={v => set('precio_adquisicion', v)} />
      <NumInput label="Gastos adquisición" value={form['gastos_adquisicion'] ?? ''} onChange={v => set('gastos_adquisicion', v)} hint="ITP/AJD, notaría, registro (~8-12%)" />
      <NumInput label="Presupuesto de obra/reforma *" value={form['presupuesto_obra'] ?? ''} onChange={v => set('presupuesto_obra', v)} />
      <NumInput label="Gastos de venta" value={form['gastos_venta'] ?? ''} onChange={v => set('gastos_venta', v)} hint="Comisión agencia, plusvalía estimada" />
      <NumInput label="Precio de venta previsto *" value={form['precio_venta_previsto'] ?? ''} onChange={v => set('precio_venta_previsto', v)} />
      <NumInput label="Coste financiero deuda" value={form['coste_financiero_deuda'] ?? ''} onChange={v => set('coste_financiero_deuda', v)} hint="Intereses totales del préstamo (si lo hay)" />
      <div>
        <label className={lbl}>% que financia Alsari *</label>
        <div className="relative">
          <input type="number" min="0" max="100" step="1" className={`${inp} pr-8`}
            value={form['porcentaje_equity'] ?? '100'}
            onChange={e => set('porcentaje_equity', e.target.value)}
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-600">%</span>
        </div>
        {total > 0 && (
          <p className="text-[10px] text-zinc-500 mt-1">
            Equity: {equityCalc.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })}
            {' · '}Deuda: {(total - equityCalc).toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })}
          </p>
        )}
      </div>
      <NumInput label="Valoración actual" value={form['valoracion_actual'] ?? ''} onChange={v => set('valoracion_actual', v)} hint="Tasación / estimación mercado (opcional)" />
    </div>
  );
}

function FormRenta({ form, set }: { form: FormData; set: (k: string, v: string) => void }) {
  const total = ['precio_adquisicion','gastos_adquisicion','capex_inicial']
    .reduce((s, k) => s + (parseFloat(form[k] ?? '0') || 0), 0);
  const pct  = parseFloat(form['porcentaje_equity'] ?? '100') || 100;
  const equityCalc = total * pct / 100;

  return (
    <div className="grid grid-cols-2 gap-4">
      <NumInput label="Precio de adquisición *" value={form['precio_adquisicion'] ?? ''} onChange={v => set('precio_adquisicion', v)} />
      <NumInput label="Gastos adquisición" value={form['gastos_adquisicion'] ?? ''} onChange={v => set('gastos_adquisicion', v)} hint="ITP/AJD, notaría (~8-10%)" />
      <NumInput label="CAPEX inicial" value={form['capex_inicial'] ?? ''} onChange={v => set('capex_inicial', v)} hint="Reforma antes de arrendar" />
      <div>
        <label className={lbl}>Renta mensual bruta *</label>
        <div className="relative">
          <input type="number" min="0" className={`${inp} pr-8`} value={form['renta_mensual_bruta'] ?? ''} placeholder="0" onChange={e => set('renta_mensual_bruta', e.target.value)} />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-600">€/mes</span>
        </div>
      </div>
      <NumInput label="Gastos operativos anuales *" value={form['gastos_operativos_anuales'] ?? ''} onChange={v => set('gastos_operativos_anuales', v)} hint="IBI, seguro, comunidad, mantenimiento" />
      <div>
        <label className={lbl}>% que financia Alsari *</label>
        <div className="relative">
          <input type="number" min="0" max="100" step="1" className={`${inp} pr-8`}
            value={form['porcentaje_equity'] ?? '100'}
            onChange={e => set('porcentaje_equity', e.target.value)}
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-600">%</span>
        </div>
        {total > 0 && (
          <p className="text-[10px] text-zinc-500 mt-1">
            Entrada: {equityCalc.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })}
            {' · '}Hipoteca: {(total - equityCalc).toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })}
          </p>
        )}
      </div>
      <NumInput label="Deuda hipotecaria actual" value={form['deuda_hipotecaria'] ?? ''} onChange={v => set('deuda_hipotecaria', v)} hint="Saldo vivo actual (para LTV)" />
      <div>
        <label className={lbl}>Cuota hipoteca mensual</label>
        <div className="relative">
          <input type="number" min="0" className={`${inp} pr-8`} value={form['cuota_hipoteca_mensual'] ?? ''} placeholder="0" onChange={e => set('cuota_hipoteca_mensual', e.target.value)} />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-600">€/mes</span>
        </div>
      </div>
      <NumInput label="Valoración actual" value={form['valoracion_actual'] ?? ''} onChange={v => set('valoracion_actual', v)} hint="Tasación / estimación mercado" />
    </div>
  );
}

function FormAlternativo({ form, set }: { form: FormData; set: (k: string, v: string) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <label className={lbl}>Descripción de la operación</label>
        <textarea
          className={`${inp} resize-none h-20`}
          value={form['descripcion_operacion'] ?? ''}
          onChange={e => set('descripcion_operacion', e.target.value)}
          placeholder="Ej: Participación 30% en empresa X, earn-out vinculado a KPIs..."
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <NumInput label="Capital invertido por Alsari *" value={form['precio_adquisicion'] ?? ''} onChange={v => set('precio_adquisicion', v)} hint="Total desembolsado (sin deuda)" />
        <NumInput label="Retorno previsto total *" value={form['retorno_previsto_total'] ?? ''} onChange={v => set('retorno_previsto_total', v)} hint="Suma de todos los cobros esperados" />
        <NumInput label="Valoración actual participación" value={form['valoracion_actual'] ?? ''} onChange={v => set('valoracion_actual', v)} />
      </div>
    </div>
  );
}

// ── KPIs visuales por tipo ────────────────────────────────────────────────────

function KpisCV({ analisis, proyecto }: { analisis: AnalisisFinanciero; proyecto: ProyectoRow }) {
  const kpis = calcKpisCV(analisis, proyecto.fecha_inicio, proyecto.fecha_prevista_salida, null);
  const anos = duracionAnos(proyecto.fecha_inicio, proyecto.fecha_prevista_salida);

  return (
    <div className="space-y-4">
      {kpis.inversionTotal && (
        <div className="flex items-center gap-4 px-4 py-3 rounded-xl bg-zinc-800/40 border border-white/[0.06] text-xs text-zinc-400">
          <span>Equity Alsari: <strong className="text-white">{fmt(kpis.inversionTotal * (analisis.porcentaje_equity ?? 100) / 100)}</strong></span>
          <span className="text-zinc-600">·</span>
          <span>Deuda: <strong className="text-zinc-300">{fmt(kpis.inversionTotal * (1 - (analisis.porcentaje_equity ?? 100) / 100))}</strong></span>
          <span className="text-zinc-600">·</span>
          <span>Financiación propia: <strong className="text-zinc-300">{analisis.porcentaje_equity ?? 100}%</strong></span>
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Inversión total" value={kpis.inversionTotal ? fmt(kpis.inversionTotal) : '—'} sub="Todos los costes" />
        <KpiCard label="Margen bruto" value={kpis.margenBruto ? fmt(kpis.margenBruto) : '—'} sub={kpis.margenPct ? fmtPct(kpis.margenPct) + ' s/ venta' : undefined} semaforo={kpis.margenBruto !== null ? (kpis.margenBruto > 0 ? 'verde' : 'rojo') : 'neutro'} />
        <KpiCard label="TIR sobre equity" value={kpis.tirEquity !== null ? fmtPct(kpis.tirEquity) : '—'} sub={anos ? `${anos.toFixed(1)} años` : undefined} semaforo={semaforoTir(kpis.tirEquity)} />
        <KpiCard label="MOIC" value={kpis.moic ? fmtX(kpis.moic) : '—'} sub="Multiplicador equity" semaforo={kpis.moic !== null ? (kpis.moic >= 1.5 ? 'verde' : kpis.moic >= 1.2 ? 'ambar' : 'rojo') : 'neutro'} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <KpiCard label="VAN (equity)" value={kpis.van !== null ? fmt(kpis.van) : '—'} sub={`Tasa ${fmtPct(analisis.tasa_descuento ?? 0.08)}`} semaforo={kpis.van !== null ? (kpis.van > 0 ? 'verde' : 'rojo') : 'neutro'} />
        {kpis.ltv !== null && <KpiCard label="LTV" value={fmtPct(kpis.ltv)} sub="Deuda / coste activo" semaforo={kpis.ltv > 0.7 ? 'rojo' : kpis.ltv > 0.6 ? 'ambar' : 'verde'} />}
        {analisis.valoracion_actual && kpis.inversionTotal && (
          <KpiCard label="Margen latente" value={fmt(analisis.valoracion_actual - kpis.inversionTotal)} sub="Tasación vs inversión" semaforo={analisis.valoracion_actual > kpis.inversionTotal ? 'verde' : 'rojo'} />
        )}
      </div>
    </div>
  );
}

function KpisRentaView({ analisis }: { analisis: AnalisisFinanciero }) {
  const kpis = calcKpisRenta(analisis);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Inversión total" value={kpis.inversionTotal ? fmt(kpis.inversionTotal) : '—'} sub="Compra + gastos + CAPEX" />
        <KpiCard label="NOI anual" value={kpis.noIAnual !== null ? fmt(kpis.noIAnual) : '—'} sub="Renta − gastos operativos" semaforo={kpis.noIAnual !== null ? (kpis.noIAnual > 0 ? 'verde' : 'rojo') : 'neutro'} />
        <KpiCard label="Yield neto" value={kpis.yieldNeto !== null ? fmtPct(kpis.yieldNeto) : '—'} sub="NOI / inversión total" semaforo={semaforoYield(kpis.yieldNeto)} />
        <KpiCard label="Cash-on-cash" value={kpis.cashOnCash !== null ? fmtPct(kpis.cashOnCash) : '—'} sub="Cashflow neto / equity" semaforo={semaforoTir(kpis.cashOnCash)} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <KpiCard label="Yield bruto" value={kpis.yieldBruto !== null ? fmtPct(kpis.yieldBruto) : '—'} sub="Renta anual / precio compra" />
        {kpis.dscr !== null && (
          <KpiCard label="DSCR" value={fmtX(kpis.dscr)} sub="Cobertura servicio deuda" semaforo={kpis.dscr < 1 ? 'rojo' : kpis.dscr < 1.25 ? 'ambar' : 'verde'} />
        )}
        {kpis.paybackAnos !== null && (
          <KpiCard label="Payback equity" value={`${kpis.paybackAnos.toFixed(1)} años`} sub="Recuperación vía cashflow" semaforo={kpis.paybackAnos > 20 ? 'rojo' : kpis.paybackAnos > 12 ? 'ambar' : 'verde'} />
        )}
        {kpis.margenLatente !== null && (
          <KpiCard label="Margen latente" value={fmt(kpis.margenLatente)} sub="Tasación vs inversión" semaforo={kpis.margenLatente > 0 ? 'verde' : 'rojo'} />
        )}
        {kpis.ltv !== null && (
          <KpiCard label="LTV" value={fmtPct(kpis.ltv)} sub="Hipoteca / tasación" semaforo={kpis.ltv > 0.8 ? 'rojo' : kpis.ltv > 0.65 ? 'ambar' : 'verde'} />
        )}
      </div>
    </div>
  );
}

function KpisAlternativoView({ analisis, proyecto }: { analisis: AnalisisFinanciero; proyecto: ProyectoRow }) {
  const kpis = calcKpisAlternativo(analisis, proyecto.fecha_inicio, proyecto.fecha_prevista_salida);
  const anos = duracionAnos(proyecto.fecha_inicio, proyecto.fecha_prevista_salida);

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <KpiCard label="TIR sobre equity" value={kpis.tirEquity !== null ? fmtPct(kpis.tirEquity) : '—'} sub={anos ? `${anos.toFixed(1)} años` : undefined} semaforo={semaforoTir(kpis.tirEquity)} />
      <KpiCard label="MOIC" value={kpis.moic ? fmtX(kpis.moic) : '—'} sub="Multiplicador equity" semaforo={kpis.moic !== null ? (kpis.moic >= 2 ? 'verde' : kpis.moic >= 1.5 ? 'ambar' : 'rojo') : 'neutro'} />
      <KpiCard label="VAN" value={kpis.van !== null ? fmt(kpis.van) : '—'} sub={`Tasa ${fmtPct(analisis.tasa_descuento ?? 0.08)}`} semaforo={kpis.van !== null ? (kpis.van > 0 ? 'verde' : 'rojo') : 'neutro'} />
      {kpis.margenLatente !== null && (
        <KpiCard label="Margen latente" value={fmt(kpis.margenLatente)} sub="Tasación vs equity" semaforo={kpis.margenLatente > 0 ? 'verde' : 'rojo'} />
      )}
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────────────────────

const TIPO_LABEL: Record<TipoAnalisis, string> = {
  compra_venta:  'Compra / Venta',
  renta:         'Renta',
  alternativo:   'Alternativo',
  explotacion:   'Explotación',
  prestamo:      'Préstamo / Inversión',
  capex_interno: 'CAPEX Interno',
};

const TIPO_ICON: Record<TipoAnalisis, typeof TrendingUp> = {
  compra_venta:  TrendingUp,
  renta:         PiggyBank,
  alternativo:   BarChart3,
  explotacion:   Building2,
  prestamo:      Landmark,
  capex_interno: Wrench,
};

type Props = {
  proyecto: ProyectoRow;
};

function analisisToForm(a: AnalisisFinanciero): FormData {
  const numFields: (keyof AnalisisFinanciero)[] = [
    'porcentaje_equity','valoracion_actual','precio_adquisicion','gastos_adquisicion',
    'presupuesto_obra','gastos_venta','precio_venta_previsto',
    'coste_financiero_deuda','renta_mensual_bruta','gastos_operativos_anuales',
    'capex_inicial','deuda_hipotecaria','cuota_hipoteca_mensual','retorno_previsto_total',
  ];
  const form: FormData = {};
  for (const f of numFields) {
    const v = a[f];
    if (v != null) form[f] = String(v);
  }
  if (a.descripcion_operacion) form['descripcion_operacion'] = a.descripcion_operacion;
  return form;
}

function formToAnalisis(form: FormData, tipo: TipoAnalisis, proyectoId: string): AnalisisFinanciero {
  const numFields = [
    'porcentaje_equity','valoracion_actual','precio_adquisicion','gastos_adquisicion',
    'presupuesto_obra','gastos_venta','precio_venta_previsto',
    'coste_financiero_deuda','renta_mensual_bruta','gastos_operativos_anuales',
    'capex_inicial','deuda_hipotecaria','cuota_hipoteca_mensual','retorno_previsto_total',
  ];
  const result: AnalisisFinanciero = { proyecto_id: proyectoId, tipo_analisis: tipo };
  for (const f of numFields) {
    if (form[f] && form[f] !== '') (result as Record<string, unknown>)[f] = parseFloat(form[f]!);
  }
  if (form['descripcion_operacion']) result.descripcion_operacion = form['descripcion_operacion'];
  return result;
}

export function TabNumeros({ proyecto }: Props) {
  const [analisis, setAnalisis]   = useState<AnalisisFinanciero | null>(null);
  const [loading, setLoading]     = useState(true);
  const [editing, setEditing]     = useState(false);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');
  const [tipo, setTipo]           = useState<TipoAnalisis>('compra_venta');
  const [form, setForm]           = useState<FormData>({});

  useEffect(() => {
    getAnalisisFinanciero(proyecto.id_ref)
      .then(a => {
        if (a) { setAnalisis(a); setTipo(a.tipo_analisis); setForm(analisisToForm(a)); }
        else    { setEditing(true); }
      })
      .catch(() => setEditing(true))
      .finally(() => setLoading(false));
  }, [proyecto.id_ref]);

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  async function handleSave() {
    setSaving(true); setError('');
    try {
      const data = formToAnalisis(form, tipo, proyecto.id_ref);
      const saved = await upsertAnalisisFinanciero(data);
      setAnalisis(saved);
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return (
    <div className="flex justify-center py-20">
      <Loader2 size={20} className="animate-spin text-zinc-600" />
    </div>
  );

  const TipoIcon = TIPO_ICON[tipo] ?? null;

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-violet-500/10 border border-violet-500/20">
            {TipoIcon && <TipoIcon size={16} className="text-violet-400" />}
          </div>
          <div>
            <h2 className="text-sm font-black text-white">Análisis financiero</h2>
            <p className="text-xs text-zinc-500">{TIPO_LABEL[tipo]}</p>
          </div>
        </div>
        {analisis && !editing && (
          <button
            onClick={() => setEditing(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-zinc-400 hover:text-white border border-white/10 hover:border-white/20 rounded-lg transition-all"
          >
            <Pencil size={11} /> Editar parámetros
          </button>
        )}
      </div>

      {/* KPIs (modo lectura) */}
      {analisis && !editing && (
        <>
          {analisis.tipo_analisis === 'compra_venta' && <KpisCV analisis={analisis} proyecto={proyecto} />}
          {analisis.tipo_analisis === 'renta'        && <KpisRentaView analisis={analisis} />}
          {analisis.tipo_analisis === 'alternativo'  && <KpisAlternativoView analisis={analisis} proyecto={proyecto} />}
          {!proyecto.fecha_inicio && (
            <p className="text-xs text-amber-400 flex items-center gap-1.5">
              <AlertTriangle size={12} />
              Añade fechas de inicio y salida prevista al proyecto para calcular la TIR.
            </p>
          )}
        </>
      )}

      {/* Formulario (modo edición / primera vez) */}
      {editing && (
        <div className="rounded-2xl border border-white/[0.06] bg-zinc-900/40 p-6 space-y-6">
          {/* Selector de tipo (solo si es nuevo) */}
          {!analisis && (
            <div>
              <p className={lbl}>Tipo de proyecto</p>
              <div className="flex gap-2 flex-wrap">
                {(['compra_venta','renta','alternativo'] as TipoAnalisis[]).map(t => {
                  const Icon = TIPO_ICON[t] ?? null;
                  return (
                    <button
                      key={t} type="button"
                      onClick={() => setTipo(t)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                        tipo === t
                          ? 'bg-violet-600/15 border-violet-500/30 text-violet-300'
                          : 'border-white/10 text-zinc-400 hover:border-white/20 hover:text-zinc-200'
                      }`}
                    >
                      {Icon && <Icon size={13} />}
                      {TIPO_LABEL[t]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tipo === 'compra_venta' && <FormCV form={form} set={set} />}
          {tipo === 'renta'        && <FormRenta form={form} set={set} />}
          {tipo === 'alternativo'  && <FormAlternativo form={form} set={set} />}

          {error && (
            <p className="text-xs text-red-400 flex items-center gap-1.5">
              <AlertTriangle size={12} /> {error}
            </p>
          )}

          <div className="flex items-center gap-3">
            <button
              onClick={() => void handleSave()}
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 text-xs font-black uppercase tracking-widest bg-violet-600 hover:bg-violet-500 text-white rounded-xl transition-colors disabled:opacity-50"
            >
              {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              Guardar análisis
            </button>
            {analisis && (
              <button onClick={() => setEditing(false)} className="px-4 py-2.5 text-xs font-bold text-zinc-500 hover:text-zinc-300 transition-colors">
                Cancelar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
