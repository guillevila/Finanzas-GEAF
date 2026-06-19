import { useState, useRef, useCallback, useEffect } from 'react';
import { X, Upload, FileText } from 'lucide-react';
import { FacturaReviewPanel } from './FacturaReviewPanel';
import { getFacturaArchivoUrl } from '../lib/contabilidadApi';
import type { FacturaRecibida, ConfiguracionContabilidad } from '@alsari/types';

type Props = {
  factura: FacturaRecibida;
  config: ConfiguracionContabilidad | null;
  userEmail: string | null;
  isPrivateMode: boolean;
  sessionPdfUrl?: string | undefined;
  sociedades?: { id: string; nombre: string }[] | undefined;
  onClose: () => void;
  onUpdate: (f: FacturaRecibida) => void;
};

export function FacturaModal({ factura, config, userEmail, isPrivateMode, sessionPdfUrl, sociedades, onClose, onUpdate }: Props) {
  // localPdfUrl: URL arrastrada manualmente por el usuario (solo si no hay otra)
  const [localPdfUrl, setLocalPdfUrl] = useState<string | null>(null);
  const [dragging, setDragging]       = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Cerrar con Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  // Limpiar ObjectURL manual al desmontar (el sessionPdfUrl lo gestiona el padre)
  useEffect(() => {
    return () => { if (localPdfUrl) URL.revokeObjectURL(localPdfUrl); };
  }, [localPdfUrl]);

  const handleFile = useCallback((file: File) => {
    setLocalPdfUrl(prev => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  // Prioridad: URL persistida en BD > PDF de esta sesión > PDF arrastrado manualmente
  const archivoUrl = getFacturaArchivoUrl(factura);
  const pdfUrl = archivoUrl ?? sessionPdfUrl ?? localPdfUrl;

  return (
    // Overlay full-screen
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="relative w-full h-full bg-zinc-950 rounded-2xl border border-white/10 overflow-hidden flex flex-col shadow-2xl">

        {/* ── Barra superior ── */}
        <div className="flex items-center gap-3 px-5 py-3 border-b border-white/[0.06] bg-zinc-900/80 shrink-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <FileText size={14} className="text-zinc-500 shrink-0" />
            <span className="text-xs font-medium text-zinc-300 truncate">
              {factura.numero_factura
                ? `Factura ${factura.numero_factura}`
                : `Factura ${factura.id.slice(0, 8).toUpperCase()}`}
            </span>
            <span className="text-2xs text-zinc-600">·</span>
            <span className="text-2xs text-zinc-500 truncate">{factura.proveedor_nombre}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-500 hover:text-white border border-white/10 hover:border-white/20 rounded-lg transition-colors shrink-0"
            title="Cerrar (Esc)"
          >
            <X size={14} />
          </button>
        </div>

        {/* ── Cuerpo split ── */}
        <div className="flex flex-1 min-h-0">

          {/* ──── Panel izquierdo: visor PDF ──── */}
          <div className="flex-1 border-r border-white/[0.06] bg-zinc-950 min-w-0 flex flex-col">
            {pdfUrl ? (
              <iframe
                src={`${pdfUrl}#navpanes=0&toolbar=0&view=FitH`}
                title="Documento original"
                className="w-full h-full border-0"
              />
            ) : (
              /* Zona de drop para ver el PDF localmente */
              <div
                className={`flex-1 flex flex-col items-center justify-center gap-5 cursor-pointer select-none transition-colors
                  ${dragging
                    ? 'bg-blue-500/5 border-2 border-dashed border-blue-500/40 rounded-xl m-4'
                    : 'hover:bg-white/[0.01]'
                  }`}
                onClick={() => fileRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false); }}
                onDrop={handleDrop}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={handleInputChange}
                />

                <div className="w-20 h-20 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-center">
                  <FileText size={36} className="text-zinc-600" />
                </div>

                <div className="text-center space-y-2 max-w-xs px-4">
                  <p className="text-sm font-medium text-zinc-300">
                    Arrastra aquí el PDF para verlo
                  </p>
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    Muestra el documento original junto al extracto del OCR para validar los datos.
                  </p>
                  <p className="text-2xs text-zinc-700">
                    El archivo no se sube — solo se visualiza localmente.
                  </p>
                </div>

                <div className="flex items-center gap-2 px-5 py-2.5 border border-white/10 hover:border-white/20 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors bg-white/[0.02]">
                  <Upload size={12} />
                  Cargar PDF
                </div>
              </div>
            )}

            {/* Barra inferior — solo cuando el PDF no está en BD */}
            {!archivoUrl && pdfUrl && (
              <div className="flex items-center gap-2 px-4 py-2 border-t border-white/[0.06] bg-zinc-900/60 shrink-0">
                <span className="text-2xs text-zinc-600 flex-1">
                  {sessionPdfUrl && !localPdfUrl ? 'PDF de la sesión actual' : 'Vista local — no persistida'}
                </span>
                <button
                  onClick={() => fileRef.current?.click()}
                  className="text-2xs font-medium text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  Cambiar PDF
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={handleInputChange}
                />
              </div>
            )}
          </div>

          {/* ──── Panel derecho: FacturaReviewPanel ──── */}
          <div className="w-[480px] shrink-0 flex flex-col min-h-0 overflow-hidden">
            <FacturaReviewPanel
              factura={factura}
              config={config}
              userEmail={userEmail}
              isPrivateMode={isPrivateMode}
              sociedades={sociedades}
              onClose={onClose}
              onUpdate={onUpdate}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
