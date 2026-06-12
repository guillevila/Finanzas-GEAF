import { useEffect, useState, useRef } from 'react';
import {
  Upload, X, CheckCircle, Loader2, AlertTriangle,
  Filter, RefreshCw, ChevronDown, ChevronUp, Edit2, Trash2,
} from 'lucide-react';
import {
  getMovimientos, insertMovimientos, updateMovimiento, deleteMovimiento, getReglas,
} from '../../lib/contabilidadApi';
import { parsearExtracto } from '../../lib/csvParsers';
import { enriquecerMovimiento } from '../../lib/categorizacion';
import type { MovimientoBancario, BancoOrigen, ReglaCategorizacion, CategoriaMovimiento } from '@alsari/types';

// ── Constantes ────────────────────────────────────────────────────────────────

const BANCOS: { value: BancoOrigen; label: string }[] = [
  { value: 'santander',  label: 'Santander' },
  { value: 'bbva',       label: 'BBVA' },
  { value: 'caixabank',  label: 'CaixaBank' },
  { value: 'caja_rural', label: 'Caja Rural' },
  { value: 'otro',       label: 'Otro (genérico)' },
];

const CATEGORIAS: CategoriaMovimiento[] = [
  'intragrupo_salida', 'intragrupo_entrada', 'rentas_cobradas',
  'cobros_operacion_inmobiliaria', 'gastos_inmobiliarios', 'bancarios',
  'fiscal', 'notaria_legal', 'devoluciones', 'proveedores',
  'personal', 'dividendos', 'rendimientos_financieros', 'extraordinario',
];

const CATEGORIA_LABEL: Record<CategoriaMovimiento, string> = {
  intragrupo_salida:             'Intragrupo ↑',
  intragrupo_entrada:            'Intragrupo ↓',
  rentas_cobradas:               'Rentas',
  cobros_operacion_inmobiliaria: 'Cobros oper.',
  gastos_inmobiliarios:          'Inmobiliario',
  bancarios:                     'Bancarios',
  fiscal:                        'Fiscal',
  notaria_legal:                 'Notaría',
  devoluciones:                  'Devolución',
  proveedores:                   'Proveedores',
  personal:                      'Personal',
  dividendos:                    'Dividendos',
  rendimientos_financieros:      'Rendimientos',
  extraordinario:                'Extraordinario',
};

const CATEGORIA_COLOR: Record<CategoriaMovimiento, string> = {
  intragrupo_salida:             'bg-violet-500/20 text-violet-300',
  intragrupo_entrada:            'bg-violet-500/20 text-violet-300',
  rentas_cobradas:               'bg-emerald-500/20 text-emerald-300',
  cobros_operacion_inmobiliaria: 'bg-emerald-500/20 text-emerald-300',
  gastos_inmobiliarios:          'bg-orange-500/20 text-orange-300',
  bancarios:                     'bg-blue-500/20 text-blue-300',
  fiscal:                        'bg-rose-500/20 text-rose-300',
  notaria_legal:                 'bg-amber-500/20 text-amber-300',
  devoluciones:                  'bg-cyan-500/20 text-cyan-300',
  proveedores:                   'bg-zinc-500/20 text-zinc-300',
  personal:                      'bg-pink-500/20 text-pink-300',
  dividendos:                    'bg-indigo-500/20 text-indigo-300',
  rendimientos_financieros:      'bg-purple-500/20 text-purple-300',
  extraordinario:                'bg-zinc-700/40 text-zinc-400',
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function CategoriaBadge({ cat }: { cat: CategoriaMovimiento | null }) {
  if (!cat) return <span className="text-2xs font-medium px-2 py-0.5 rounded-full bg-zinc-700/40 text-zinc-500">—</span>;
  return (
    <span className={`text-2xs font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${CATEGORIA_COLOR[cat]}`}>
      {CATEGORIA_LABEL[cat]}
    </span>
  );
}

// ── Panel de importación ──────────────────────────────────────────────────────

type ImportState = 'idle' | 'preview' | 'importing' | 'done' | 'error';

type ImportPanelProps = {
  sociedades: { id: string; nombre: string }[];
  reglas: ReglaCategorizacion[];
  onClose: () => void;
  onDone: () => void;
};

type EnrichedRow = ReturnType<typeof enriquecerMovimiento>;

function ImportPanel({ sociedades, reglas, onClose, onDone }: ImportPanelProps) {
  const [banco, setBanco]       = useState<BancoOrigen>('santander');
  const [sociedad, setSociedad] = useState(sociedades[0]?.id ?? '');
  const [iban, setIban]         = useState('');
  const [state, setState]       = useState<ImportState>('idle');
  const [preview, setPreview]   = useState<EnrichedRow[]>([]);
  const [result, setResult]     = useState<{ ok: number; err: number } | null>(null);
  const fileRef                 = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const csv = ev.target?.result as string;
      const raw = parsearExtracto(csv, banco);
      const enriched = raw.map(r => enriquecerMovimiento(r, sociedad, iban, banco, `csv_${banco}`, reglas));
      setPreview(enriched);
      setState('preview');
    };
    reader.readAsText(file, 'latin1');
  };

  const handleImport = async () => {
    setState('importing');
    try {
      const inserted = await insertMovimientos(preview);
      setResult({ ok: inserted.length, err: preview.length - inserted.length });
      setState('done');
    } catch {
      setState('error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl bg-zinc-950 border border-white/10 rounded-2xl overflow-hidden shadow-2xl">

        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
          <h2 className="text-sm font-semibold text-white uppercase tracking-widest">Importar extracto</h2>
          <button onClick={onClose} className="text-zinc-600 hover:text-zinc-300 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {(state === 'idle' || state === 'preview') && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label">Banco</label>
                <select value={banco} onChange={e => setBanco(e.target.value as BancoOrigen)} className="field-input" disabled={state === 'preview'}>
                  {BANCOS.map(b => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label">Sociedad</label>
                <select value={sociedad} onChange={e => setSociedad(e.target.value)} className="field-input" disabled={state === 'preview'}>
                  {sociedades.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <label className="field-label">IBAN</label>
                <input type="text" value={iban} onChange={e => setIban(e.target.value.toUpperCase())} placeholder="ES00 0000 0000 0000 0000 0000" className="field-input font-mono" disabled={state === 'preview'} />
              </div>
            </div>
          )}

          {state === 'idle' && (
            <div>
              <label className="field-label">Fichero CSV</label>
              <input ref={fileRef} type="file" accept=".csv,.txt" onChange={handleFile} className="hidden" />
              <button
                onClick={() => fileRef.current?.click()}
                className="w-full border border-dashed border-white/10 rounded-xl py-10 flex flex-col items-center gap-2 text-zinc-500 hover:text-zinc-300 hover:border-white/20 transition-all"
              >
                <Upload size={24} />
                <span className="text-sm font-medium">Haz clic para seleccionar el CSV del banco</span>
                <span className="text-xs text-zinc-600">Soportado: Santander, BBVA, CaixaBank, Caja Rural</span>
              </button>
            </div>
          )}

          {state === 'preview' && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-medium text-zinc-300">{preview.length} movimientos detectados</p>
                <button onClick={() => { setState('idle'); setPreview([]); if (fileRef.current) fileRef.current.value = ''; }} className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
                  Cambiar fichero
                </button>
              </div>
              <div className="rounded-xl border border-white/5 overflow-auto max-h-64">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-white/5 bg-zinc-900/60 sticky top-0">
                      {['Fecha', 'Concepto', 'Categoría', 'Importe'].map(h => (
                        <th key={h} className={`text-2xs font-semibold text-zinc-500 uppercase tracking-widest px-3 py-2 ${h === 'Importe' ? 'text-right' : 'text-left'}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.03]">
                    {preview.slice(0, 50).map((m, i) => (
                      <tr key={i} className="hover:bg-white/[0.01]">
                        <td className="px-3 py-1.5 font-mono text-zinc-400">{m.fecha}</td>
                        <td className="px-3 py-1.5 text-zinc-200 max-w-xs truncate">{m.concepto}</td>
                        <td className="px-3 py-1.5"><CategoriaBadge cat={m.categoria} /></td>
                        <td className={`px-3 py-1.5 font-mono text-right font-medium ${m.importe >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {m.importe >= 0 ? '+' : ''}{m.importe.toLocaleString('es-ES', { minimumFractionDigits: 2 })} €
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {preview.length > 50 && <p className="text-2xs text-zinc-600 mt-1">Mostrando 50 de {preview.length}. Se importarán todos.</p>}
            </div>
          )}

          {state === 'importing' && (
            <div className="flex flex-col items-center gap-3 py-8">
              <Loader2 size={24} className="animate-spin text-blue-400" />
              <p className="text-sm text-zinc-400">Importando {preview.length} movimientos…</p>
            </div>
          )}

          {state === 'done' && result && (
            <div className="flex flex-col items-center gap-3 py-8">
              <CheckCircle size={32} className="text-emerald-400" />
              <p className="text-sm font-medium text-white">Importación completada</p>
              <p className="text-xs text-zinc-400">{result.ok} insertados{result.err > 0 ? ` · ${result.err} errores` : ''}</p>
            </div>
          )}

          {state === 'error' && (
            <div className="flex flex-col items-center gap-3 py-8">
              <AlertTriangle size={32} className="text-rose-400" />
              <p className="text-sm text-zinc-400">Error al importar. Revisa la consola.</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5 bg-zinc-950">
          {state === 'done' ? (
            <button onClick={onDone} className="px-5 py-2 text-xs font-semibold uppercase tracking-widest bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors">Ver movimientos</button>
          ) : state === 'preview' ? (
            <>
              <button onClick={onClose} className="px-4 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-300 transition-colors">Cancelar</button>
              <button onClick={() => { void handleImport(); }} className="px-5 py-2 text-xs font-semibold uppercase tracking-widest bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors">
                Importar {preview.length} movimientos
              </button>
            </>
          ) : state === 'idle' ? (
            <button onClick={onClose} className="px-4 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-300 transition-colors">Cancelar</button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

// ── Fila editable ─────────────────────────────────────────────────────────────

type MovRowProps = {
  m: MovimientoBancario;
  isPrivateMode: boolean;
  onToggleRevisado: (id: string, revisado: boolean) => void;
  onChangeCategoria: (id: string, cat: CategoriaMovimiento) => void;
  onDelete: (id: string) => void;
};

function MovRow({ m, isPrivateMode, onToggleRevisado, onChangeCategoria, onDelete }: MovRowProps) {
  const [editCat, setEditCat] = useState(false);

  return (
    <tr className="hover:bg-white/[0.02] transition-colors group">
      <td className="px-4 py-3 text-xs text-zinc-400 font-mono whitespace-nowrap">{m.fecha}</td>
      <td className="px-4 py-3 text-xs text-zinc-200 max-w-[260px]">
        <p className="truncate">{m.concepto}</p>
        {m.entidad_contraparte && (
          <p className="text-2xs text-zinc-500 truncate">{m.entidad_contraparte}</p>
        )}
      </td>
      <td className="px-4 py-3">
        {editCat ? (
          <select
            autoFocus
            value={m.categoria ?? ''}
            onBlur={() => setEditCat(false)}
            onChange={e => { onChangeCategoria(m.id, e.target.value as CategoriaMovimiento); setEditCat(false); }}
            className="bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-xs text-white outline-none"
          >
            {CATEGORIAS.map(c => <option key={c} value={c}>{CATEGORIA_LABEL[c]}</option>)}
          </select>
        ) : (
          <button onClick={() => setEditCat(true)} className="flex items-center gap-1 group/cat">
            <CategoriaBadge cat={m.categoria} />
            <Edit2 size={10} className="text-zinc-700 opacity-0 group-hover/cat:opacity-100 transition-opacity" />
          </button>
        )}
      </td>
      <td className={`px-4 py-3 text-xs font-medium text-right font-mono whitespace-nowrap ${m.importe >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
        {isPrivateMode ? '****' : `${m.importe >= 0 ? '+' : ''}${m.importe.toLocaleString('es-ES', { minimumFractionDigits: 2 })} €`}
      </td>
      <td className="px-4 py-3 text-center">
        <button onClick={() => onToggleRevisado(m.id, !m.revisado)} title={m.revisado ? 'Marcar sin revisar' : 'Marcar como revisado'}>
          <span className={`inline-block h-2.5 w-2.5 rounded-full border transition-all ${m.revisado ? 'bg-emerald-500 border-emerald-500' : 'border-zinc-600 hover:border-zinc-400'}`} />
        </button>
      </td>
      <td className="px-4 py-3 text-center">
        <button
          onClick={() => { if (confirm('¿Eliminar este movimiento?')) onDelete(m.id); }}
          className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-rose-400 transition-all"
        >
          <Trash2 size={12} />
        </button>
      </td>
    </tr>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

type Props = {
  isPrivateMode: boolean;
  sociedades: { id: string; nombre: string }[];
  reglas: ReglaCategorizacion[];
};

type FiltroRevisado = '' | 'true' | 'false';

export function MovimientosBancarios({ isPrivateMode, sociedades, reglas: reglasProp }: Props) {
  const [movimientos, setMovimientos] = useState<MovimientoBancario[]>([]);
  const [loading, setLoading]         = useState(true);
  const [showImport, setShowImport]   = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [reglas, setReglas]           = useState<ReglaCategorizacion[]>(reglasProp);

  const [filtSociedad, setFiltSociedad]     = useState('');
  const [filtDesde, setFiltDesde]           = useState('');
  const [filtHasta, setFiltHasta]           = useState('');
  const [filtCategoria, setFiltCategoria]   = useState('');
  const [filtRevisado, setFiltRevisado]     = useState<FiltroRevisado>('');

  const fetchMovimientos = async () => {
    setLoading(true);
    try {
      const params: Parameters<typeof getMovimientos>[0] = { limit: 200 };
      if (filtSociedad)  params.sociedad  = filtSociedad;
      if (filtDesde)     params.desde     = filtDesde;
      if (filtHasta)     params.hasta     = filtHasta;
      if (filtCategoria) params.categoria = filtCategoria;
      if (filtRevisado !== '') params.revisado = filtRevisado === 'true';
      setMovimientos(await getMovimientos(params));
    } catch { /* silently fail */ }
    setLoading(false);
  };

  useEffect(() => {
    void fetchMovimientos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (reglasProp.length > 0) setReglas(reglasProp);
    else void getReglas().then(setReglas).catch(() => {});
  }, [reglasProp]);

  const handleToggleRevisado = (id: string, revisado: boolean) => {
    void updateMovimiento(id, { revisado });
    setMovimientos(prev => prev.map(m => m.id === id ? { ...m, revisado } : m));
  };

  const handleChangeCategoria = (id: string, cat: CategoriaMovimiento) => {
    void updateMovimiento(id, { categoria: cat });
    setMovimientos(prev => prev.map(m => m.id === id ? { ...m, categoria: cat } : m));
  };

  const handleDelete = (id: string) => {
    void deleteMovimiento(id);
    setMovimientos(prev => prev.filter(m => m.id !== id));
  };

  const totalImporte = movimientos.reduce((s, m) => s + m.importe, 0);

  return (
    <div className="space-y-5">

      {/* Toolbar */}
      <div className="flex items-center gap-3">
        <button onClick={() => setShowImport(true)} className="flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-widest bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors">
          <Upload size={14} />Importar CSV
        </button>
        <button
          onClick={() => setShowFilters(v => !v)}
          className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl border transition-all ${showFilters ? 'bg-white/5 border-white/10 text-zinc-200' : 'border-white/5 text-zinc-500 hover:text-zinc-300'}`}
        >
          <Filter size={13} />Filtros{showFilters ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </button>
        <button onClick={() => { void fetchMovimientos(); }} className="ml-auto text-zinc-600 hover:text-zinc-300 transition-colors" title="Recargar">
          <RefreshCw size={14} />
        </button>
        {!isPrivateMode && movimientos.length > 0 && (
          <span className={`text-xs font-medium font-mono ${totalImporte >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            Saldo: {totalImporte >= 0 ? '+' : ''}{totalImporte.toLocaleString('es-ES', { minimumFractionDigits: 2 })} €
          </span>
        )}
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 rounded-2xl border border-white/5 bg-zinc-900/40 p-4">
          <div>
            <label className="field-label">Sociedad</label>
            <select value={filtSociedad} onChange={e => setFiltSociedad(e.target.value)} className="field-input">
              <option value="">Todas</option>
              {sociedades.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label">Categoría</label>
            <select value={filtCategoria} onChange={e => setFiltCategoria(e.target.value)} className="field-input">
              <option value="">Todas</option>
              {CATEGORIAS.map(c => <option key={c} value={c}>{CATEGORIA_LABEL[c]}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label">Desde</label>
            <input type="date" value={filtDesde} onChange={e => setFiltDesde(e.target.value)} className="field-input" />
          </div>
          <div>
            <label className="field-label">Hasta</label>
            <input type="date" value={filtHasta} onChange={e => setFiltHasta(e.target.value)} className="field-input" />
          </div>
          <div>
            <label className="field-label">Revisado</label>
            <select value={filtRevisado} onChange={e => setFiltRevisado(e.target.value as FiltroRevisado)} className="field-input">
              <option value="">Todos</option>
              <option value="true">Revisados</option>
              <option value="false">Sin revisar</option>
            </select>
          </div>
          <div className="flex items-end">
            <button onClick={() => { void fetchMovimientos(); }} className="w-full px-4 py-2 text-xs font-semibold uppercase tracking-widest bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl transition-colors">
              Aplicar
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl border border-white/5 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={20} className="animate-spin text-zinc-600" />
          </div>
        ) : movimientos.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-zinc-600 text-sm mb-2">No hay movimientos</p>
            <button onClick={() => setShowImport(true)} className="text-blue-400 text-xs hover:text-blue-300 font-medium">
              Importar extracto →
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead>
                <tr className="border-b border-white/5 bg-zinc-900/60">
                  {['Fecha', 'Concepto', 'Categoría', 'Importe', 'Rev.', ''].map(h => (
                    <th key={h} className={`text-2xs font-semibold text-zinc-500 uppercase tracking-widest px-4 py-3 ${h === 'Importe' ? 'text-right' : h === 'Rev.' ? 'text-center' : 'text-left'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {movimientos.map(m => (
                  <MovRow
                    key={m.id}
                    m={m}
                    isPrivateMode={isPrivateMode}
                    onToggleRevisado={handleToggleRevisado}
                    onChangeCategoria={handleChangeCategoria}
                    onDelete={handleDelete}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-zinc-600 text-right">
        {movimientos.length} movimientos · {movimientos.filter(m => !m.revisado).length} sin revisar
      </p>

      {showImport && (
        <ImportPanel
          sociedades={sociedades}
          reglas={reglas}
          onClose={() => setShowImport(false)}
          onDone={() => { setShowImport(false); void fetchMovimientos(); }}
        />
      )}
    </div>
  );
}
