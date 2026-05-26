import { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X, CheckCircle, XCircle, Loader2, ChevronDown, ExternalLink, AlertCircle, Info,
  Building2, UserCheck, Link2, Unlink, Search,
} from 'lucide-react';
import type {
  FacturaRecibida, ConfiguracionContabilidad, RolAprobacion, OcrConfianza,
  LineaAsiento, TipoOperacion,
} from '@alsari/types';
import {
  avanzarEstadoFactura, registrarCorreccionOcr, insertAsientoBorrador,
  searchPartidasPresupuesto, crearPagoDesdeFactura, desvincularFacturaDePresupuesto, marcarPagoComoPagado,
  type PartidaParaVincular,
} from '../lib/contabilidadApi';

// ── PGC catalog ───────────────────────────────────────────────────────────────

const CUENTAS_GASTO = [
  // ── Compras y aprovisionamientos (60) ────────────────────────────────────
  { codigo: '600', descripcion: 'Compras de mercaderías' },
  { codigo: '601', descripcion: 'Compras de materias primas' },
  { codigo: '602', descripcion: 'Compras de otros aprovisionamientos' },
  { codigo: '607', descripcion: 'Trabajos realizados por otras empresas' },
  // ── Variación de existencias (61) ─────────────────────────────────────────
  { codigo: '610', descripcion: 'Variación de existencias de mercaderías' },
  { codigo: '611', descripcion: 'Variación de existencias de materias primas' },
  // ── Servicios exteriores (62) ─────────────────────────────────────────────
  { codigo: '620', descripcion: 'Gastos de I+D del ejercicio' },
  { codigo: '621', descripcion: 'Arrendamientos y cánones' },
  { codigo: '622', descripcion: 'Reparaciones y conservación' },
  { codigo: '623', descripcion: 'Servicios de profesionales independientes' },
  { codigo: '624', descripcion: 'Transportes' },
  { codigo: '625', descripcion: 'Primas de seguros' },
  { codigo: '626', descripcion: 'Servicios bancarios y similares' },
  { codigo: '627', descripcion: 'Publicidad, propaganda y relaciones públicas' },
  { codigo: '628', descripcion: 'Suministros' },
  { codigo: '629', descripcion: 'Otros servicios' },
  // ── Tributos (63) ─────────────────────────────────────────────────────────
  { codigo: '630', descripcion: 'Impuesto sobre beneficios' },
  { codigo: '631', descripcion: 'Otros tributos' },
  { codigo: '634', descripcion: 'Ajustes negativos en la imposición indirecta' },
  { codigo: '636', descripcion: 'Devolución de impuestos' },
  // ── Gastos de personal (64) ───────────────────────────────────────────────
  { codigo: '640', descripcion: 'Sueldos y salarios' },
  { codigo: '641', descripcion: 'Indemnizaciones' },
  { codigo: '642', descripcion: 'Seguridad Social a cargo de la empresa' },
  { codigo: '643', descripcion: 'Retribuciones a largo plazo — aportación definida' },
  { codigo: '644', descripcion: 'Retribuciones a largo plazo — prestación definida' },
  { codigo: '649', descripcion: 'Otros gastos sociales' },
  // ── Otros gastos de gestión (65) ──────────────────────────────────────────
  { codigo: '650', descripcion: 'Pérdidas de créditos comerciales incobrables' },
  { codigo: '651', descripcion: 'Resultados de operaciones en común' },
  { codigo: '659', descripcion: 'Otras pérdidas en gestión corriente' },
  // ── Gastos financieros (66) ───────────────────────────────────────────────
  { codigo: '660', descripcion: 'Gastos financieros por actualización de provisiones' },
  { codigo: '661', descripcion: 'Intereses de obligaciones y bonos' },
  { codigo: '662', descripcion: 'Intereses de deudas' },
  { codigo: '663', descripcion: 'Pérdidas por valoración de instrumentos financieros' },
  { codigo: '664', descripcion: 'Dividendos de participaciones consideradas pasivos' },
  { codigo: '665', descripcion: 'Intereses por descuento de efectos y factoring' },
  { codigo: '666', descripcion: 'Pérdidas en participaciones y valores de deuda' },
  { codigo: '667', descripcion: 'Pérdidas de créditos' },
  { codigo: '668', descripcion: 'Diferencias negativas de cambio' },
  { codigo: '669', descripcion: 'Otros gastos financieros' },
  // ── Pérdidas procedentes de activos no corrientes (67) ───────────────────
  { codigo: '671', descripcion: 'Pérdidas del inmovilizado material' },
  { codigo: '672', descripcion: 'Pérdidas de inversiones inmobiliarias' },
  { codigo: '673', descripcion: 'Pérdidas de activos intangibles' },
  { codigo: '678', descripcion: 'Gastos excepcionales' },
  // ── Dotaciones para amortizaciones (68) ──────────────────────────────────
  { codigo: '680', descripcion: 'Amortización del inmovilizado intangible' },
  { codigo: '681', descripcion: 'Amortización del inmovilizado material' },
  { codigo: '682', descripcion: 'Amortización de inversiones inmobiliarias' },
  // ── Pérdidas por deterioro (69) ───────────────────────────────────────────
  { codigo: '690', descripcion: 'Deterioro del inmovilizado intangible' },
  { codigo: '691', descripcion: 'Deterioro del inmovilizado material' },
  { codigo: '692', descripcion: 'Deterioro de inversiones inmobiliarias' },
  { codigo: '693', descripcion: 'Deterioro de existencias' },
  { codigo: '694', descripcion: 'Deterioro de créditos por operaciones comerciales' },
  { codigo: '695', descripcion: 'Dotaciones a las provisiones' },
  { codigo: '696', descripcion: 'Deterioro de participaciones a largo plazo' },
  { codigo: '697', descripcion: 'Deterioro de créditos a largo plazo' },
  { codigo: '698', descripcion: 'Deterioro de participaciones a corto plazo' },
  { codigo: '699', descripcion: 'Deterioro de créditos a corto plazo' },
];

const TIPOS_IVA = [
  { value: '21', label: '21% — General' },
  { value: '10', label: '10% — Reducido' },
  { value: '5',  label: '5% — Reducido especial' },
  { value: '4',  label: '4% — Superreducido' },
  { value: '0',  label: '0% — Exento / ISP' },
];

const TIPOS_OPERACION: { value: TipoOperacion; label: string }[] = [
  { value: 'normal',                  label: 'Normal' },
  { value: 'inversion_sujeto_pasivo', label: 'Inversión del sujeto pasivo' },
  { value: 'exenta',                  label: 'Exenta de IVA (art. 20 LIVA)' },
  { value: 'no_sujeta',               label: 'No sujeta a IVA' },
  { value: 'suplido',                 label: 'Suplido' },
];

function sugerirCuenta(concepto: string, proveedor: string): string {
  const t = (concepto + ' ' + proveedor).toLowerCase();
  if (/arrendamiento|alquiler|c[aá]non/.test(t))                      return '621';
  if (/reparaci|reforma|obra|mantenimiento|rehabilitaci/.test(t))      return '622';
  if (/notari|abogad|asesor|gestor|consultor|honorario|arquitecto|ingenier|aparejador/.test(t)) return '623';
  if (/transporte|mensajer[ií]a|envio|env[ií]o|log[ií]stica/.test(t)) return '624';
  if (/seguro/.test(t))                                                return '625';
  if (/banco|comisi[oó]n|custodia|financier|interés|inter[eé]s/.test(t)) return '626';
  if (/publicidad|marketing|propaganda|relaciones p[uú]blicas/.test(t)) return '627';
  if (/agua|luz|electricidad|gas|suministro|energ[ií]a|tel[eé]fono|internet/.test(t)) return '628';
  if (/impuesto|ibi|tasa|tributo|licencia|gravamen/.test(t))           return '631';
  if (/sueldo|n[oó]mina|salario/.test(t))                             return '640';
  if (/indemnizaci/.test(t))                                           return '641';
  if (/seguridad social|ss |cotizaci/.test(t))                         return '642';
  if (/amortizaci[oó]n|depreciac/.test(t))                            return '681';
  if (/material|suministro|mercanc[ií]a|producto/.test(t))            return '600';
  return '629';
}

function buildLineasAsiento(
  cuentaGasto: string, base: number, cuotaIva: number,
  retencion: number, totalPagar: number,
  tipoOp: string, tivaNum: number,
): LineaAsiento[] {
  const desc = CUENTAS_GASTO.find(c => c.codigo === cuentaGasto)?.descripcion ?? 'Gasto';
  const lineas: LineaAsiento[] = [
    { cuenta_codigo: cuentaGasto, cuenta_descripcion: desc, debe: base, haber: 0 },
  ];

  if (tipoOp === 'inversion_sujeto_pasivo' && tivaNum > 0) {
    // ISP: el receptor auto-liquida el IVA — genera 472 y 477 por el mismo importe
    const ivaISP = +(base * tivaNum / 100).toFixed(2);
    lineas.push({ cuenta_codigo: '472', cuenta_descripcion: 'H.P. IVA soportado (ISP)', debe: ivaISP, haber: 0 });
    lineas.push({ cuenta_codigo: '477', cuenta_descripcion: 'H.P. IVA repercutido (ISP)', debe: 0, haber: ivaISP });
  } else if (cuotaIva > 0) {
    lineas.push({ cuenta_codigo: '472', cuenta_descripcion: 'H.P. IVA soportado', debe: cuotaIva, haber: 0 });
  }

  if (retencion > 0)
    lineas.push({ cuenta_codigo: '4751', cuenta_descripcion: 'H.P. retenciones IRPF', debe: 0, haber: retencion });
  lineas.push({ cuenta_codigo: '400', cuenta_descripcion: 'Proveedores', debe: 0, haber: totalPagar });
  return lineas;
}

// ── Auth helpers ──────────────────────────────────────────────────────────────

function detectarRol(email: string | null, config: ConfiguracionContabilidad | null): RolAprobacion | null {
  if (!email || !config) return null;
  if (email === config.email_guille) return 'guille';
  if (email === config.email_javi)   return 'javi';
  if (email === config.email_alicia) return 'alicia';
  return null;
}

function esTestMode(config: ConfiguracionContabilidad | null): boolean {
  if (!config) return true;
  return config.email_guille === config.email_javi && config.email_guille === config.email_alicia;
}

// ── OCR aggregate confidence ──────────────────────────────────────────────────

function calcOcrPct(c: OcrConfianza | null): number | null {
  if (!c) return null;
  const vals = Object.values(c).filter((v): v is number => typeof v === 'number');
  if (vals.length === 0) return null;
  return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100);
}

// ── Estado badge maps ─────────────────────────────────────────────────────────

const ESTADO_LABEL: Record<FacturaRecibida['estado'], string> = {
  borrador_ocr:   'Validación',
  revision_javi:  'Revisión',
  pendiente_pago: 'Pago pendiente',
  pagada:         'Pagada',
  rechazada:      'Rechazada',
};

const ESTADO_COLOR: Record<FacturaRecibida['estado'], string> = {
  borrador_ocr:   'bg-amber-500/10 text-amber-400 ring-1 ring-amber-500/20',
  revision_javi:  'bg-blue-500/10 text-blue-400 ring-1 ring-blue-500/20',
  pendiente_pago: 'bg-violet-500/10 text-violet-400 ring-1 ring-violet-500/20',
  pagada:         'bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20',
  rechazada:      'bg-red-500/10 text-red-400 ring-1 ring-red-500/20',
};

// ── Field — lectura elegante, edición discreta ────────────────────────────────

function Field({
  label, value, onChange, type = 'text', disabled = false, required = false,
}: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; disabled?: boolean; required?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const isEmpty = !value;

  return (
    <div className="group">
      <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1 leading-none">
        {label}{required && <span className="text-red-400/70 ml-0.5">*</span>}
      </p>
      <div className={`
        relative rounded-md transition-all duration-150
        ${focused
          ? 'ring-1 ring-white/15 bg-white/[0.04]'
          : 'ring-0 bg-transparent hover:bg-white/[0.02]'
        }
        ${disabled ? 'opacity-40 pointer-events-none' : ''}
      `}>
        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          disabled={disabled}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={`
            w-full h-8 px-2 bg-transparent text-sm font-medium
            focus:outline-none [color-scheme:dark]
            ${isEmpty && !focused ? 'text-zinc-600' : 'text-white'}
            placeholder:text-zinc-600
          `}
          placeholder="—"
        />
      </div>
    </div>
  );
}

// ── Select Field — portal-based (evita fondo blanco en Chrome/Windows) ────────

function SelectField({
  label, value, onChange, options, disabled = false, hint, searchable = false,
}: {
  label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean; hint?: string | undefined; searchable?: boolean;
}) {
  const [open, setOpen]       = useState(false);
  const [q, setQ]             = useState('');
  const [pos, setPos]         = useState({ top: 0, left: 0, width: 0 });
  const btnRef                = useRef<HTMLButtonElement>(null);
  const searchRef             = useRef<HTMLInputElement>(null);
  const selectedLabel         = options.find(o => o.value === value)?.label ?? '';

  const filtered = searchable && q
    ? options.filter(o => o.label.toLowerCase().includes(q.toLowerCase()) || o.value.includes(q))
    : options;

  function openMenu() {
    if (disabled || !btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const menuH = Math.min(filtered.length * 36 + (searchable ? 44 : 0) + 8, 320);
    const top = (window.innerHeight - r.bottom) < menuH ? r.top - menuH - 4 : r.bottom + 4;
    setPos({ top, left: r.left, width: r.width });
    setQ('');
    setOpen(true);
  }

  useEffect(() => {
    if (open && searchable) setTimeout(() => searchRef.current?.focus(), 10);
  }, [open, searchable]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener('scroll', close, { capture: true, passive: true });
    return () => window.removeEventListener('scroll', close, { capture: true });
  }, [open]);

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <p className="text-[10px] uppercase tracking-widest text-zinc-500 leading-none">{label}</p>
        {hint && <span className="text-[9px] text-blue-400/70 tracking-wide">{hint}</span>}
      </div>
      <button
        ref={btnRef}
        type="button"
        disabled={disabled}
        onMouseDown={e => { e.preventDefault(); if (open) setOpen(false); else openMenu(); }}
        className={`w-full flex items-center justify-between h-8 px-2 rounded-md text-sm font-medium transition-all duration-150
          ${open ? 'ring-1 ring-white/15 bg-white/[0.04]' : 'bg-transparent hover:bg-white/[0.02]'}
          ${disabled ? 'opacity-40 pointer-events-none' : ''}`}
      >
        <span className={selectedLabel ? 'text-white' : 'text-zinc-600'}>{selectedLabel || '—'}</span>
        <ChevronDown size={11} className="text-zinc-500 ml-2 shrink-0" />
      </button>

      {open && createPortal(
        <>
          <div className="fixed inset-0 z-[9998]" onMouseDown={() => setOpen(false)} />
          <div
            style={{ top: pos.top, left: pos.left, width: pos.width }}
            className="fixed z-[9999] bg-zinc-900 border border-white/10 rounded-lg shadow-2xl flex flex-col max-h-[320px]"
          >
            {searchable && (
              <div className="px-2 pt-2 pb-1 shrink-0">
                <input
                  ref={searchRef}
                  type="text"
                  value={q}
                  onChange={e => setQ(e.target.value)}
                  onMouseDown={e => e.stopPropagation()}
                  placeholder="Buscar cuenta..."
                  className="w-full px-2.5 py-1.5 bg-zinc-800 border border-white/[0.08] rounded-md text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-white/20"
                />
              </div>
            )}
            <div className="overflow-y-auto flex-1 py-1">
              {filtered.length === 0 ? (
                <p className="px-3 py-2 text-xs text-zinc-600">Sin resultados</p>
              ) : filtered.map(o => (
                <button
                  key={o.value}
                  type="button"
                  onMouseDown={e => { e.stopPropagation(); onChange(o.value); setOpen(false); setQ(''); }}
                  className={`w-full text-left px-3 py-2 text-sm transition-colors
                    ${o.value === value
                      ? 'bg-white/[0.08] text-white font-medium'
                      : 'text-zinc-300 hover:bg-white/[0.04] hover:text-white'}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}

// ── Section divider ───────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] uppercase tracking-widest text-zinc-600 pb-3">{children}</p>
  );
}

// ── Props / DraftForm ─────────────────────────────────────────────────────────

type Props = {
  factura: FacturaRecibida;
  config: ConfiguracionContabilidad | null;
  userEmail: string | null;
  isPrivateMode: boolean;
  sociedades?: { id: string; nombre: string }[] | undefined;
  onClose: () => void;
  onUpdate: (f: FacturaRecibida) => void;
};

type DraftForm = {
  sociedad_id_ref: string;
  proveedor_nombre: string;
  proveedor_nif: string;
  numero_factura: string;
  fecha_factura: string;
  fecha_vencimiento: string;
  base_imponible: string;
  tipo_iva: string;
  cuota_iva: string;
  retencion_pct: string;
  retencion_importe: string;
  total: string;
  concepto: string;
  cuenta_gasto: string;
  tipo_operacion: string;
  notas: string;
};

// ── Component ─────────────────────────────────────────────────────────────────

export function FacturaReviewPanel({
  factura, config, userEmail, isPrivateMode, sociedades, onClose, onUpdate,
}: Props) {
  const rol  = detectarRol(userEmail, config);
  const test = esTestMode(config);
  const c    = factura.ocr_confianza as OcrConfianza | null;
  const ocrPct = calcOcrPct(c);

  const [saving, setSaving]               = useState(false);
  const [error, setError]                 = useState<string | null>(null);
  const [rechazando, setRechazando]       = useState(false);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [showVincular, setShowVincular]       = useState(false);
  const [partidas, setPartidas]               = useState<PartidaParaVincular[]>([]);
  const [loadingPartidas, setLoadingPartidas] = useState(false);
  const [queryPartidas, setQueryPartidas]     = useState('');
  const [vincularando, setVincularando]       = useState(false);
  const [partidaVinculada, setPartidaVinculada] = useState<PartidaParaVincular | null>(null);
  const [expandedGroups, setExpandedGroups]     = useState<Set<string>>(new Set());

  const sugerida = sugerirCuenta(factura.concepto ?? '', factura.proveedor_nombre);
  const sociedadNombre = sociedades?.find(s => s.id === factura.sociedad_id_ref)?.nombre ?? null;

  // Cargar partidas cuando se abre el modal
  useEffect(() => {
    if (!showVincular) return;
    setLoadingPartidas(true);
    searchPartidasPresupuesto()
      .then(rows => { setPartidas(rows); setLoadingPartidas(false); })
      .catch(() => setLoadingPartidas(false));
  }, [showVincular]);

  const partidasFiltered = useMemo(() => {
    const q = queryPartidas.toLowerCase();
    if (!q) return partidas;
    return partidas.filter(p =>
      p.presupuesto_nombre.toLowerCase().includes(q) ||
      p.descripcion.toLowerCase().includes(q) ||
      p.capitulo_nombre.toLowerCase().includes(q) ||
      (p.proyecto_nombre?.toLowerCase().includes(q) ?? false) ||
      (p.proveedor_esperado?.toLowerCase().includes(q) ?? false),
    );
  }, [partidas, queryPartidas]);

  const grouped = useMemo(() => {
    const map = new Map<string, { key: string; capitulo: string; presupuesto: string; partidas: PartidaParaVincular[] }>();
    for (const p of partidasFiltered) {
      const key = `${p.presupuesto_id}__${p.capitulo_id}`;
      if (!map.has(key)) map.set(key, { key, capitulo: p.capitulo_nombre, presupuesto: p.presupuesto_nombre, partidas: [] });
      map.get(key)!.partidas.push(p);
    }
    return Array.from(map.values());
  }, [partidasFiltered]);

  useEffect(() => {
    setExpandedGroups(queryPartidas ? new Set(grouped.map(g => g.key)) : new Set());
  }, [queryPartidas, grouped]);

  async function handleVincularPartida(partida: PartidaParaVincular) {
    setVincularando(true);
    setError(null);
    try {
      const pago = await crearPagoDesdeFactura(partida, {
        id: factura.id,
        base_imponible: factura.base_imponible,
        tipo_iva: factura.tipo_iva,
        fecha_factura: factura.fecha_factura,
        fecha_vencimiento: factura.fecha_vencimiento,
        numero_factura: factura.numero_factura,
        proveedor_nombre: factura.proveedor_nombre,
        estado: factura.estado,
      });
      setPartidaVinculada(partida);
      setShowVincular(false);
      setQueryPartidas('');
      setExpandedGroups(new Set());
      onUpdate({ ...factura, presupuesto_pago_id: pago.id });
    } catch (e) {
      setShowVincular(false);
      setError(e instanceof Error ? e.message : 'Error al crear el pago en presupuesto');
    }
    setVincularando(false);
  }

  async function handleDesvincular() {
    if (!factura.presupuesto_pago_id) return;
    await desvincularFacturaDePresupuesto(factura.id, factura.presupuesto_pago_id).catch(() => {});
    setPartidaVinculada(null);
    onUpdate({ ...factura, presupuesto_pago_id: null });
  }

  const [form, setForm] = useState<DraftForm>({
    sociedad_id_ref:   factura.sociedad_id_ref,
    proveedor_nombre:  factura.proveedor_nombre,
    proveedor_nif:     factura.proveedor_nif     ?? '',
    numero_factura:    factura.numero_factura     ?? '',
    fecha_factura:     factura.fecha_factura,
    fecha_vencimiento: factura.fecha_vencimiento  ?? '',
    base_imponible:    String(factura.base_imponible),
    tipo_iva:          String(factura.tipo_iva),
    cuota_iva:         String(factura.cuota_iva),
    retencion_pct:     String(factura.retencion_pct),
    retencion_importe: String(factura.retencion_importe),
    total:             String(factura.total),
    concepto:          factura.concepto    ?? '',
    cuenta_gasto:      factura.cuenta_gasto ?? sugerida,
    tipo_operacion:    factura.tipo_operacion ?? 'normal',
    notas:             factura.notas       ?? '',
  });

  const set = (k: keyof DraftForm) => (v: string) => setForm(f => ({ ...f, [k]: v }));
  const isReadOnly = factura.estado === 'pagada' || factura.estado === 'rechazada';

  // Cuando cambia tipo_operacion: auto-ajustar cuota_iva y tipo_iva
  function handleTipoOpChange(v: string) {
    setForm(f => {
      const next = { ...f, tipo_operacion: v };
      if (v === 'exenta' || v === 'no_sujeta' || v === 'suplido') {
        next.tipo_iva  = '0';
        next.cuota_iva = '0';
      } else if (v === 'inversion_sujeto_pasivo') {
        next.cuota_iva = '0'; // cuota_iva = 0 en la factura (el receptor la auto-liquida)
      }
      return next;
    });
  }

  // Live totals
  const base      = parseFloat(form.base_imponible)   || 0;
  const cuotaIva  = parseFloat(form.cuota_iva)         || 0;
  const ret       = parseFloat(form.retencion_importe) || 0;
  const total     = parseFloat(form.total)             || 0;
  const totalPagar = total - ret;
  const tivaNum   = parseFloat(form.tipo_iva)          || 0;

  // Live asiento preview
  const asientoLineas = useMemo(
    () => buildLineasAsiento(form.cuenta_gasto, base, cuotaIva, ret, totalPagar, form.tipo_operacion, tivaNum),
    [form.cuenta_gasto, base, cuotaIva, ret, totalPagar, form.tipo_operacion, tivaNum],
  );

  const fmt = (n: number) => isPrivateMode ? '****'
    : n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

  // ── Actions ────────────────────────────────────────────────────────────────

  async function registrarCorrecciones(f: DraftForm) {
    const raw = factura.ocr_raw as Record<string, unknown> | null;
    if (!raw) return;
    const campos: (keyof DraftForm)[] = [
      'proveedor_nombre', 'proveedor_nif', 'numero_factura', 'fecha_factura',
      'fecha_vencimiento', 'base_imponible', 'tipo_iva', 'cuota_iva',
      'retencion_pct', 'retencion_importe', 'total', 'concepto',
    ];
    await Promise.allSettled(campos.map(campo => {
      const ocrVal = String(raw[campo] ?? '');
      return registrarCorreccionOcr(campo, ocrVal === f[campo] || (!ocrVal && !f[campo]));
    }));
  }

  function buildUpdates() {
    return {
      ...(form.sociedad_id_ref ? { sociedad_id_ref: form.sociedad_id_ref } : {}),
      proveedor_nombre:  form.proveedor_nombre.trim() || 'Desconocido',
      ...(form.proveedor_nif     ? { proveedor_nif:     form.proveedor_nif }     : {}),
      ...(form.numero_factura    ? { numero_factura:    form.numero_factura }    : {}),
      ...(form.fecha_vencimiento ? { fecha_vencimiento: form.fecha_vencimiento } : {}),
      ...(form.concepto          ? { concepto:          form.concepto }          : {}),
      ...(form.notas             ? { notas:             form.notas }             : {}),
      fecha_factura:     form.fecha_factura,
      base_imponible:    base,
      tipo_iva:          tivaNum,
      cuota_iva:         cuotaIva,
      retencion_pct:     parseFloat(form.retencion_pct) || 0,
      retencion_importe: ret,
      total,
      total_a_pagar:     totalPagar,
      cuenta_gasto:      form.cuenta_gasto || null,
      tipo_operacion:    (form.tipo_operacion as TipoOperacion) || 'normal',
    } as Partial<Omit<FacturaRecibida, 'id' | 'created_at' | 'updated_at'>>;
  }

  async function handleAprobar() {
    setSaving(true);
    setError(null);
    try {
      await registrarCorrecciones(form);
      const updates = buildUpdates();
      const umbral  = config?.umbral_aprobacion_javi ?? 1000;

      const nuevoEstado: FacturaRecibida['estado'] = factura.estado === 'revision_javi'
        ? 'pendiente_pago'
        : total > umbral ? 'revision_javi' : 'pendiente_pago';

      await avanzarEstadoFactura(factura.id, nuevoEstado, updates);

      onUpdate({ ...factura, ...updates, estado: nuevoEstado });

      // Asiento borrador (no-crítico)
      try {
        const totalDebe  = asientoLineas.reduce((s, l) => s + l.debe,  0);
        const totalHaber = asientoLineas.reduce((s, l) => s + l.haber, 0);
        await insertAsientoBorrador({
          sociedad_id_ref:     factura.sociedad_id_ref,
          fecha:               form.fecha_factura,
          numero:              null,
          concepto:            `Fra. ${form.numero_factura || factura.id.slice(0, 8)} — ${form.proveedor_nombre}`,
          lineas:              asientoLineas,
          total_debe:          totalDebe,
          total_haber:         totalHaber,
          estado:              'borrador',
          movimiento_id:       null,
          factura_recibida_id: factura.id,
          factura_emitida_id:  null,
        });
      } catch (asientoErr) {
        console.error('Asiento borrador no creado (no crítico):', asientoErr);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al procesar la factura');
    } finally {
      setSaving(false);
    }
  }

  async function handlePagar() {
    setSaving(true);
    setError(null);
    try {
      const ops: Promise<void>[] = [avanzarEstadoFactura(factura.id, 'pagada')];
      if (factura.presupuesto_pago_id) ops.push(marcarPagoComoPagado(factura.presupuesto_pago_id));
      await Promise.all(ops);
      onUpdate({ ...factura, estado: 'pagada' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al marcar como pagada');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmarRechazo() {
    if (!motivoRechazo.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const notaRechazo = `[RECHAZADA en ${ESTADO_LABEL[factura.estado]}] ${motivoRechazo.trim()}`;
      await avanzarEstadoFactura(factura.id, 'rechazada', {
        notas: factura.notas ? `${factura.notas}\n${notaRechazo}` : notaRechazo,
      });
      onUpdate({
        ...factura,
        estado: 'rechazada',
        notas: factura.notas ? `${factura.notas}\n${notaRechazo}` : notaRechazo,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al rechazar la factura');
    } finally {
      setSaving(false);
      setRechazando(false);
    }
  }

  // ── Permisos ───────────────────────────────────────────────────────────────

  const puedeAprobar =
    (factura.estado === 'borrador_ocr'  && (rol === 'guille' || test)) ||
    (factura.estado === 'revision_javi' && (rol === 'guille' || rol === 'javi' || test));
  const puedePagar    = factura.estado === 'pendiente_pago' && (rol === 'alicia' || test);
  const puedeRechazar = !isReadOnly && (puedeAprobar || puedePagar) && !rechazando;

  const labelAprobar = factura.estado === 'revision_javi' ? 'Aprobar revisión' : 'Dar visto bueno';

  // ISP: cuota_iva = 0 pero tipo_iva indica el % que el receptor auto-liquida
  const ivaISPEfectivo = form.tipo_operacion === 'inversion_sujeto_pasivo'
    ? +(base * tivaNum / 100).toFixed(2)
    : null;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full bg-zinc-900">

      {/* ── Header ── */}
      <div className="px-6 pt-5 pb-4 border-b border-white/[0.06] shrink-0">
        <div className="flex items-start justify-between gap-3">

          {/* Identidad + importe */}
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-widest text-zinc-600 mb-1 font-mono">
              {factura.proveedor_nif ?? '—'}
            </p>
            <h2 className="text-base font-semibold text-white leading-snug mb-3 truncate">
              {factura.proveedor_nombre}
            </h2>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-2xl font-light text-white tracking-tight">
                {isPrivateMode ? '€ ****' : fmt(factura.total)}
              </span>
              <span className={`inline-flex items-center text-[10px] font-medium px-2 py-0.5 rounded-md ${ESTADO_COLOR[factura.estado]}`}>
                {ESTADO_LABEL[factura.estado]}
              </span>
            </div>

            {/* Metadatos: fecha, OCR %, sociedad, contacto */}
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <span className="text-[11px] text-zinc-600">{factura.fecha_factura}</span>
              {ocrPct !== null && !isReadOnly && (
                <span className="text-[10px] text-zinc-600">OCR {ocrPct}%</span>
              )}
              {sociedadNombre && (
                <span className="inline-flex items-center gap-1 text-[10px] text-zinc-500">
                  <Building2 size={10} className="shrink-0" />
                  {sociedadNombre}
                </span>
              )}
              {factura.contacto_id && (
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-500/70">
                  <UserCheck size={10} className="shrink-0" />
                  Contacto vinculado
                </span>
              )}
            </div>
          </div>

          {/* Acciones de cabecera */}
          <div className="flex items-center gap-1.5 shrink-0 -mt-0.5">
            {factura.archivo_url && (
              <a
                href={factura.archivo_url}
                target="_blank"
                rel="noreferrer"
                title="Ver PDF original"
                className="p-1.5 text-zinc-600 hover:text-zinc-300 transition-colors rounded-md hover:bg-white/5"
              >
                <ExternalLink size={14} />
              </a>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-zinc-600 hover:text-zinc-300 transition-colors rounded-md hover:bg-white/5"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Error banner ── */}
      {error && (
        <div className="mx-5 mt-4 flex items-start gap-2.5 bg-red-500/8 border border-red-500/15 rounded-lg px-3.5 py-2.5 shrink-0">
          <AlertCircle size={13} className="text-red-400 mt-0.5 shrink-0" />
          <p className="text-xs text-red-300/90 leading-relaxed flex-1">{error}</p>
          <button onClick={() => setError(null)} className="text-red-500/60 hover:text-red-400 shrink-0 transition-colors">
            <X size={11} />
          </button>
        </div>
      )}

      {/* ── Scrollable body ── */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

        {/* Proveedor */}
        <div className="space-y-4">
          <SectionLabel>Proveedor</SectionLabel>
          <div className="grid grid-cols-2 gap-x-4 gap-y-4">
            <Field label="Nombre" value={form.proveedor_nombre} onChange={set('proveedor_nombre')}
              required disabled={isReadOnly} />
            <Field label="NIF / CIF" value={form.proveedor_nif} onChange={set('proveedor_nif')}
              disabled={isReadOnly} />
          </div>
          {/* Receptor detectado por OCR */}
          {factura.receptor_nombre_ocr && (
            <div className="flex items-start gap-2 text-[10px] text-zinc-600">
              <Building2 size={11} className="mt-0.5 shrink-0" />
              <span>Facturado a: <span className="text-zinc-400">{factura.receptor_nombre_ocr}</span>
                {factura.receptor_nif_ocr && <span className="ml-1 font-mono">({factura.receptor_nif_ocr})</span>}
              </span>
            </div>
          )}
        </div>

        <hr className="border-white/[0.06]" />

        {/* Factura */}
        <div className="space-y-4">
          <SectionLabel>Factura</SectionLabel>
          {sociedades && sociedades.length > 0 && (
            <SelectField
              label="Sociedad receptora"
              value={form.sociedad_id_ref}
              onChange={set('sociedad_id_ref')}
              options={sociedades.map(s => ({ value: s.id, label: s.nombre }))}
              disabled={isReadOnly}
            />
          )}
          <div className="grid grid-cols-3 gap-x-4 gap-y-4">
            <Field label="Nº factura" value={form.numero_factura} onChange={set('numero_factura')}
              disabled={isReadOnly} />
            <Field label="Fecha emisión" value={form.fecha_factura} onChange={set('fecha_factura')}
              type="date" required disabled={isReadOnly} />
            <Field label="Vencimiento" value={form.fecha_vencimiento} onChange={set('fecha_vencimiento')}
              type="date" disabled={isReadOnly} />
          </div>
          <Field label="Concepto" value={form.concepto} onChange={set('concepto')}
            disabled={isReadOnly} />
        </div>

        <hr className="border-white/[0.06]" />

        {/* Importes */}
        <div className="space-y-4">
          <SectionLabel>Importes</SectionLabel>

          {/* Tipo de operación */}
          <SelectField
            label="Tipo de operación"
            value={form.tipo_operacion}
            onChange={handleTipoOpChange}
            options={TIPOS_OPERACION.map(o => ({ value: o.value, label: o.label }))}
            disabled={isReadOnly}
          />

          {/* Banner ISP */}
          {form.tipo_operacion === 'inversion_sujeto_pasivo' && (
            <div className="flex items-start gap-2.5 bg-amber-500/6 border border-amber-500/15 rounded-lg px-3 py-2.5">
              <Info size={12} className="text-amber-400 mt-0.5 shrink-0" />
              <div className="space-y-0.5">
                <p className="text-[11px] font-medium text-amber-300">Inversión del sujeto pasivo</p>
                <p className="text-[10px] text-amber-400/70 leading-relaxed">
                  El proveedor no carga IVA en la factura. Tú debes auto-liquidarlo al {tivaNum}%
                  {ivaISPEfectivo !== null && ivaISPEfectivo > 0 && ` — importe: ${fmt(ivaISPEfectivo)}`}.
                  Se generan los apuntes 472 y 477 en el asiento.
                </p>
              </div>
            </div>
          )}

          {/* Banner Suplido */}
          {form.tipo_operacion === 'suplido' && (
            <div className="flex items-start gap-2.5 bg-zinc-500/6 border border-white/[0.06] rounded-lg px-3 py-2.5">
              <Info size={12} className="text-zinc-500 mt-0.5 shrink-0" />
              <p className="text-[10px] text-zinc-500 leading-relaxed">
                Suplido: gasto pagado por cuenta del cliente, no sujeto a IVA ni deducible como gasto propio.
              </p>
            </div>
          )}

          <div className="grid grid-cols-3 gap-x-4 gap-y-4">
            <Field label="Base imponible" value={form.base_imponible} onChange={v => {
              set('base_imponible')(v);
              const b = parseFloat(v) || 0;
              const tiva = parseFloat(form.tipo_iva) || 0;
              const sinI = form.tipo_operacion !== 'normal';
              if (!sinI)
                setForm(f => ({ ...f, base_imponible: v, cuota_iva: String(+(b * tiva / 100).toFixed(2)) }));
            }} type="number" required disabled={isReadOnly} />

            <SelectField
              label="IVA %"
              value={form.tipo_iva}
              onChange={v => {
                const tiva = parseFloat(v) || 0;
                const b = parseFloat(form.base_imponible) || 0;
                const sinI = form.tipo_operacion !== 'normal';
                setForm(f => ({
                  ...f,
                  tipo_iva: v,
                  cuota_iva: sinI ? '0' : String(+(b * tiva / 100).toFixed(2)),
                }));
              }}
              options={TIPOS_IVA}
              disabled={isReadOnly}
            />

            <Field label="Cuota IVA" value={form.cuota_iva} onChange={set('cuota_iva')}
              type="number"
              disabled={isReadOnly || form.tipo_operacion === 'inversion_sujeto_pasivo'
                || form.tipo_operacion === 'exenta' || form.tipo_operacion === 'no_sujeta'
                || form.tipo_operacion === 'suplido'} />

            <Field label="Retención %" value={form.retencion_pct} onChange={v => {
              const rpct = parseFloat(v) || 0;
              set('retencion_pct')(v);
              set('retencion_importe')(String(+(base * rpct / 100).toFixed(2)));
            }} type="number" disabled={isReadOnly} />
            <Field label="Retención €" value={form.retencion_importe} onChange={set('retencion_importe')}
              type="number" disabled={isReadOnly} />
            <Field label="Total factura" value={form.total} onChange={set('total')}
              type="number" required disabled={isReadOnly} />
          </div>

          {/* Total a pagar */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-[10px] uppercase tracking-widest text-zinc-500">Total a pagar</span>
            <span className="text-sm font-semibold text-white tabular-nums">{fmt(totalPagar)}</span>
          </div>
        </div>

        <hr className="border-white/[0.06]" />

        {/* Asiento contable */}
        <div className="space-y-4">
          <SectionLabel>Asiento contable</SectionLabel>

          <SelectField
            label="Cuenta de gasto"
            value={form.cuenta_gasto}
            onChange={set('cuenta_gasto')}
            options={CUENTAS_GASTO.map(cc => ({ value: cc.codigo, label: `${cc.codigo} — ${cc.descripcion}` }))}
            disabled={isReadOnly}
            hint={form.cuenta_gasto === sugerida ? 'sugerida por OCR' : undefined}
            searchable
          />

          {/* Tabla minimal */}
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="text-left pb-2 text-[9px] uppercase tracking-widest text-zinc-600 font-normal">Cuenta</th>
                <th className="text-right pb-2 text-[9px] uppercase tracking-widest text-zinc-600 font-normal w-20">Debe</th>
                <th className="text-right pb-2 text-[9px] uppercase tracking-widest text-zinc-600 font-normal w-20">Haber</th>
              </tr>
            </thead>
            <tbody>
              {asientoLineas.map((l, i) => (
                <tr key={i} className="border-b border-white/[0.04] last:border-0">
                  <td className="py-2.5">
                    <span className="font-mono text-zinc-300 text-[11px]">{l.cuenta_codigo}</span>
                    <span className="text-zinc-500 ml-2">{l.cuenta_descripcion}</span>
                  </td>
                  <td className="py-2.5 text-right font-mono text-zinc-300">
                    {l.debe > 0 ? fmt(l.debe) : <span className="text-zinc-700">—</span>}
                  </td>
                  <td className="py-2.5 text-right font-mono text-zinc-500">
                    {l.haber > 0 ? fmt(l.haber) : <span className="text-zinc-700">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!isReadOnly && (
            <p className="text-[10px] text-zinc-700">Se creará en Diario Borrador al dar visto bueno.</p>
          )}
        </div>

        <hr className="border-white/[0.06]" />

        {/* Vinculación a presupuesto */}
        <div className="space-y-3">
          <SectionLabel>Presupuesto</SectionLabel>

          {(partidaVinculada ?? factura.presupuesto_pago_id) ? (
            <div className="flex items-center gap-3">
              <div className="flex-1 flex items-center gap-2 px-3 py-2.5 rounded-lg bg-blue-500/8 border border-blue-500/15">
                <Link2 size={12} className="text-blue-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-blue-300 truncate">
                    {partidaVinculada
                      ? `${partidaVinculada.presupuesto_nombre} · ${partidaVinculada.descripcion}`
                      : 'Vinculada a partida de presupuesto'
                    }
                  </p>
                  {partidaVinculada && (
                    <p className="text-[10px] text-blue-400/60">{partidaVinculada.capitulo_nombre}</p>
                  )}
                </div>
              </div>
              <button
                onClick={() => void handleDesvincular()}
                className="p-2 text-zinc-600 hover:text-rose-400 transition-colors rounded-md hover:bg-rose-500/10"
                title="Desvincular y eliminar pago creado"
              >
                <Unlink size={13} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowVincular(true)}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-dashed border-white/[0.1] text-xs font-medium text-zinc-500 hover:text-blue-400 hover:border-blue-500/30 hover:bg-blue-500/5 transition-all"
            >
              <Link2 size={12} /> Enfrentar a partida de presupuesto
            </button>
          )}

          {/* Modal búsqueda de partidas */}
          {showVincular && createPortal(
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <div className="w-full max-w-lg bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-white/[0.06] flex items-center gap-3">
                  <Link2 size={15} className="text-blue-400 shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-white">Enfrentar a partida de presupuesto</p>
                    <p className="text-[11px] text-zinc-500 truncate">
                      {factura.proveedor_nombre} · {fmt(factura.total_a_pagar)}
                      {' · '}Se creará un pago en la partida seleccionada
                    </p>
                  </div>
                  <button onClick={() => { setShowVincular(false); setQueryPartidas(''); setExpandedGroups(new Set()); }} className="p-1 text-zinc-600 hover:text-white transition-colors">
                    <X size={14} />
                  </button>
                </div>
                <div className="px-4 py-3 border-b border-white/[0.04]">
                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="text"
                      placeholder="Buscar partida, presupuesto o proyecto..."
                      value={queryPartidas}
                      onChange={e => setQueryPartidas(e.target.value)}
                      className="w-full pl-8 pr-4 py-2 bg-zinc-800/60 border border-white/[0.06] rounded-xl text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/40 transition-all"
                      autoFocus
                    />
                  </div>
                </div>
                <div className="overflow-y-auto max-h-72">
                  {loadingPartidas ? (
                    <div className="flex items-center justify-center py-10">
                      <Loader2 size={18} className="animate-spin text-blue-400" />
                    </div>
                  ) : partidasFiltered.length === 0 ? (
                    <div className="py-10 text-center text-zinc-600 text-sm">Sin partidas disponibles</div>
                  ) : grouped.map(group => (
                    <div key={group.key} className="border-b border-white/[0.04] last:border-0">
                      {/* Capítulo header */}
                      <button
                        onClick={() => setExpandedGroups(prev => {
                          const next = new Set(prev);
                          if (next.has(group.key)) next.delete(group.key); else next.add(group.key);
                          return next;
                        })}
                        className="w-full flex items-center gap-3 px-5 py-3 text-left hover:bg-white/[0.02] transition-colors"
                      >
                        <ChevronDown
                          size={12}
                          className={`text-zinc-500 shrink-0 transition-transform duration-150 ${expandedGroups.has(group.key) ? '' : '-rotate-90'}`}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-zinc-200">{group.capitulo}</p>
                          <p className="text-[10px] text-zinc-600 truncate">
                            {group.presupuesto} · {group.partidas.length} partida{group.partidas.length !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </button>
                      {/* Partidas expandidas */}
                      {expandedGroups.has(group.key) && (
                        <div className="border-t border-white/[0.04]">
                          {group.partidas.map(p => (
                            <button
                              key={p.id}
                              disabled={vincularando}
                              onClick={() => void handleVincularPartida(p)}
                              className="w-full flex items-center gap-3 pl-11 pr-5 py-3 text-left border-b border-white/[0.03] last:border-0 hover:bg-blue-500/5 hover:border-blue-500/10 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-zinc-200 truncate">{p.descripcion}</p>
                                {p.proveedor_esperado && (
                                  <p className="text-[10px] text-zinc-600 truncate">{p.proveedor_esperado}</p>
                                )}
                              </div>
                              <div className="shrink-0 text-right">
                                <p className="text-sm font-semibold text-white">{fmt(p.importe_presupuestado)}</p>
                                {p.tipo_iva > 0 && (
                                  <p className="text-[10px] text-amber-400/70">IVA {p.tipo_iva}%</p>
                                )}
                              </div>
                              {vincularando
                                ? <Loader2 size={13} className="animate-spin text-blue-400 shrink-0" />
                                : <ChevronDown size={13} className="text-zinc-600 shrink-0 -rotate-90" />
                              }
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>,
            document.body,
          )}
        </div>

        <hr className="border-white/[0.06]" />

        {/* Notas */}
        <div className="space-y-3">
          <SectionLabel>Notas internas</SectionLabel>
          <textarea
            value={form.notas}
            onChange={e => set('notas')(e.target.value)}
            disabled={isReadOnly}
            rows={2}
            className="w-full bg-transparent text-sm text-white placeholder:text-zinc-700 focus:outline-none resize-none disabled:opacity-40 transition-all rounded-md px-2 py-1.5 hover:bg-white/[0.02] focus:bg-white/[0.03] focus:ring-1 focus:ring-white/10"
            placeholder="Observaciones, instrucciones de pago…"
          />
        </div>

        {/* Motivo de rechazo */}
        {factura.estado === 'rechazada' && factura.notas && factura.notas.includes('[RECHAZADA') && (
          <>
            <hr className="border-white/[0.06]" />
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-widest text-red-500/60">Motivo del rechazo</p>
              <p className="text-sm text-red-300/80 leading-relaxed">
                {factura.notas.split('\n').find(l => l.startsWith('[RECHAZADA'))?.replace(/\[RECHAZADA en [^\]]+\]\s*/, '') ?? '—'}
              </p>
            </div>
          </>
        )}

        <div className="h-2" />
      </div>

      {/* ── Actions bar ── */}
      {!isReadOnly && (
        <div className="px-5 py-4 border-t border-white/[0.06] shrink-0 bg-zinc-900">

          {rechazando ? (
            <div className="space-y-3">
              <p className="text-[10px] uppercase tracking-widest text-zinc-500">
                Motivo del rechazo
              </p>
              <textarea
                value={motivoRechazo}
                onChange={e => setMotivoRechazo(e.target.value)}
                autoFocus
                rows={2}
                placeholder="Describe el motivo…"
                className="w-full bg-white/[0.03] border border-red-500/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-500/40 transition-colors resize-none"
              />
              <div className="flex items-center gap-2">
                <button
                  onClick={() => { setRechazando(false); setMotivoRechazo(''); }}
                  disabled={saving}
                  className="flex-1 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-300 border border-white/[0.08] hover:border-white/15 rounded-lg transition-all disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => { void handleConfirmarRechazo(); }}
                  disabled={saving || !motivoRechazo.trim()}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-white bg-red-600/80 hover:bg-red-600 rounded-lg transition-colors disabled:opacity-50"
                >
                  {saving ? <Loader2 size={12} className="animate-spin" /> : <XCircle size={12} />}
                  Confirmar rechazo
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {puedeRechazar && (
                <button
                  onClick={() => setRechazando(true)}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-500 hover:text-red-400 border border-white/[0.08] hover:border-red-500/20 rounded-lg transition-all"
                >
                  <XCircle size={12} />
                  Rechazar
                </button>
              )}
              <div className="ml-auto flex items-center gap-2">
                {puedeAprobar && (
                  <button
                    onClick={() => { void handleAprobar(); }}
                    disabled={saving}
                    className="flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    {saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
                    {labelAprobar}
                  </button>
                )}
                {puedePagar && (
                  <button
                    onClick={() => { void handlePagar(); }}
                    disabled={saving}
                    className="flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    {saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
                    Marcar como pagada
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
