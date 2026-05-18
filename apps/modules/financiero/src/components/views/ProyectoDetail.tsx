import { useState, useEffect } from 'react';
import { ArrowLeft, FolderOpen, TrendingUp, Check, RefreshCw, AlertTriangle } from 'lucide-react';
import type { ProyectoRow, KpisProjRow, SociedadRow } from '../../lib/maestroParser';
import { updateProyecto, getKpisProyecto, saveKpisProyecto } from '../../lib/maestroImport';

type Props = { proyecto: ProyectoRow; sociedades: SociedadRow[]; onBack: () => void; onRefresh?: () => void };

const EMPTY_KPIS = (idRef: string, nombre: string, sociedad: string | null): KpisProjRow => ({
  id_ref: idRef, nombre, tipo: null, sociedad_tenedora: sociedad,
  presupuesto: null, inversion_inicial: null, recapex_acumulado: null,
  capital_expuesto: null, deuda: null, beneficio_acumulado_bruto: null,
  opex_acumulado: null, valoracion: null, margen_latente_salida: null,
  margen_latente_salida_pct: null, fecha_actualizacion: null,
});

export function ProyectoDetail({ proyecto, sociedades, onBack, onRefresh }: Props) {
  const [info, setInfo]             = useState<ProyectoRow>({ ...proyecto });
  const [savingInfo, setSavingInfo] = useState(false);
  const [savedInfo, setSavedInfo]   = useState(false);
  const [errorInfo, setErrorInfo]   = useState<string | null>(null);

  const [kpis, setKpis]             = useState<KpisProjRow>(EMPTY_KPIS(proyecto.id_ref, proyecto.nombre, proyecto.sociedad_tenedora));
  const [loadingKpis, setLoadingKpis] = useState(true);
  const [savingKpis, setSavingKpis] = useState(false);
  const [savedKpis, setSavedKpis]   = useState(false);
  const [errorKpis, setErrorKpis]   = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      setLoadingKpis(true);
      try {
        const found = await getKpisProyecto(proyecto.id_ref);
        setKpis(found ?? EMPTY_KPIS(proyecto.id_ref, proyecto.nombre, proyecto.sociedad_tenedora));
      } finally { setLoadingKpis(false); }
    })();
  }, [proyecto.id_ref, proyecto.nombre, proyecto.sociedad_tenedora]);

  const saveInfo = async () => {
    setSavingInfo(true); setErrorInfo(null);
    try {
      const { id_ref: _, ...data } = info;
      await updateProyecto(proyecto.id_ref, data);
      setSavedInfo(true); setTimeout(() => setSavedInfo(false), 2500);
      onRefresh?.();
    } catch (e) { setErrorInfo(e instanceof Error ? e.message : 'Error'); }
    finally { setSavingInfo(false); }
  };

  const saveKpis = async () => {
    setSavingKpis(true); setErrorKpis(null);
    try {
      await saveKpisProyecto({ ...kpis, id_ref: proyecto.id_ref, nombre: info.nombre, sociedad_tenedora: info.sociedad_tenedora });
      setSavedKpis(true); setTimeout(() => setSavedKpis(false), 2500);
    } catch (e) { setErrorKpis(e instanceof Error ? e.message : 'Error'); }
    finally { setSavingKpis(false); }
  };

  const socOptions = sociedades.filter(s => s.id_ref.startsWith('S-') || s.id_ref.startsWith('H-'));

  return (
    <div className="p-8 max-w-4xl space-y-8">
      {/* Cabecera */}
      <div>
        <button onClick={onBack} className="flex items-center gap-2 text-xs text-zinc-500 hover:text-zinc-300 transition-colors mb-5">
          <ArrowLeft size={14} />Volver a Datos Maestros
        </button>
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-violet-500/15 text-violet-400 border border-violet-500/20">
            <FolderOpen size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">{proyecto.nombre}</h1>
            <p className="text-xs text-zinc-500 font-mono mt-0.5">{proyecto.id_ref}{proyecto.sociedad_tenedora ? ` · ${proyecto.sociedad_tenedora}` : ''}</p>
          </div>
        </div>
      </div>

      {/* ── Datos básicos ─────────────────────────────────────────────────── */}
      <Card icon={<FolderOpen size={15} />} title="Datos del Proyecto">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Nombre</label>
            <input value={info.nombre} onChange={e => setInfo(f => ({ ...f, nombre: e.target.value }))}
              className="mt-1 w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-violet-500/50 transition-colors" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Sociedad Tenedora</label>
            <select value={info.sociedad_tenedora ?? ''} onChange={e => setInfo(f => ({ ...f, sociedad_tenedora: e.target.value || null }))}
              className="mt-1 w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500/50 transition-colors">
              <option value="">— Sin asignar —</option>
              {socOptions.map(s => <option key={s.id_ref} value={s.id_ref}>{s.id_ref} — {s.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Tipo</label>
            <select value={kpis.tipo ?? ''} onChange={e => setKpis(k => ({ ...k, tipo: e.target.value || null }))}
              className="mt-1 w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500/50 transition-colors">
              <option value="">—</option>
              <option>Plusvalía</option>
              <option>Recurrencia</option>
              <option>Mixto</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Estado</label>
            <select value={info.estado ?? 'Activo'} onChange={e => setInfo(f => ({ ...f, estado: e.target.value }))}
              className="mt-1 w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500/50 transition-colors">
              <option>Activo</option><option>Inactivo</option><option>Cerrado</option>
            </select>
          </div>
        </div>
        {errorInfo && <Err msg={errorInfo} />}
        <SaveBtn onClick={saveInfo} saving={savingInfo} saved={savedInfo} />
      </Card>

      {/* ── KPIs de inversión ─────────────────────────────────────────────── */}
      <Card icon={<TrendingUp size={15} />} title="KPIs de Inversión">
        {loadingKpis ? <Spinner /> : (
          <>
            <p className="text-[10px] text-zinc-600 mb-4 uppercase tracking-widest font-bold">Capital y financiación</p>
            <div className="grid grid-cols-2 gap-4">
              <NumField label="Presupuesto (€)"        value={kpis.presupuesto}        onChange={v => setKpis(k => ({ ...k, presupuesto: v }))} />
              <NumField label="Inversión Inicial (€)"  value={kpis.inversion_inicial}  onChange={v => setKpis(k => ({ ...k, inversion_inicial: v }))} />
              <NumField label="ReCapex Acumulado (€)"  value={kpis.recapex_acumulado}  onChange={v => setKpis(k => ({ ...k, recapex_acumulado: v }))} />
              <NumField label="Deuda (€)"              value={kpis.deuda}              onChange={v => setKpis(k => ({ ...k, deuda: v }))} />
            </div>
            <p className="text-[10px] text-zinc-600 mt-5 mb-4 uppercase tracking-widest font-bold">Resultado y valoración</p>
            <div className="grid grid-cols-2 gap-4">
              <NumField label="Beneficio Acumulado Bruto (€)" value={kpis.beneficio_acumulado_bruto} onChange={v => setKpis(k => ({ ...k, beneficio_acumulado_bruto: v }))} />
              <NumField label="OPEX Acumulado (€)"            value={kpis.opex_acumulado}            onChange={v => setKpis(k => ({ ...k, opex_acumulado: v }))} />
              <NumField label="Valoración (€)"               value={kpis.valoracion}               onChange={v => setKpis(k => ({ ...k, valoracion: v }))} />
              <NumField label="Margen Latente Salida (€)"    value={kpis.margen_latente_salida}    onChange={v => setKpis(k => ({ ...k, margen_latente_salida: v }))} />
              <NumField label="Margen Latente Salida (%)"    value={kpis.margen_latente_salida_pct !== null ? kpis.margen_latente_salida_pct * 100 : null} onChange={v => setKpis(k => ({ ...k, margen_latente_salida_pct: v !== null ? v / 100 : null }))} />
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Fecha Actualización</label>
                <input type="date" value={kpis.fecha_actualizacion ?? ''}
                  onChange={e => setKpis(k => ({ ...k, fecha_actualizacion: e.target.value || null }))}
                  className="mt-1 w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500/50 transition-colors" />
              </div>
            </div>
            {errorKpis && <Err msg={errorKpis} />}
            <SaveBtn onClick={saveKpis} saving={savingKpis} saved={savedKpis} />
          </>
        )}
      </Card>
    </div>
  );
}

// ── Componentes compartidos ────────────────────────────────────────────────────

function Card({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-white/[0.02] overflow-hidden">
      <div className="flex items-center gap-2.5 px-6 py-4 border-b border-white/5 bg-zinc-900/50">
        <span className="text-violet-400">{icon}</span>
        <h2 className="text-sm font-black text-white uppercase tracking-wider">{title}</h2>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function NumField({ label, value, onChange }: { label: string; value: number | null; onChange: (v: number | null) => void }) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{label}</label>
      <input type="number" value={value ?? ''} onChange={e => onChange(e.target.value ? parseFloat(e.target.value) : null)}
        className="mt-1 w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-violet-500/50 transition-colors" />
    </div>
  );
}

function SaveBtn({ onClick, saving, saved }: { onClick: () => void; saving: boolean; saved: boolean }) {
  return (
    <div className="flex justify-end mt-5">
      <button onClick={onClick} disabled={saving}
        className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all disabled:opacity-50 ${saved ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-300' : 'bg-violet-500/20 border border-violet-500/30 text-violet-200 hover:bg-violet-500/30'}`}>
        {saving ? <RefreshCw size={14} className="animate-spin" /> : saved ? <Check size={14} /> : null}
        {saved ? 'Guardado' : saving ? 'Guardando...' : 'Guardar cambios'}
      </button>
    </div>
  );
}

function Spinner() { return <div className="flex items-center gap-2 text-zinc-500 text-xs py-4"><RefreshCw size={13} className="animate-spin" />Cargando...</div>; }
function Err({ msg }: { msg: string }) { return <div className="flex items-center gap-2 text-red-400 text-xs mt-3"><AlertTriangle size={12} />{msg}</div>; }
