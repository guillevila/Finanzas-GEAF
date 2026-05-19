import { useState, useEffect, useMemo } from 'react';
import { formatCurrency } from '@alsari/utils';
import type { ActivoPatrimonio, CategoriaActivo, PersonaPatrimonio } from '@alsari/types';
import {
  getPersonas, getActivos, insertActivo, updateActivo, deleteActivo,
} from '../../lib/patrimonioImport';
import {
  Plus, Pencil, Trash2, RefreshCw, Building2, TrendingUp, BarChart2,
  Anchor, ChevronDown, ChevronUp, Check, X, AlertTriangle,
} from 'lucide-react';

// ── Constantes ────────────────────────────────────────────────────────────────

const CATEGORIAS: { id: CategoriaActivo; label: string; icon: React.ReactNode; color: string }[] = [
  { id: 'inmobiliario', label: 'Inmobiliario',       icon: <Building2 size={15} />, color: 'text-blue-400 bg-blue-500/15 border-blue-500/20' },
  { id: 'fondo',        label: 'Fondos',             icon: <TrendingUp size={15} />, color: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/20' },
  { id: 'cotizado',     label: 'Cotizados',          icon: <BarChart2 size={15} />, color: 'text-violet-400 bg-violet-500/15 border-violet-500/20' },
  { id: 'bien_valor',   label: 'Bienes de Valor',    icon: <Anchor size={15} />, color: 'text-amber-400 bg-amber-500/15 border-amber-500/20' },
];

const SUBCATEGORIAS: Record<CategoriaActivo, string[]> = {
  inmobiliario: ['vivienda_habitual', 'segunda_residencia', 'local', 'suelo', 'nave', 'garaje', 'otro'],
  fondo:        ['indexado', 'gestion_activa', 'sicav', 'monetario', 'mixto', 'alternativo'],
  cotizado:     ['accion', 'etf', 'bono', 'warrant'],
  bien_valor:   ['embarcacion', 'vehiculo_coleccion', 'arte', 'maquinaria', 'joyeria', 'otro'],
};

const SUBCATEGORIA_LABELS: Record<string, string> = {
  vivienda_habitual: 'Vivienda habitual', segunda_residencia: '2ª residencia',
  local: 'Local comercial', suelo: 'Suelo', nave: 'Nave', garaje: 'Garaje',
  indexado: 'Indexado', gestion_activa: 'Gestión activa', sicav: 'SICAV',
  monetario: 'Monetario', mixto: 'Mixto', alternativo: 'Alternativo',
  accion: 'Acción', etf: 'ETF', bono: 'Bono', warrant: 'Warrant',
  embarcacion: 'Embarcación', vehiculo_coleccion: 'Vehículo colección',
  arte: 'Arte', maquinaria: 'Maquinaria', joyeria: 'Joyería', otro: 'Otro',
};

type TitularFilter = 'todos' | string; // string = persona.id o 'sociedades'

// ── Cálculos derivados ────────────────────────────────────────────────────────

function valorNeto(a: ActivoPatrimonio): number {
  return (a.valor_actual * a.porcentaje_propiedad / 100) - (a.deuda_viva ?? 0);
}

function plusvaliaLatente(a: ActivoPatrimonio): number | null {
  if (a.valor_adquisicion == null) return null;
  if (a.categoria === 'cotizado' && a.num_unidades != null && a.precio_coste_medio != null) {
    return (a.valor_actual - a.precio_coste_medio) * a.num_unidades;
  }
  if (a.categoria === 'fondo' && a.num_unidades != null && a.precio_coste_medio != null) {
    return (a.valor_actual - a.precio_coste_medio) * a.num_unidades;
  }
  return a.valor_actual - a.valor_adquisicion;
}

function diasDesdeValoracion(fecha: string | null): number | null {
  if (!fecha) return null;
  return Math.floor((Date.now() - new Date(fecha).getTime()) / 86400000);
}

// ── Formulario de activo ──────────────────────────────────────────────────────

type FormState = Omit<ActivoPatrimonio, 'id' | 'created_at' | 'updated_at' | 'titular_nombre'>;

const EMPTY_FORM = (personas: PersonaPatrimonio[]): FormState => ({
  titular_tipo: 'persona',
  titular_persona_id: personas[0]?.id ?? null,
  titular_sociedad_id: null,
  categoria: 'inmobiliario',
  subcategoria: null,
  nombre: '',
  valor_adquisicion: null,
  valor_actual: 0,
  deuda_viva: 0,
  porcentaje_propiedad: 100,
  moneda: 'EUR',
  fecha_valoracion: new Date().toISOString().slice(0, 10),
  notas: null,
  cuota_mensual: null,
  renta_mensual: null,
  isin: null,
  ticker: null,
  gestora_broker: null,
  num_unidades: null,
  precio_coste_medio: null,
  dividendo_anual_por_unidad: null,
  coste_mantenimiento_anual: null,
});

type ActivoFormProps = {
  initial: FormState;
  personas: PersonaPatrimonio[];
  sociedadOptions: { id: string; nombre: string }[];
  onSave: (data: FormState) => Promise<void>;
  onCancel: () => void;
  saving: boolean;
};

function ActivoForm({ initial, personas, sociedadOptions, onSave, onCancel, saving }: ActivoFormProps) {
  const [form, setForm] = useState<FormState>(initial);
  const f = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm(p => ({ ...p, [k]: v }));
  const fNum = (k: keyof FormState, v: string) => f(k, v === '' ? null : (parseFloat(v) as FormState[typeof k]));

  const cat = CATEGORIAS.find(c => c.id === form.categoria);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onCancel}>
      <div className="bg-zinc-950 border border-white/10 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl border ${cat?.color ?? ''}`}>{cat?.icon}</div>
            <h2 className="text-lg font-black text-white">{form.nombre || 'Nuevo Activo'}</h2>
          </div>
          <button onClick={onCancel} className="text-zinc-500 hover:text-zinc-300 transition-colors"><X size={20} /></button>
        </div>

        <div className="p-6 space-y-6">
          {/* Titular */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Titular</label>
              <select value={form.titular_tipo} onChange={e => {
                const tipo = e.target.value as 'persona' | 'sociedad';
                setForm(p => ({
                  ...p, titular_tipo: tipo,
                  titular_persona_id: tipo === 'persona' ? (personas[0]?.id ?? null) : null,
                  titular_sociedad_id: tipo === 'sociedad' ? (sociedadOptions[0]?.id ?? null) : null,
                }));
              }} className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors">
                <option value="persona">Persona física</option>
                <option value="sociedad">Sociedad</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
                {form.titular_tipo === 'persona' ? 'Persona' : 'Sociedad'}
              </label>
              {form.titular_tipo === 'persona' ? (
                <select value={form.titular_persona_id ?? ''} onChange={e => f('titular_persona_id', e.target.value || null)}
                  className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors">
                  {personas.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                </select>
              ) : (
                <select value={form.titular_sociedad_id ?? ''} onChange={e => f('titular_sociedad_id', e.target.value || null)}
                  className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors">
                  {sociedadOptions.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                </select>
              )}
            </div>
          </div>

          {/* Categoría y subcategoría */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Categoría</label>
              <select value={form.categoria} onChange={e => setForm(p => ({ ...p, categoria: e.target.value as CategoriaActivo, subcategoria: null }))}
                className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors">
                {CATEGORIAS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Tipo</label>
              <select value={form.subcategoria ?? ''} onChange={e => f('subcategoria', e.target.value || null)}
                className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors">
                <option value="">— sin especificar —</option>
                {SUBCATEGORIAS[form.categoria].map(s => <option key={s} value={s}>{SUBCATEGORIA_LABELS[s] ?? s}</option>)}
              </select>
            </div>
          </div>

          {/* Nombre */}
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Nombre / Descripción *</label>
            <input value={form.nombre} onChange={e => f('nombre', e.target.value)} placeholder='Ej: "Piso Barcelona calle Mayor", "Fondo Vanguard Global", "Lancha Sunseeker"'
              className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors placeholder:text-zinc-600" />
          </div>

          {/* Valores */}
          <div className="grid grid-cols-2 gap-4">
            <Num label="Valor actual (€) *" value={form.valor_actual} onChange={v => fNum('valor_actual', v)} />
            <Num label="Valor adquisición (€)" value={form.valor_adquisicion} onChange={v => fNum('valor_adquisicion', v)} />
            <Num label="Deuda viva (€)" value={form.deuda_viva} onChange={v => fNum('deuda_viva', v)} />
            <Num label="% Propiedad" value={form.porcentaje_propiedad} onChange={v => fNum('porcentaje_propiedad', v)} />
          </div>

          {/* Fecha de valoración */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Fecha valoración</label>
              <input type="date" value={form.fecha_valoracion ?? ''} onChange={e => f('fecha_valoracion', e.target.value || null)}
                className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors" />
            </div>
          </div>

          {/* Campos específicos por categoría */}
          {form.categoria === 'inmobiliario' && (
            <div className="space-y-3 border-t border-white/5 pt-4">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Datos Inmobiliario</p>
              <div className="grid grid-cols-2 gap-4">
                <Num label="Cuota mensual hipoteca (€)" value={form.cuota_mensual} onChange={v => fNum('cuota_mensual', v)} />
                <Num label="Renta mensual (si alquilado €)" value={form.renta_mensual} onChange={v => fNum('renta_mensual', v)} />
              </div>
            </div>
          )}

          {(form.categoria === 'fondo' || form.categoria === 'cotizado') && (
            <div className="space-y-3 border-t border-white/5 pt-4">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                {form.categoria === 'fondo' ? 'Datos Fondo' : 'Datos Instrumento Cotizado'}
              </p>
              <div className="grid grid-cols-2 gap-4">
                {form.categoria === 'cotizado' && <Str label="Ticker" value={form.ticker} onChange={v => f('ticker', v || null)} placeholder="AAPL, SAN.MC..." />}
                {form.categoria === 'fondo'    && <Str label="ISIN" value={form.isin} onChange={v => f('isin', v || null)} placeholder="IE00B4L5Y983" />}
                <Str label="Gestora / Broker" value={form.gestora_broker} onChange={v => f('gestora_broker', v || null)} placeholder="Vanguard, IBKR..." />
                <Num label="Nº unidades / participaciones" value={form.num_unidades} onChange={v => fNum('num_unidades', v)} />
                <Num label="Coste medio por unidad (€)" value={form.precio_coste_medio} onChange={v => fNum('precio_coste_medio', v)} />
                {form.categoria === 'cotizado' && <Num label="Dividendo anual por título (€)" value={form.dividendo_anual_por_unidad} onChange={v => fNum('dividendo_anual_por_unidad', v)} />}
              </div>
            </div>
          )}

          {form.categoria === 'bien_valor' && (
            <div className="space-y-3 border-t border-white/5 pt-4">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Datos Bien de Valor</p>
              <div className="grid grid-cols-2 gap-4">
                <Num label="Coste mantenimiento anual (€)" value={form.coste_mantenimiento_anual} onChange={v => fNum('coste_mantenimiento_anual', v)} />
              </div>
            </div>
          )}

          {/* Notas */}
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Notas</label>
            <textarea value={form.notas ?? ''} onChange={e => f('notas', e.target.value || null)} rows={2}
              placeholder="Referencia catastral, CNMV, matrícula, ubicación..."
              className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors resize-none placeholder:text-zinc-600" />
          </div>
        </div>

        <div className="p-6 border-t border-white/5 flex justify-end gap-3">
          <button onClick={onCancel} className="px-5 py-2.5 rounded-xl bg-zinc-900 border border-white/10 text-zinc-300 text-sm font-bold hover:border-white/20 transition-all">
            Cancelar
          </button>
          <button onClick={() => { void onSave(form); }} disabled={saving || !form.nombre.trim()}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-bold transition-all flex items-center gap-2">
            {saving ? <RefreshCw size={14} className="animate-spin" /> : <Check size={14} />}
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

function Num({ label, value, onChange }: { label: string; value: number | null; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">{label}</label>
      <input type="number" value={value ?? ''} onChange={e => onChange(e.target.value)}
        className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors" />
    </div>
  );
}

function Str({ label, value, onChange, placeholder }: { label: string; value: string | null; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">{label}</label>
      <input value={value ?? ''} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors placeholder:text-zinc-600" />
    </div>
  );
}

// ── Vista principal ───────────────────────────────────────────────────────────

type PatrimonioViewProps = {
  isPrivateMode: boolean;
  sociedadOptions: { id: string; nombre: string }[];
};

export function PatrimonioView({ isPrivateMode, sociedadOptions }: PatrimonioViewProps) {
  const [personas, setPersonas]   = useState<PersonaPatrimonio[]>([]);
  const [activos, setActivos]     = useState<ActivoPatrimonio[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);

  const [filtro, setFiltro]       = useState<TitularFilter>('todos');
  const [collapsed, setCollapsed] = useState<Set<CategoriaActivo>>(new Set());

  const [formOpen, setFormOpen]   = useState(false);
  const [editTarget, setEditTarget] = useState<ActivoPatrimonio | null>(null);
  const [saving, setSaving]       = useState(false);
  const [deleting, setDeleting]   = useState<string | null>(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const [p, a] = await Promise.all([getPersonas(), getActivos()]);
      setPersonas(p); setActivos(a);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar');
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  // Enriquecer con nombre de titular
  const activosEnriquecidos = useMemo<ActivoPatrimonio[]>(() => activos.map(a => ({
    ...a,
    titular_nombre: a.titular_tipo === 'persona'
      ? (personas.find(p => p.id === a.titular_persona_id)?.nombre ?? '—')
      : (sociedadOptions.find(s => s.id === a.titular_sociedad_id)?.nombre ?? a.titular_sociedad_id ?? '—'),
  })), [activos, personas, sociedadOptions]);

  // Filtrado por titular
  const activosFiltrados = useMemo(() => {
    if (filtro === 'todos') return activosEnriquecidos;
    const persona = personas.find(p => p.id === filtro);
    if (persona) return activosEnriquecidos.filter(a => a.titular_persona_id === filtro);
    if (filtro === 'sociedades') return activosEnriquecidos.filter(a => a.titular_tipo === 'sociedad');
    return activosEnriquecidos;
  }, [activosEnriquecidos, filtro, personas]);

  // KPIs consolidados
  const kpis = useMemo(() => {
    const neto = activosFiltrados.reduce((s, a) => s + valorNeto(a), 0);
    const bycat = Object.fromEntries(CATEGORIAS.map(c => [
      c.id,
      activosFiltrados.filter(a => a.categoria === c.id).reduce((s, a) => s + valorNeto(a), 0),
    ])) as Record<CategoriaActivo, number>;
    return { neto, bycat };
  }, [activosFiltrados]);

  const v = (n: number) => isPrivateMode ? '****' : formatCurrency(n);

  const handleSave = async (data: FormState) => {
    setSaving(true);
    try {
      if (editTarget) {
        await updateActivo(editTarget.id, data);
      } else {
        await insertActivo(data);
      }
      setFormOpen(false); setEditTarget(null);
      await load();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Error al guardar');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este activo?')) return;
    setDeleting(id);
    try { await deleteActivo(id); await load(); }
    catch (e) { alert(e instanceof Error ? e.message : 'Error al eliminar'); }
    finally { setDeleting(null); }
  };

  const toggleCollapse = (cat: CategoriaActivo) =>
    setCollapsed(s => {
      const n = new Set(s);
      if (n.has(cat)) { n.delete(cat); } else { n.add(cat); }
      return n;
    });

  if (loading) return (
    <div className="flex items-center justify-center py-32 text-zinc-600">
      <RefreshCw size={32} className="animate-spin text-blue-500" />
    </div>
  );

  if (error) return (
    <div className="flex flex-col items-center justify-center py-32 gap-4">
      <AlertTriangle size={40} className="text-rose-500" />
      <p className="text-sm text-zinc-400">{error}</p>
      <button onClick={() => { void load(); }} className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-sm font-bold hover:bg-zinc-700 transition-all">
        Reintentar
      </button>
    </div>
  );

  const formInitial = editTarget
    ? { ...editTarget }
    : EMPTY_FORM(personas);

  return (
    <div className="p-8 max-w-5xl space-y-8">
      {/* Cabecera */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Patrimonio</h1>
          <p className="text-xs text-zinc-500 mt-1">Activos personales y societarios consolidados</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => { void load(); }} className="p-2.5 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-zinc-200 hover:border-white/20 transition-all">
            <RefreshCw size={16} />
          </button>
          <button onClick={() => { setEditTarget(null); setFormOpen(true); }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold transition-all">
            <Plus size={16} /> Nuevo Activo
          </button>
        </div>
      </div>

      {/* Filtro por titular */}
      <div className="flex items-center gap-2 flex-wrap">
        {[
          { id: 'todos', label: 'Todo el grupo' },
          ...personas.map(p => ({ id: p.id, label: p.nombre })),
          { id: 'sociedades', label: 'Sociedades' },
        ].map(tab => (
          <button key={tab.id} onClick={() => setFiltro(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all border ${
              filtro === tab.id
                ? 'bg-blue-600/20 border-blue-500/40 text-blue-300'
                : 'bg-white/[0.02] border-white/10 text-zinc-400 hover:border-white/20 hover:text-zinc-200'
            }`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="col-span-2 lg:col-span-1 rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-1">
          <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Patrimonio Neto</p>
          <p className="text-2xl font-black text-white">{v(kpis.neto)}</p>
        </div>
        {CATEGORIAS.map(cat => (
          <div key={cat.id} className={`rounded-2xl border p-5 space-y-1 ${cat.color}`}>
            <div className="flex items-center gap-2">
              {cat.icon}
              <p className="text-[10px] font-black uppercase tracking-widest">{cat.label}</p>
            </div>
            <p className="text-xl font-black text-white">{v(kpis.bycat[cat.id])}</p>
          </div>
        ))}
      </div>

      {/* Activos por categoría */}
      {activosFiltrados.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-zinc-600">
          <Building2 size={40} className="text-zinc-700" />
          <p className="text-sm font-black uppercase tracking-widest">Sin activos registrados</p>
          <button onClick={() => { setEditTarget(null); setFormOpen(true); }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-sm font-bold hover:bg-zinc-700 transition-all">
            <Plus size={14} /> Añadir primer activo
          </button>
        </div>
      ) : (
        CATEGORIAS.map(cat => {
          const items = activosFiltrados.filter(a => a.categoria === cat.id);
          if (!items.length) return null;
          const isCollapsed = collapsed.has(cat.id);
          return (
            <div key={cat.id} className="space-y-3">
              <button onClick={() => toggleCollapse(cat.id)}
                className="w-full flex items-center justify-between group">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl border ${cat.color}`}>{cat.icon}</div>
                  <span className="text-sm font-black text-white uppercase tracking-wide">{cat.label}</span>
                  <span className="text-xs text-zinc-600 font-mono">{items.length} activo{items.length !== 1 ? 's' : ''}</span>
                </div>
                <div className="text-zinc-600 group-hover:text-zinc-400 transition-colors">
                  {isCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                </div>
              </button>

              {!isCollapsed && (
                <div className="space-y-2">
                  {items.map(activo => {
                    const neto = valorNeto(activo);
                    const pv = plusvaliaLatente(activo);
                    const dias = diasDesdeValoracion(activo.fecha_valoracion);
                    const stale = dias != null && dias > 180;
                    return (
                      <div key={activo.id} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 hover:border-white/10 transition-all">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-black text-white text-sm">{activo.nombre}</span>
                              {activo.subcategoria && (
                                <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-white/5 text-zinc-500">
                                  {SUBCATEGORIA_LABELS[activo.subcategoria] ?? activo.subcategoria}
                                </span>
                              )}
                              {filtro === 'todos' && (
                                <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-400">
                                  {activo.titular_nombre}
                                </span>
                              )}
                              {stale && (
                                <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400">
                                  Valoración &gt;6m
                                </span>
                              )}
                            </div>
                            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                              <Stat label="Valor actual" value={v(activo.valor_actual)} />
                              <Stat label="Valor neto" value={v(neto)} highlight />
                              {activo.deuda_viva > 0 && <Stat label="Deuda viva" value={v(activo.deuda_viva)} negative />}
                              {pv != null && <Stat label="Plusvalía latente" value={v(pv)} highlight={pv > 0} negative={pv < 0} />}
                              {activo.categoria === 'inmobiliario' && activo.deuda_viva > 0 && activo.valor_actual > 0 && (
                                <Stat label="LTV" value={`${((activo.deuda_viva / activo.valor_actual) * 100).toFixed(1)}%`} />
                              )}
                              {activo.categoria === 'inmobiliario' && activo.renta_mensual && activo.valor_actual > 0 && (
                                <Stat label="Yield bruto" value={`${((activo.renta_mensual * 12 / activo.valor_actual) * 100).toFixed(2)}%`} highlight />
                              )}
                              {activo.porcentaje_propiedad < 100 && <Stat label="% Propiedad" value={`${activo.porcentaje_propiedad}%`} />}
                              {activo.fecha_valoracion && (
                                <Stat label="Valorado" value={new Date(activo.fecha_valoracion).toLocaleDateString('es-ES')} />
                              )}
                            </div>
                            {activo.notas && (
                              <p className="mt-2 text-xs text-zinc-600 italic">{activo.notas}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button onClick={() => { setEditTarget(activo); setFormOpen(true); }}
                              className="p-2 rounded-lg text-zinc-600 hover:text-zinc-300 hover:bg-white/5 transition-all">
                              <Pencil size={14} />
                            </button>
                            <button onClick={() => { void handleDelete(activo.id); }} disabled={deleting === activo.id}
                              className="p-2 rounded-lg text-zinc-600 hover:text-rose-400 hover:bg-rose-500/10 transition-all">
                              {deleting === activo.id ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })
      )}

      {/* Modal de formulario */}
      {formOpen && (
        <ActivoForm
          initial={formInitial}
          personas={personas}
          sociedadOptions={sociedadOptions}
          onSave={handleSave}
          onCancel={() => { setFormOpen(false); setEditTarget(null); }}
          saving={saving}
        />
      )}
    </div>
  );
}

function Stat({ label, value, highlight, negative }: { label: string; value: string; highlight?: boolean; negative?: boolean }) {
  return (
    <div>
      <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">{label}</p>
      <p className={`text-sm font-black mt-0.5 ${negative ? 'text-rose-400' : highlight ? 'text-emerald-400' : 'text-zinc-200'}`}>{value}</p>
    </div>
  );
}
