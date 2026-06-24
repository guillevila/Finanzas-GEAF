// ─────────────────────────────────────────────────────────────────────────────
// PR F.1 — Capa de E/S: extrae items de texto con coordenadas de un PDF usando
// pdfjs-dist. Es la ÚNICA pieza que depende de pdfjs; la lógica de parseo vive en
// `pdfSantander.ts` (pura y testeable). pdfjs se carga de forma diferida (dynamic
// import) para no inflar el bundle: solo se descarga al importar un PDF.
// ─────────────────────────────────────────────────────────────────────────────
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PdfDoc, PdfTextItem, ResultadoParsePdf } from './pdfSantander';
import { parseSantanderDoc } from './pdfSantander';

/** Extrae los items de texto (con x,y,ancho) de cada página del PDF. */
export async function extractPdfItems(data: ArrayBuffer): Promise<PdfDoc> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(data) });
  const pdf = await loadingTask.promise;

  const pages: PdfTextItem[][] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items: PdfTextItem[] = [];
    for (const raw of content.items) {
      if (!('str' in raw)) continue; // descarta TextMarkedContent
      const t = raw as { str: string; transform: number[]; width: number };
      const str = t.str;
      if (str === undefined) continue;
      items.push({
        str,
        x: t.transform[4] ?? 0,
        y: t.transform[5] ?? 0,
        w: t.width ?? 0,
      });
    }
    pages.push(items);
  }
  try {
    await loadingTask.destroy();
  } catch {
    /* liberar recursos; ignorar si ya está destruido */
  }
  return { pages };
}

/**
 * Punto de entrada para la UI: lee el PDF, detecta Santander, parsea y valida.
 * Lanza `PdfSantanderError` (re-exportado desde pdfSantander) si no es Santander,
 * no hay movimientos o la validación de saldo encadenado falla.
 */
export async function parsePdfSantander(data: ArrayBuffer): Promise<ResultadoParsePdf> {
  const doc = await extractPdfItems(data);
  return parseSantanderDoc(doc);
}

export { PdfSantanderError } from './pdfSantander';
export type { ResultadoParsePdf, MetaExtractoPdf } from './pdfSantander';
