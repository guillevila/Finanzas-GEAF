import { useState, useEffect, useCallback } from 'react';
import { Plus, Loader2, X, Pencil, Users, Check, AlertTriangle } from 'lucide-react';
import { getContactos, insertContacto, updateContacto, deleteContacto } from '../../lib/contabilidadApi';
import type { Contacto } from '@alsari/types';

// ── Badge helpers ─────────────────────────────────────────────────────────────

const TIPO_BADGE: Record<Contacto['tipo'], string> = {
  proveedor: 'bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/20',
  cliente:   'bg-sky-500/15    text-sky-300    ring-1 ring-sky-500/20',
  ambos:     'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/20',
};
const TIPO_LABEL: Record<Contacto['tipo'], string> = {
  proveedor: 'Proveedor',
  cliente:   'Cliente',
  ambos:     'Ambos',
};

// ── ContactoForm ──────────────────────────────────────────────────────────────

type FormData = {
  nombre: string; nif: string; tipo: Contacto['tipo'];
  email: string; telefono: string; direccion: string; notas: string;
};

const EMPTY_FORM: FormData = {
  nombre: '', nif: '', tipo: 'proveedor',
  email: '', telefono: '', direccion: '', notas: '',
};

function ContactoModal({
  contacto, onSave, onClose,
}: {
  contacto: Contacto | null;
  onSave: (c: Contacto) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<FormData>(
    contacto
      ? {
          nombre:    contacto.nombre,
          nif:       contacto.nif       ?? '',
          tipo:      contacto.tipo,
          email:     contacto.email     ?? '',
          telefono:  contacto.telefono  ?? '',
          direccion: contacto.direccion ?? '',
          notas:     contacto.notas     ?? '',
        }
      : { ...EMPTY_FORM },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState<string | null>(null);

  const set = (k: keyof FormData) => (v: string) => setForm(f => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nombre.trim()) { setError('El nombre es obligatorio'); return; }
    setSaving(true);
    setError(null);
    try {
      if (contacto) {
        await updateContacto(contacto.id, {
          nombre:    form.nombre.trim(),
          nif:       form.nif       || null,
          tipo:      form.tipo,
          email:     form.email     || null,
          telefono:  form.telefono  || null,
          direccion: form.direccion || null,
          notas:     form.notas     || null,
        });
        onSave({ ...contacto, ...form, nif: form.nif || null, email: form.email || null,
          telefono: form.telefono || null, direccion: form.direccion || null, notas: form.notas || null });
      } else {
        const created = await insertContacto({
          nombre:    form.nombre.trim(),
          nif:       form.nif       || null,
          tipo:      form.tipo,
          email:     form.email     || null,
          telefono:  form.telefono  || null,
          direccion: form.direccion || null,
          notas:     form.notas     || null,
        });
        onSave(created);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [onClose]);

  const lbl = 'block text-2xs font-medium text-zinc-500 uppercase tracking-widest mb-1';
  const inp = 'w-full bg-transparent border-b border-white/[0.08] focus:border-white/20 text-sm text-white placeholder:text-zinc-700 focus:outline-none transition-colors py-1.5 [color-scheme:dark]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-lg bg-zinc-950 rounded-2xl border border-white/10 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06]">
          <h3 className="text-sm font-medium text-white">
            {contacto ? 'Editar contacto' : 'Nuevo contacto'}
          </h3>
          <button onClick={onClose} className="p-1.5 text-zinc-500 hover:text-white transition-colors rounded-md hover:bg-white/5">
            <X size={14} />
          </button>
        </div>

        <form onSubmit={e => { void handleSubmit(e); }} className="px-6 py-5 space-y-5">

          {error && (
            <div className="flex items-center gap-2 bg-rose-500/8 border border-rose-500/20 rounded-lg px-3 py-2.5">
              <AlertTriangle size={12} className="text-rose-400 shrink-0" />
              <p className="text-xs text-rose-300">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className={lbl}>Nombre <span className="text-rose-400/70">*</span></label>
              <input value={form.nombre} onChange={e => set('nombre')(e.target.value)} className={inp} placeholder="Empresa o persona" autoFocus />
            </div>
            <div>
              <label className={lbl}>NIF / CIF</label>
              <input value={form.nif} onChange={e => set('nif')(e.target.value)} className={inp} placeholder="B12345678" />
            </div>
            <div>
              <label className={lbl}>Tipo</label>
              <div className="flex gap-2 mt-1">
                {(['proveedor', 'cliente', 'ambos'] as Contacto['tipo'][]).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => set('tipo')(t)}
                    className={`flex-1 py-1 text-xs font-medium rounded-lg border transition-all
                      ${form.tipo === t ? TIPO_BADGE[t] : 'border-white/[0.08] text-zinc-500 hover:text-zinc-300'}`}
                  >
                    {TIPO_LABEL[t]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={lbl}>Email</label>
              <input type="email" value={form.email} onChange={e => set('email')(e.target.value)} className={inp} placeholder="contacto@empresa.com" />
            </div>
            <div>
              <label className={lbl}>Teléfono</label>
              <input value={form.telefono} onChange={e => set('telefono')(e.target.value)} className={inp} placeholder="+34 600 000 000" />
            </div>
            <div className="col-span-2">
              <label className={lbl}>Dirección</label>
              <input value={form.direccion} onChange={e => set('direccion')(e.target.value)} className={inp} placeholder="Calle, Ciudad, CP" />
            </div>
            <div className="col-span-2">
              <label className={lbl}>Notas</label>
              <textarea
                value={form.notas}
                onChange={e => set('notas')(e.target.value)}
                rows={2}
                className="w-full bg-transparent border-b border-white/[0.08] focus:border-white/20 text-sm text-white placeholder:text-zinc-700 focus:outline-none transition-colors py-1.5 resize-none"
                placeholder="Condiciones de pago, observaciones…"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 text-xs font-medium text-zinc-500 hover:text-zinc-300 border border-white/[0.08] hover:border-white/15 rounded-xl transition-all"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors disabled:opacity-50"
            >
              {saving ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
              {contacto ? 'Guardar cambios' : 'Crear contacto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

type Props = {
  isPrivateMode: boolean;
  sociedades: { id: string; nombre: string }[];
  reglas: unknown[];
  userEmail: string | null;
};

export function Contactos({ isPrivateMode }: Props) {
  const [contactos, setContactos] = useState<Contacto[]>([]);
  const [loading, setLoading]     = useState(true);
  const [modal, setModal]         = useState<'new' | Contacto | null>(null);
  const [filtroTipo, setFiltroTipo] = useState<Contacto['tipo'] | 'todos'>('todos');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getContactos();
      setContactos(data);
    } catch { /* silently */ }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const visible = filtroTipo === 'todos'
    ? contactos
    : contactos.filter(c => c.tipo === filtroTipo || c.tipo === 'ambos');

  function handleSave(c: Contacto) {
    setContactos(prev => {
      const exists = prev.find(x => x.id === c.id);
      return exists ? prev.map(x => x.id === c.id ? c : x) : [c, ...prev];
    });
    setModal(null);
  }

  async function handleDelete(id: string) {
    if (!confirm('¿Eliminar este contacto?')) return;
    try {
      await deleteContacto(id);
      setContactos(prev => prev.filter(c => c.id !== id));
    } catch { /* silently */ }
  }

  return (
    <div className="space-y-5">

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <button
          onClick={() => setModal('new')}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-widest bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors"
        >
          <Plus size={13} />Nuevo contacto
        </button>

        {/* Tipo filter */}
        <div className="flex items-center gap-1 ml-auto">
          {(['todos', 'proveedor', 'cliente', 'ambos'] as const).map(t => (
            <button
              key={t}
              onClick={() => setFiltroTipo(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap
                ${filtroTipo === t ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.03]'}`}
            >
              {t === 'todos' ? 'Todos' : TIPO_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={20} className="animate-spin text-zinc-600" />
        </div>
      ) : visible.length === 0 ? (
        <div className="py-20 flex flex-col items-center gap-3 text-zinc-600">
          <Users size={32} className="opacity-30" />
          <p className="text-sm">
            {contactos.length === 0
              ? 'Sin contactos. Los proveedores se guardan automáticamente al procesar facturas.'
              : 'Sin contactos en esta categoría.'}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/5 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 bg-zinc-900/60">
                {['Nombre', 'NIF', 'Tipo', 'Email', 'Teléfono', ''].map(h => (
                  <th key={h} className={`text-2xs font-semibold text-zinc-500 uppercase tracking-widest px-4 py-3 text-left
                    ${h === '' ? 'w-16 text-center' : ''}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {visible.map(c => (
                <tr
                  key={c.id}
                  onClick={() => setModal(c)}
                  className="cursor-pointer hover:bg-white/[0.02] transition-colors group"
                >
                  <td className="px-4 py-3">
                    <p className="text-xs font-medium text-zinc-200">{c.nombre}</p>
                    {c.direccion && (
                      <p className="text-2xs text-zinc-600 truncate max-w-[180px]">{c.direccion}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-zinc-400 font-mono">{c.nif ?? '—'}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center text-2xs font-medium px-2 py-0.5 rounded-full ${TIPO_BADGE[c.tipo]}`}>
                      {TIPO_LABEL[c.tipo]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-zinc-500">{isPrivateMode ? '****' : (c.email ?? '—')}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-zinc-500">{isPrivateMode ? '****' : (c.telefono ?? '—')}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={e => { e.stopPropagation(); setModal(c); }}
                        className="p-1.5 text-zinc-600 hover:text-zinc-300 rounded-md hover:bg-white/5 transition-colors"
                        title="Editar"
                      >
                        <Pencil size={11} />
                      </button>
                      <button
                        onClick={e => { e.stopPropagation(); void handleDelete(c.id); }}
                        className="p-1.5 text-zinc-600 hover:text-rose-400 rounded-md hover:bg-white/5 transition-colors"
                        title="Eliminar"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-zinc-600 text-right">{visible.length} contactos</p>

      {/* Modal */}
      {modal !== null && (
        <ContactoModal
          contacto={modal === 'new' ? null : modal}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
