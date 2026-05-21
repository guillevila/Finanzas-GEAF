// Supabase Edge Function: procesar-factura
// Recibe un PDF o imagen de factura, extrae datos con Claude Vision,
// y crea un registro en facturas_recibidas con estado 'borrador_ocr'.
//
// Despliegue:
//   supabase functions deploy procesar-factura
//   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const PROMPT = `Eres un experto en análisis de facturas españolas. Analiza la factura adjunta y devuelve ÚNICAMENTE JSON válido con este formato exacto, sin texto adicional ni markdown:

{
  "proveedor_nombre": "nombre de la empresa emisora de la factura",
  "proveedor_nif": "CIF o NIF de la empresa emisora, o null si no aparece",
  "numero_factura": "número de factura, o null",
  "fecha_factura": "YYYY-MM-DD",
  "fecha_vencimiento": "YYYY-MM-DD o null",
  "base_imponible": 0.00,
  "tipo_iva": 21,
  "cuota_iva": 0.00,
  "retencion_pct": 0,
  "retencion_importe": 0.00,
  "total": 0.00,
  "concepto": "descripción breve del servicio o producto, o null",
  "confidence": {
    "proveedor_nombre": 0.95,
    "proveedor_nif": 0.80,
    "numero_factura": 0.90,
    "fecha_factura": 0.95,
    "fecha_vencimiento": 0.70,
    "base_imponible": 0.95,
    "tipo_iva": 0.99,
    "cuota_iva": 0.90,
    "retencion_pct": 0.80,
    "retencion_importe": 0.75,
    "total": 0.99,
    "concepto": 0.65
  }
}

Notas:
- Números con punto decimal (1234.56), no coma
- Fechas en formato YYYY-MM-DD
- El IVA más frecuente en España es 21%, también puede ser 10% o 4%
- La retención IRPF aplica habitualmente a profesionales autónomos (15% o 7%)
- Si un campo no aparece en la factura, usa null
- La confidence es tu estimación de certeza sobre el valor extraído (0 = sin dato, 1 = completamente seguro)`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: CORS });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const sociedadId = (formData.get('sociedad_id') as string | null) ?? 'desconocida';

    if (!(file instanceof File)) {
      return new Response(JSON.stringify({ error: 'Se requiere un fichero PDF o imagen' }), {
        status: 400, headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    // ── 1. Convertir a base64 ─────────────────────────────────────────────────
    const bytes = new Uint8Array(await file.arrayBuffer());
    let b64 = '';
    const chunk = 8192;
    for (let i = 0; i < bytes.length; i += chunk) {
      b64 += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    b64 = btoa(b64);

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const mediaType: string = isPdf ? 'application/pdf' : (file.type || 'image/jpeg');

    // ── 2. Llamar a Claude Vision ─────────────────────────────────────────────
    const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY') ?? '';
    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': anthropicKey,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'pdfs-2024-09-25',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1024,
        messages: [{
          role: 'user',
          content: [
            isPdf
              ? { type: 'document', source: { type: 'base64', media_type: mediaType, data: b64 } }
              : { type: 'image',    source: { type: 'base64', media_type: mediaType, data: b64 } },
            { type: 'text', text: PROMPT },
          ],
        }],
      }),
    });

    if (!anthropicRes.ok) {
      const errText = await anthropicRes.text();
      return new Response(JSON.stringify({ error: `Error Claude: ${errText.slice(0, 300)}` }), {
        status: 500, headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    const anthropicData = await anthropicRes.json() as { content?: { text?: string }[] };
    const rawText = anthropicData.content?.[0]?.text ?? '{}';

    // Claude a veces envuelve el JSON en markdown — extraemos el objeto
    const match = rawText.match(/\{[\s\S]*\}/);
    let extracted: Record<string, unknown> = {};
    try { extracted = JSON.parse(match?.[0] ?? '{}') as Record<string, unknown>; }
    catch { /* si falla el parse, extracted queda vacío */ }

    // ── 3. Calcular importes ──────────────────────────────────────────────────
    const base  = Number(extracted.base_imponible)  || 0;
    const tiva  = Number(extracted.tipo_iva)         || 21;
    const civa  = Number(extracted.cuota_iva)        || +( base * tiva / 100).toFixed(2);
    const rpct  = Number(extracted.retencion_pct)    || 0;
    const rimp  = Number(extracted.retencion_importe)|| 0;
    const total = Number(extracted.total)            || +(base + civa).toFixed(2);

    // ── 4. Guardar en Supabase ────────────────────────────────────────────────
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data, error } = await supabase
      .from('facturas_recibidas')
      .insert({
        sociedad_id_ref:  sociedadId,
        estado:           'borrador_ocr',
        proveedor_nombre: (extracted.proveedor_nombre as string) || 'Proveedor desconocido',
        proveedor_nif:    (extracted.proveedor_nif    as string | null)  ?? null,
        numero_factura:   (extracted.numero_factura   as string | null)  ?? null,
        fecha_factura:    (extracted.fecha_factura     as string) || new Date().toISOString().slice(0, 10),
        fecha_vencimiento:(extracted.fecha_vencimiento as string | null) ?? null,
        base_imponible:   base,
        tipo_iva:         tiva,
        cuota_iva:        civa,
        retencion_pct:    rpct,
        retencion_importe:rimp,
        total,
        total_a_pagar:    total - rimp,
        concepto:         (extracted.concepto as string | null) ?? null,
        ocr_raw:          extracted,
        ocr_confianza:    (extracted.confidence as Record<string, number> | null) ?? null,
      })
      .select()
      .single();

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500, headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    // ── 5. Subir PDF a Storage y guardar URL ──────────────────────────────────
    let archivoUrl: string | null = null;
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storageKey = `recibidas/${data.id}/${safeName}`;
      const { error: storageErr } = await supabase.storage
        .from('facturas')
        .upload(storageKey, bytes, {
          contentType: file.type || 'application/pdf',
          upsert: true,
        });
      if (!storageErr) {
        const { data: urlData } = supabase.storage.from('facturas').getPublicUrl(storageKey);
        archivoUrl = urlData.publicUrl;
        await supabase.from('facturas_recibidas')
          .update({ archivo_url: archivoUrl })
          .eq('id', data.id);
      }
    } catch { /* Storage es opcional; no bloquea la respuesta */ }

    return new Response(JSON.stringify({ factura: { ...data, archivo_url: archivoUrl } }), {
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500, headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }
});
