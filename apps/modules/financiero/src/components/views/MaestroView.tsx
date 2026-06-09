import { useState, useEffect, useRef } from 'react';
import { Plus, Pencil, Trash2, Check, X, Upload, RefreshCw, Database, Building2, FolderOpen, AlertTriangle, ChevronRight, BookOpen, Trash } from 'lucide-react';
import type { SociedadRow, ProyectoRow } from '../../lib/maestroParser';
import { parseMaestroDB } from '../../lib/maestroParser';
import {
  getSociedades, getProyectos,
  insertSociedad, updateSociedad, deleteSociedad,
  insertProyecto, updateProyecto, deleteProyecto,
  syncFromExcel,
} from '../../lib/maestroImport';
import { parseSumasSaldos } from '../../lib/sumasSaldosParser';
import type { BalanceParseResult } from '../../lib/sumasSaldosParser';
import { uploadSumasSaldos, getPeriodosImportados, deletePeriodo } from '../../lib/sumasSaldosImport';
import type { PeriodoImportado } from '../../lib/sumasSaldosImport';
import { SociedadDetail } from './SociedadDetail';
import { ProyectoDetail } from './ProyectoDetail';

type Tab = 'sociedades' | 'proyectos' | 'contabilidad' | 'sincronizar';
type DetailState = { type: 'sociedad'; idRef: string } | { type: 'proyecto'; idRef: string } | null;

const EMPTY_SOC: SociedadRow = { id_ref: '', nombre: '', cif: null, holding_principal: null, pct_pavier: null, pct_armia: null, estado: 'Activo', parent_sociedad_id: null, pct_en_sociedad_padre: null };
const EMPTY_PROJ: ProyectoRow = { id_ref: '', nombre: '', sociedad_tenedora: null, estado: 'Activo' };

type Props = { onRefresh?: () => void; onNavigateToPatrimonio?: () => void };

export function MaestroView({ onRefresh, onNavigateToPatrimonio }: Props) {
  const [tab, setTab] = useState<Tab>('sociedades');
  const [sociedades, setSociedades] = useState<SociedadRow[]>([]);
  const [proyectos, setProyectos] = useState<ProyectoRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<DetailState>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [soc, proj] = await Promise.all([getSociedades(), getProyectos()]);
      setSociedades(soc);
      setProyectos(proj);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error cargando datos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadData(); }, []);

  const refresh = () => { void loadData(); onRefresh?.(); };

  // Limpiar detail si la entidad ya no existe tras un refresco (nunca durante render)
  useEffect(() => {
    if (loading || detail === null) return;
    const found = detail.type === 'sociedad'
      ? sociedades.some(s => s.id_ref === detail.idRef)
      : proyectos.some(p => p.id_ref === detail.idRef);
    if (!found) setDetail(null);
  }, [loading, detail, sociedades, proyectos]);

  if (!loading && detail !== null) {
    if (detail.type === 'sociedad') {
      const soc = sociedades.find(s => s.id_ref === detail.idRef);
      if (soc) return <SociedadDetail sociedad={soc} onBack={() => setDetail(null)} onRefresh={refresh} {...(onNavigateToPatrimonio ? { onNavigateToPatrimonio } : {})} />;
    }
    if (detail.type === 'proyecto') {
      const proj = proyectos.find(p => p.id_ref === detail.idRef);
      if (proj) return <ProyectoDetail proyecto={proj} sociedades={sociedades} onBack={() => setDetail(null)} onRefresh={refresh} />;
    }
  }

  return (
    <div className="p-8 max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Database size={20} className="text-blue-400" />
            <h1 className="text-xl font-black text-white uppercase tracking-wider">Datos Maestros</h1>
          </div>
          <p className="text-xs text-zinc-500">Gestión directa del holding en Supabase — fuente única de verdad</p>
        </div>
        <button onClick={refresh} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/10 text-zinc-400 hover:text-white hover:border-white/20 transition-all text-xs">
          <RefreshCw size={13} />Recargar
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-zinc-900 rounded-xl border border-white/5 w-fit">
        {([['sociedades', Building2, 'Sociedades'], ['proyectos', FolderOpen, 'Proyectos'], ['contabilidad', BookOpen, 'Contabilidad'], ['sincronizar', Upload, 'Sincronizar Excel']] as const).map(([id, Icon, label]) => (
          <button key={id} onClick={() => setTab(id)} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${tab === id ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' : 'text-zinc-500 hover:text-zinc-300'}`}>
            <Icon size={14} />{label}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 bg-red-950/40 border border-red-500/20 rounded-xl text-xs text-red-400">
          <AlertTriangle size={13} />{error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-3 text-zinc-500 text-sm py-12 justify-center">
          <RefreshCw size={16} className="animate-spin" />Cargando...
        </div>
      ) : (
        <>
          {tab === 'sociedades'   && <SociedadesTab sociedades={sociedades} onRefresh={refresh} onDetail={id => setDetail({ type: 'sociedad', idRef: id })} />}
          {tab === 'proyectos'    && <ProyectosTab  proyectos={proyectos} sociedades={sociedades} onRefresh={refresh} onDetail={id => setDetail({ type: 'proyecto', idRef: id })} />}
          {tab === 'contabilidad' && <ContabilidadTab sociedades={sociedades} onDone={refresh} />}
          {tab === 'sincronizar'  && <SincronizarTab onDone={refresh} />}
        </>
      )}
    </div>
  );
}

// ── Sociedades ────────────────────────────────────────────────────────────────

function SociedadesTab({ sociedades, onRefresh, onDetail }: { sociedades: SociedadRow[]; onRefresh: () => void; onDetail: (idRef: string) => void }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<SociedadRow>>({});
  const [addingNew, setAddingNew] = useState(false);
  const [newForm, setNewForm] = useState<SociedadRow>({ ...EMPTY_SOC });
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const startEdit = (s: SociedadRow) => { setEditingId(s.id_ref); setEditForm({ ...s }); setAddingNew(false); };
  const cancelEdit = () => { setEditingId(null); setEditForm({}); };

  const saveEdit = async () => {
    if (!editingId) return;
    setSaving(true);
    try {
      const { id_ref, ...data } = editForm as SociedadRow;
      void id_ref;
      await updateSociedad(editingId, data);
      cancelEdit();
      onRefresh();
    } catch (e) { alert(e instanceof Error ? e.message : 'Error guardando'); }
    finally { setSaving(false); }
  };

  const saveNew = async () => {
    if (!newForm.id_ref.trim() || !newForm.nombre.trim()) { alert('ID-Ref y Nombre son obligatorios'); return; }
    setSaving(true);
    try {
      await insertSociedad(newForm);
      setAddingNew(false);
      setNewForm({ ...EMPTY_SOC });
      onRefresh();
    } catch (e) { alert(e instanceof Error ? e.message : 'Error creando'); }
    finally { setSaving(false); }
  };

  const doDelete = async (idRef: string) => {
    setSaving(true);
    try { await deleteSociedad(idRef); onRefresh(); }
    catch (e) { alert(e instanceof Error ? e.message : 'Error eliminando'); }
    finally { setSaving(false); setConfirmDelete(null); }
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <span className="text-xs text-zinc-500">{sociedades.length} entidades</span>
        <button onClick={() => { setAddingNew(true); setEditingId(null); }} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-300 hover:bg-blue-500/20 transition-all text-xs font-bold">
          <Plus size={13} />Nueva Sociedad
        </button>
      </div>

      <div className="rounded-xl border border-white/5 overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-[110px_1fr_110px_64px_64px_90px_80px_60px_16px] gap-2 px-4 py-2.5 bg-zinc-900/80 text-[9px] font-bold text-zinc-500 uppercase tracking-widest border-b border-white/5">
          <span>ID-Ref</span><span>Nombre</span><span>Matriz</span><span>% Pav.</span><span>% Arm.</span><span>% en Matriz</span><span>Estado</span><span></span><span></span>
        </div>

        {/* Add new row */}
        {addingNew && (
          <div className="grid grid-cols-[110px_1fr_110px_64px_64px_90px_80px_60px_16px] gap-2 px-4 py-3 border-b border-blue-500/20 bg-blue-500/5 items-center">
            <SocInput value={newForm.id_ref} onChange={v => setNewForm(f => ({ ...f, id_ref: v }))} placeholder="S-003" />
            <SocInput value={newForm.nombre} onChange={v => setNewForm(f => ({ ...f, nombre: v }))} placeholder="Nombre sociedad" />
            <SocInput value={newForm.parent_sociedad_id ?? ''} onChange={v => setNewForm(f => ({ ...f, parent_sociedad_id: v || null }))} placeholder="S-RIALSA" />
            <SocInput value={String(newForm.pct_pavier ?? '')} onChange={v => setNewForm(f => ({ ...f, pct_pavier: v ? parseFloat(v) : null }))} placeholder="0.25" type="number" />
            <SocInput value={String(newForm.pct_armia ?? '')} onChange={v => setNewForm(f => ({ ...f, pct_armia: v ? parseFloat(v) : null }))} placeholder="0.25" type="number" />
            <SocInput value={String(newForm.pct_en_sociedad_padre ?? '')} onChange={v => setNewForm(f => ({ ...f, pct_en_sociedad_padre: v ? parseFloat(v) : null }))} placeholder="0.5" type="number" />
            <EstadoSelect value={newForm.estado ?? 'Activo'} onChange={v => setNewForm(f => ({ ...f, estado: v }))} />
            <div className="flex gap-1">
              <ActionBtn onClick={saveNew} disabled={saving} icon={<Check size={13} />} color="green" />
              <ActionBtn onClick={() => { setAddingNew(false); setNewForm({ ...EMPTY_SOC }); }} icon={<X size={13} />} color="red" />
            </div>
            <span />
          </div>
        )}

        {sociedades.map((s, i) => (
          <div key={s.id_ref} className={`border-b border-white/[0.03] last:border-0 ${i % 2 === 0 ? '' : 'bg-white/[0.01]'}`}>
            {editingId === s.id_ref ? (
              <div className="grid grid-cols-[110px_1fr_110px_64px_64px_90px_80px_60px_16px] gap-2 px-4 py-3 items-center bg-blue-500/5 border-l-2 border-blue-500/50">
                <span className="text-[10px] font-mono text-zinc-400">{s.id_ref}</span>
                <SocInput value={editForm.nombre ?? ''} onChange={v => setEditForm(f => ({ ...f, nombre: v }))} />
                <SocInput value={editForm.parent_sociedad_id ?? ''} onChange={v => setEditForm(f => ({ ...f, parent_sociedad_id: v || null }))} placeholder="S-RIALSA" />
                <SocInput value={String(editForm.pct_pavier ?? '')} onChange={v => setEditForm(f => ({ ...f, pct_pavier: v ? parseFloat(v) : null }))} type="number" />
                <SocInput value={String(editForm.pct_armia ?? '')} onChange={v => setEditForm(f => ({ ...f, pct_armia: v ? parseFloat(v) : null }))} type="number" />
                <SocInput value={String(editForm.pct_en_sociedad_padre ?? '')} onChange={v => setEditForm(f => ({ ...f, pct_en_sociedad_padre: v ? parseFloat(v) : null }))} type="number" />
                <EstadoSelect value={editForm.estado ?? 'Activo'} onChange={v => setEditForm(f => ({ ...f, estado: v }))} />
                <div className="flex gap-1">
                  <ActionBtn onClick={saveEdit} disabled={saving} icon={<Check size={13} />} color="green" />
                  <ActionBtn onClick={cancelEdit} icon={<X size={13} />} color="red" />
                </div>
                <span />
              </div>
            ) : (
              <div onClick={() => onDetail(s.id_ref)} className="grid grid-cols-[110px_1fr_110px_64px_64px_90px_80px_60px_16px] gap-2 px-4 py-3 items-center group hover:bg-white/[0.03] cursor-pointer transition-colors">
                <span className="text-[10px] font-mono text-zinc-500">{s.id_ref}</span>
                <span className="text-sm font-semibold text-zinc-200 truncate">{s.nombre}</span>
                <span className="text-[10px] font-mono text-zinc-600 truncate" title={s.parent_sociedad_id ?? ''}>{s.parent_sociedad_id ?? <span className="text-zinc-700">—</span>}</span>
                <span className={`text-xs font-bold ${s.pct_pavier ? 'text-blue-400' : 'text-zinc-700'}`}>{s.pct_pavier != null ? `${(s.pct_pavier * 100).toFixed(0)}%` : '—'}</span>
                <span className={`text-xs font-bold ${s.pct_armia  ? 'text-amber-400' : 'text-zinc-700'}`}>{s.pct_armia  != null ? `${(s.pct_armia  * 100).toFixed(0)}%` : '—'}</span>
                <span className={`text-xs font-bold ${s.pct_en_sociedad_padre ? 'text-violet-400' : 'text-zinc-700'}`}>{s.pct_en_sociedad_padre != null ? `${(s.pct_en_sociedad_padre * 100).toFixed(0)}%` : '—'}</span>
                <EstadoBadge estado={s.estado} />
                {confirmDelete === s.id_ref ? (
                  <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                    <ActionBtn onClick={() => { void doDelete(s.id_ref); }} disabled={saving} icon={<Check size={13} />} color="red" />
                    <ActionBtn onClick={() => setConfirmDelete(null)} icon={<X size={13} />} color="zinc" />
                  </div>
                ) : (
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                    <ActionBtn onClick={() => startEdit(s)} icon={<Pencil size={13} />} color="zinc" />
                    <ActionBtn onClick={() => setConfirmDelete(s.id_ref)} icon={<Trash2 size={13} />} color="red" />
                  </div>
                )}
                <ChevronRight size={14} className="text-zinc-700 group-hover:text-zinc-400 transition-colors" />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Proyectos ─────────────────────────────────────────────────────────────────

function ProyectosTab({ proyectos, sociedades, onRefresh, onDetail }: { proyectos: ProyectoRow[]; sociedades: SociedadRow[]; onRefresh: () => void; onDetail: (idRef: string) => void }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<ProyectoRow>>({});
  const [addingNew, setAddingNew] = useState(false);
  const [newForm, setNewForm] = useState<ProyectoRow>({ ...EMPTY_PROJ });
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const startEdit = (p: ProyectoRow) => { setEditingId(p.id_ref); setEditForm({ ...p }); setAddingNew(false); };
  const cancelEdit = () => { setEditingId(null); setEditForm({}); };

  const saveEdit = async () => {
    if (!editingId) return;
    setSaving(true);
    try {
      const { id_ref, ...data } = editForm as ProyectoRow;
      void id_ref;
      await updateProyecto(editingId, data);
      cancelEdit();
      onRefresh();
    } catch (e) { alert(e instanceof Error ? e.message : 'Error guardando'); }
    finally { setSaving(false); }
  };

  const saveNew = async () => {
    if (!newForm.id_ref.trim() || !newForm.nombre.trim()) { alert('ID-Ref y Nombre son obligatorios'); return; }
    setSaving(true);
    try {
      await insertProyecto(newForm);
      setAddingNew(false);
      setNewForm({ ...EMPTY_PROJ });
      onRefresh();
    } catch (e) { alert(e instanceof Error ? e.message : 'Error creando'); }
    finally { setSaving(false); }
  };

  const doDelete = async (idRef: string) => {
    setSaving(true);
    try { await deleteProyecto(idRef); onRefresh(); }
    catch (e) { alert(e instanceof Error ? e.message : 'Error eliminando'); }
    finally { setSaving(false); setConfirmDelete(null); }
  };

  const socOptions = sociedades.filter(s => s.id_ref.startsWith('S-') || s.id_ref.startsWith('H-'));

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <span className="text-xs text-zinc-500">{proyectos.length} proyectos</span>
        <button onClick={() => { setAddingNew(true); setEditingId(null); }} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-300 hover:bg-blue-500/20 transition-all text-xs font-bold">
          <Plus size={13} />Nuevo Proyecto
        </button>
      </div>

      <div className="rounded-xl border border-white/5 overflow-hidden">
        <div className="grid grid-cols-[100px_1fr_1fr_80px_60px_20px] gap-3 px-4 py-2.5 bg-zinc-900/80 text-[10px] font-bold text-zinc-500 uppercase tracking-widest border-b border-white/5">
          <span>ID-Ref</span><span>Nombre</span><span>Sociedad Tenedora</span><span>Estado</span><span></span><span></span>
        </div>

        {addingNew && (
          <div className="grid grid-cols-[100px_1fr_1fr_80px_60px_20px] gap-3 px-4 py-3 border-b border-blue-500/20 bg-blue-500/5 items-center">
            <SocInput value={newForm.id_ref} onChange={v => setNewForm(f => ({ ...f, id_ref: v }))} placeholder="P-005" />
            <SocInput value={newForm.nombre} onChange={v => setNewForm(f => ({ ...f, nombre: v }))} placeholder="Nombre proyecto" />
            <SociedadSelect value={newForm.sociedad_tenedora ?? ''} onChange={v => setNewForm(f => ({ ...f, sociedad_tenedora: v || null }))} options={socOptions} />
            <EstadoSelect value={newForm.estado ?? 'Activo'} onChange={v => setNewForm(f => ({ ...f, estado: v }))} />
            <div className="flex gap-1">
              <ActionBtn onClick={saveNew} disabled={saving} icon={<Check size={13} />} color="green" />
              <ActionBtn onClick={() => { setAddingNew(false); setNewForm({ ...EMPTY_PROJ }); }} icon={<X size={13} />} color="red" />
            </div>
            <span />
          </div>
        )}

        {proyectos.map((p, i) => (
          <div key={p.id_ref} className={`border-b border-white/[0.03] last:border-0 ${i % 2 === 0 ? '' : 'bg-white/[0.01]'}`}>
            {editingId === p.id_ref ? (
              <div className="grid grid-cols-[100px_1fr_1fr_80px_60px_20px] gap-3 px-4 py-3 items-center bg-blue-500/5 border-l-2 border-blue-500/50">
                <span className="text-xs font-mono text-zinc-400">{p.id_ref}</span>
                <SocInput value={editForm.nombre ?? ''} onChange={v => setEditForm(f => ({ ...f, nombre: v }))} />
                <SociedadSelect value={editForm.sociedad_tenedora ?? ''} onChange={v => setEditForm(f => ({ ...f, sociedad_tenedora: v || null }))} options={socOptions} />
                <EstadoSelect value={editForm.estado ?? 'Activo'} onChange={v => setEditForm(f => ({ ...f, estado: v }))} />
                <div className="flex gap-1">
                  <ActionBtn onClick={saveEdit} disabled={saving} icon={<Check size={13} />} color="green" />
                  <ActionBtn onClick={cancelEdit} icon={<X size={13} />} color="red" />
                </div>
                <span />
              </div>
            ) : (
              <div onClick={() => onDetail(p.id_ref)} className="grid grid-cols-[100px_1fr_1fr_80px_60px_20px] gap-3 px-4 py-3 items-center group hover:bg-white/[0.03] cursor-pointer transition-colors">
                <span className="text-xs font-mono text-zinc-400">{p.id_ref}</span>
                <span className="text-sm font-semibold text-zinc-200 truncate">{p.nombre}</span>
                <span className="text-xs text-zinc-400 truncate">{p.sociedad_tenedora ?? '—'}</span>
                <EstadoBadge estado={p.estado} />
                {confirmDelete === p.id_ref ? (
                  <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                    <ActionBtn onClick={() => { void doDelete(p.id_ref); }} disabled={saving} icon={<Check size={13} />} color="red" />
                    <ActionBtn onClick={() => setConfirmDelete(null)} icon={<X size={13} />} color="zinc" />
                  </div>
                ) : (
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                    <ActionBtn onClick={() => startEdit(p)} icon={<Pencil size={13} />} color="zinc" />
                    <ActionBtn onClick={() => setConfirmDelete(p.id_ref)} icon={<Trash2 size={13} />} color="red" />
                  </div>
                )}
                <ChevronRight size={14} className="text-zinc-700 group-hover:text-zinc-400 transition-colors" />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Sincronizar ───────────────────────────────────────────────────────────────

type SyncPhase = 'idle' | 'parsing' | 'preview' | 'syncing' | 'done' | 'error';

function SincronizarTab({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<SyncPhase>('idle');
  const [preview, setPreview] = useState<{ sociedades: number; proyectos: number; kpisSoc: number; kpisProj: number } | null>(null);
  const [parsed, setParsed] = useState<Awaited<ReturnType<typeof parseMaestroDB>> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!file.name.match(/\.(xlsx|xls)$/i)) { setError('Solo se aceptan archivos .xlsx o .xls'); return; }
    setPhase('parsing');
    setError(null);
    try {
      const buf = await file.arrayBuffer();
      const result = parseMaestroDB(buf);
      setParsed(result);
      setPreview({ sociedades: result.sociedades.length, proyectos: result.proyectos.length, kpisSoc: result.kpisSoc.length, kpisProj: result.kpisProj.length });
      setPhase('preview');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error parseando archivo');
      setPhase('error');
    }
  };

  const doSync = async () => {
    if (!parsed) return;
    setPhase('syncing');
    try {
      await syncFromExcel(parsed);
      setPhase('done');
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error sincronizando');
      setPhase('error');
    }
  };

  const reset = () => { setPhase('idle'); setParsed(null); setPreview(null); setError(null); };

  return (
    <div className="space-y-4 max-w-xl">
      <div className="rounded-xl border border-white/5 bg-white/[0.02] p-6 space-y-4">
        <div>
          <p className="text-sm font-bold text-zinc-200 mb-1">Importar desde Alsari_DB.xlsx</p>
          <p className="text-xs text-zinc-500">Actualiza sociedades, proyectos y KPIs directamente desde el archivo Excel. Los datos existentes se sobreescriben (upsert por ID-Ref).</p>
        </div>

        {(phase === 'idle' || phase === 'error') && (
          <>
            <label onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) void handleFile(f); }}
              className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-white/10 rounded-xl p-10 cursor-pointer hover:border-blue-500/40 hover:bg-blue-500/5 transition-all group">
              <Upload size={28} className="text-zinc-600 group-hover:text-blue-400 transition-colors" />
              <div className="text-center">
                <p className="text-sm font-bold text-zinc-400 group-hover:text-zinc-200 transition-colors">Suelta Alsari_DB.xlsx aquí</p>
                <p className="text-xs text-zinc-600 mt-1">o haz clic para seleccionar</p>
              </div>
              <input ref={inputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) void handleFile(f); }} />
            </label>
            {error && <p className="text-xs text-red-400 flex items-center gap-2"><AlertTriangle size={12} />{error}</p>}
          </>
        )}

        {phase === 'parsing' && (
          <div className="flex items-center gap-3 py-8 justify-center text-zinc-400 text-sm">
            <RefreshCw size={16} className="animate-spin" />Analizando archivo...
          </div>
        )}

        {phase === 'preview' && preview && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {([['Sociedades', preview.sociedades, 'blue'], ['Proyectos', preview.proyectos, 'purple'], ['KPIs Sociedad', preview.kpisSoc, 'emerald'], ['KPIs Proyecto', preview.kpisProj, 'amber']] as const).map(([label, count, color]) => (
                <div key={label} className={`px-4 py-3 rounded-xl bg-${color}-500/10 border border-${color}-500/20`}>
                  <p className={`text-xs text-${color}-400/70 font-bold uppercase tracking-widest`}>{label}</p>
                  <p className={`text-2xl font-black text-${color}-300 mt-1`}>{count}</p>
                  <p className="text-[10px] text-zinc-500 mt-0.5">filas a sincronizar</p>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => { void doSync(); }} className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-500/20 border border-blue-500/40 text-blue-200 font-bold hover:bg-blue-500/30 transition-all text-sm">
                <Upload size={16} />Sincronizar con Supabase
              </button>
              <button onClick={reset} className="px-4 py-3 rounded-xl bg-white/[0.03] border border-white/10 text-zinc-500 hover:text-zinc-300 transition-all text-sm">
                Cancelar
              </button>
            </div>
          </div>
        )}

        {phase === 'syncing' && (
          <div className="flex items-center gap-3 py-8 justify-center text-blue-400 text-sm">
            <RefreshCw size={16} className="animate-spin" />Sincronizando con Supabase...
          </div>
        )}

        {phase === 'done' && (
          <div className="space-y-3">
            <div className="flex items-center gap-3 px-4 py-4 bg-emerald-950/40 border border-emerald-500/20 rounded-xl text-emerald-400">
              <Check size={18} />
              <div>
                <p className="font-bold text-sm">Sincronización completada</p>
                <p className="text-xs opacity-70 mt-0.5">{preview?.sociedades} soc · {preview?.proyectos} proy · {preview?.kpisSoc} KPIs soc · {preview?.kpisProj} KPIs proy</p>
              </div>
            </div>
            <button onClick={reset} className="w-full py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-zinc-500 hover:text-zinc-300 transition-all text-xs">
              Sincronizar otro archivo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Contabilidad (Sumas y Saldos) ─────────────────────────────────────────────

type SSPhase = 'idle' | 'parsing' | 'preview' | 'uploading' | 'done' | 'error';

function lastDayOfMonth(yyyyMM: string): string {
  const [y, m] = yyyyMM.split('-').map(Number);
  return new Date(y!, m!, 0).toISOString().split('T')[0]!;
}

function fmtPeriodo(iso: string): string {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
}

function KpiMini({ label, value, color }: { label: string; value: number; color?: string }) {
  const fmt = (n: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
  return (
    <div className="px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/5">
      <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">{label}</p>
      <p className={`text-sm font-black mt-0.5 ${color ?? 'text-white'}`}>{fmt(value)}</p>
    </div>
  );
}

function ContabilidadTab({ sociedades, onDone }: { sociedades: SociedadRow[]; onDone: () => void }) {
  const [phase, setPhase] = useState<SSPhase>('idle');
  const [selectedId, setSelectedId] = useState('');
  const [periodo, setPeriodo] = useState('');   // 'YYYY-MM'
  const [parsed, setParsed] = useState<BalanceParseResult | null>(null);
  const [periodos, setPeriodos] = useState<PeriodoImportado[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadPeriodos = async () => {
    try { setPeriodos(await getPeriodosImportados()); } catch { /* silently ignore */ }
  };

  useEffect(() => { void loadPeriodos(); }, []);

  const handleFile = async (file: File) => {
    if (!file.name.match(/\.(xlsx|xls)$/i)) { setError('Solo se aceptan archivos .xlsx o .xls'); return; }
    setPhase('parsing');
    setError(null);
    try {
      const buf = await file.arrayBuffer();
      setParsed(parseSumasSaldos(buf));
      setPhase('preview');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error analizando el archivo');
      setPhase('error');
    }
  };

  const doUpload = async () => {
    if (!parsed || !selectedId || !periodo) return;
    const soc = sociedades.find(s => s.id_ref === selectedId);
    if (!soc) return;
    setPhase('uploading');
    try {
      await uploadSumasSaldos(selectedId, soc.nombre, lastDayOfMonth(periodo), parsed.lines, parsed.kpis);
      setPhase('done');
      onDone();
      await loadPeriodos();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error subiendo a Supabase');
      setPhase('error');
    }
  };

  const doDelete = async (sId: string, per: string) => {
    const key = `${sId}|${per}`;
    setDeleting(key);
    try {
      await deletePeriodo(sId, per);
      await loadPeriodos();
    } catch (e) { alert(e instanceof Error ? e.message : 'Error eliminando'); }
    finally { setDeleting(null); }
  };

  const reset = () => { setPhase('idle'); setParsed(null); setError(null); };

  const canUpload = selectedId && periodo;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <p className="text-sm font-bold text-zinc-200 mb-1">Importar Balance de Sumas y Saldos</p>
        <p className="text-xs text-zinc-500">Sube el export de tu software contable (Sage, A3, ContaPlus…). Los KPIs se calculan automáticamente y se actualizan en todas las vistas.</p>
      </div>

      {/* Selectores */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-1.5">Sociedad</p>
          <select
            value={selectedId}
            onChange={e => setSelectedId(e.target.value)}
            className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
          >
            <option value="">— Selecciona sociedad —</option>
            {sociedades.map(s => (
              <option key={s.id_ref} value={s.id_ref}>{s.id_ref} — {s.nombre}</option>
            ))}
          </select>
        </div>
        <div>
          <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-1.5">Período (mes/año)</p>
          <input
            type="month"
            value={periodo}
            onChange={e => setPeriodo(e.target.value)}
            className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50"
          />
        </div>
      </div>

      {/* Upload area */}
      <div className="rounded-xl border border-white/5 bg-white/[0.02] p-5 space-y-4">
        {(phase === 'idle' || phase === 'error') && (
          <>
            <label
              onDragOver={e => e.preventDefault()}
              onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) void handleFile(f); }}
              className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-white/10 rounded-xl p-8 cursor-pointer hover:border-blue-500/40 hover:bg-blue-500/5 transition-all group"
            >
              <BookOpen size={26} className="text-zinc-600 group-hover:text-blue-400 transition-colors" />
              <div className="text-center">
                <p className="text-sm font-bold text-zinc-400 group-hover:text-zinc-200">Suelta el balance de sumas y saldos aquí</p>
                <p className="text-xs text-zinc-600 mt-1">o haz clic · formatos .xlsx / .xls</p>
              </div>
              <input ref={inputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) void handleFile(f); }} />
            </label>
            {!canUpload && (
              <p className="text-[11px] text-amber-500/70 flex items-center gap-1.5"><AlertTriangle size={11} />Selecciona sociedad y período antes de subir el archivo.</p>
            )}
            {error && <p className="text-xs text-red-400 flex items-start gap-2 whitespace-pre-line"><AlertTriangle size={12} className="mt-0.5 shrink-0" />{error}</p>}
          </>
        )}

        {phase === 'parsing' && (
          <div className="flex items-center gap-3 py-8 justify-center text-zinc-400 text-sm">
            <RefreshCw size={15} className="animate-spin" />Analizando archivo…
          </div>
        )}

        {phase === 'preview' && parsed && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-zinc-300">
                {parsed.lines.length} cuentas detectadas
                <span className="ml-2 text-zinc-600 font-normal">· hoja "{parsed.sheetUsed}"</span>
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <KpiMini label="Caja disponible"  value={parsed.kpis.caja_disponible}  color="text-emerald-400" />
              <KpiMini label="Deuda bancaria"   value={parsed.kpis.deuda_bancaria}   color="text-rose-400" />
              <KpiMini label="Patrimonio neto"  value={parsed.kpis.patrimonio_neto}  color={parsed.kpis.patrimonio_neto >= 0 ? 'text-emerald-400' : 'text-rose-400'} />
              <KpiMini label="Activo total"     value={parsed.kpis.activo_total} />
              <KpiMini label="Pasivo total"     value={parsed.kpis.pasivo_total} />
              <KpiMini label="Fondo de maniobra" value={parsed.kpis.fondo_maniobra} color={parsed.kpis.fondo_maniobra >= 0 ? 'text-emerald-400' : 'text-rose-400'} />
            </div>
            {!canUpload && (
              <p className="text-[11px] text-amber-500/70 flex items-center gap-1.5"><AlertTriangle size={11} />Selecciona sociedad y período antes de confirmar.</p>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => { void doUpload(); }}
                disabled={!canUpload}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-500/20 border border-blue-500/40 text-blue-200 font-bold hover:bg-blue-500/30 transition-all text-sm disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Upload size={15} />Subir a Supabase
              </button>
              <button onClick={reset} className="px-4 py-3 rounded-xl bg-white/[0.03] border border-white/10 text-zinc-500 hover:text-zinc-300 transition-all text-sm">
                Cancelar
              </button>
            </div>
          </div>
        )}

        {phase === 'uploading' && (
          <div className="flex items-center gap-3 py-8 justify-center text-blue-400 text-sm">
            <RefreshCw size={15} className="animate-spin" />Subiendo a Supabase…
          </div>
        )}

        {phase === 'done' && (
          <div className="space-y-3">
            <div className="flex items-center gap-3 px-4 py-4 bg-emerald-950/40 border border-emerald-500/20 rounded-xl text-emerald-400">
              <Check size={18} />
              <div>
                <p className="font-bold text-sm">Balance importado correctamente</p>
                <p className="text-xs opacity-70 mt-0.5">KPIs actualizados · {parsed?.lines.length ?? 0} cuentas</p>
              </div>
            </div>
            <button onClick={reset} className="w-full py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-zinc-500 hover:text-zinc-300 transition-all text-xs">
              Importar otro balance
            </button>
          </div>
        )}
      </div>

      {/* Historial de períodos importados */}
      {periodos.length > 0 && (
        <div className="space-y-2">
          <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Historial importado</p>
          <div className="rounded-xl border border-white/5 overflow-hidden">
            {periodos.map((p, i) => {
              const soc = sociedades.find(s => s.id_ref === p.sociedad_id);
              const key = `${p.sociedad_id}|${p.periodo}`;
              return (
                <div key={key} className={`flex items-center justify-between px-4 py-2.5 border-b border-white/[0.03] last:border-0 ${i % 2 === 0 ? '' : 'bg-white/[0.01]'}`}>
                  <div>
                    <p className="text-xs font-semibold text-zinc-300">{soc?.nombre ?? p.sociedad_id}</p>
                    <p className="text-[10px] text-zinc-600">{fmtPeriodo(p.periodo)} · {p.lineas} cuentas</p>
                  </div>
                  <button
                    onClick={() => { void doDelete(p.sociedad_id, p.periodo); }}
                    disabled={deleting === key}
                    className="p-1.5 rounded-lg text-zinc-700 hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-40"
                  >
                    {deleting === key ? <RefreshCw size={12} className="animate-spin" /> : <Trash size={12} />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Componentes auxiliares ────────────────────────────────────────────────────

function SocInput({ value, onChange, placeholder, type = 'text' }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50" />
  );
}

function EstadoSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50">
      <option>Activo</option>
      <option>Inactivo</option>
      <option>Liquidada</option>
    </select>
  );
}

function SociedadSelect({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: SociedadRow[] }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50">
      <option value="">— Sin asignar —</option>
      {options.map(s => <option key={s.id_ref} value={s.id_ref}>{s.id_ref} — {s.nombre}</option>)}
    </select>
  );
}

function EstadoBadge({ estado }: { estado: string | null }) {
  const color = estado === 'Activo' ? 'text-emerald-400 bg-emerald-500/10' : estado === 'Liquidada' ? 'text-red-400 bg-red-500/10' : 'text-zinc-400 bg-zinc-800';
  return <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${color}`}>{estado ?? '—'}</span>;
}

function ActionBtn({ onClick, icon, color, disabled }: { onClick: () => void; icon: React.ReactNode; color: 'green' | 'red' | 'zinc'; disabled?: boolean }) {
  const colors = { green: 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30', red: 'bg-red-500/20 text-red-400 hover:bg-red-500/30', zinc: 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700' };
  return (
    <button onClick={onClick} disabled={disabled}
      className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all disabled:opacity-40 ${colors[color]}`}>
      {icon}
    </button>
  );
}
