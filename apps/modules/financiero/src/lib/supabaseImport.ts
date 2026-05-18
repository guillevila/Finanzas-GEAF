import { createClient } from '@supabase/supabase-js'
import type { ParsedMayor, ParsedEntry } from './mayorParser'
import type { BalanceKPIs } from './pgcEngine'

const SB_URL = 'https://swtyxysvnfcfxziclteq.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3dHl4eXN2bmZjZnh6aWNsdGVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0MzA4NzMsImV4cCI6MjA5MjAwNjg3M30.aSHBdsXyT-TAdA7rv79qZFbLyMjVd25kX1E0GwBZTQ8';

function getClient() {
  const url = (import.meta.env?.['VITE_SUPABASE_URL'] as string | undefined)
    ?? (typeof process !== 'undefined' ? (process.env['NEXT_PUBLIC_SUPABASE_URL'] ?? '') : '')
    ?? SB_URL;
  const key = (import.meta.env?.['VITE_SUPABASE_ANON_KEY'] as string | undefined)
    ?? (typeof process !== 'undefined' ? (process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY'] ?? '') : '')
    ?? SB_KEY;
  return createClient(url || SB_URL, key || SB_KEY);
}

export interface SaveResult {
  batchId: string
  rowCount: number
  batchAlreadyExisted: boolean
}

export async function saveImport(
  parsed: ParsedMayor,
  entityId: string,
  kpis?: BalanceKPIs
): Promise<SaveResult> {
  const supabase = getClient()
  let batchId = ''
  let batchAlreadyExisted = false

  // 1. Intentar crear batch — si ya existe para este periodo, lo ignoramos y seguimos
  const { data: batch, error: batchError } = await supabase
    .from('import_batches')
    .insert({
      entity_id: entityId,
      entity_name: parsed.entityName,
      period_start: ddmmyyyyToISO(parsed.periodStart),
      period_end: ddmmyyyyToISO(parsed.periodEnd),
      row_count: parsed.entries.length,
    })
    .select('id')
    .single()

  if (batchError) {
    if (batchError.code === '23505') {
      // Batch duplicado: los asientos ya están guardados, pero los KPIs hay que actualizarlos igualmente
      batchAlreadyExisted = true
    } else {
      throw new Error(`Error al crear batch: ${batchError.message}`)
    }
  } else {
    batchId = batch.id as string

    // 2. Insertar asientos en chunks de 500 (solo cuando el batch es nuevo)
    const CHUNK = 500
    for (let i = 0; i < parsed.entries.length; i += CHUNK) {
      const rows = parsed.entries.slice(i, i + CHUNK).map((e: ParsedEntry) => ({
        batch_id: batchId,
        entity_id: entityId,
        subcuenta: e.subcuenta,
        subcuenta_nombre: e.subcuentaNombre,
        asiento: e.asiento || null,
        fecha: e.fecha,
        concepto: e.concepto || null,
        debe: e.debe,
        haber: e.haber,
      }))

      const { error } = await supabase.from('journal_entries').insert(rows)
      if (error) {
        await supabase.from('import_batches').delete().eq('id', batchId)
        throw new Error(`Error insertando asientos (chunk ${i}–${i + CHUNK}): ${error.message}`)
      }
    }
  }

  // 3. Siempre actualizar kpis_sociedades (independientemente de si el batch era nuevo)
  if (kpis) {
    const today = new Date().toISOString().split('T')[0] ?? '';
    const { error: kpisError } = await supabase
      .from('kpis_sociedades')
      .upsert({
        id_ref: entityId,
        nombre: parsed.entityName,
        tipo: 'Sociedad',
        caja_disponible:       kpis.caja,
        deuda_bancaria_cp:     kpis.deudaBancariaCp,
        deuda_bancaria_lp:     kpis.deudaBancariaLp,
        deuda_bancaria:        kpis.deudaBancaria,
        deuda_socios:          kpis.deudaPartesVinculadas,
        deuda_financiera_neta: kpis.deudaFinancieraNeta,
        activo_corriente:      kpis.activoCorriente,
        activo_no_corriente:   kpis.activoNoCorriente,
        activo_total:          kpis.activoTotal,
        pasivo_corriente:      kpis.pasivoCorriente,
        pasivo_no_corriente:   kpis.pasivoNoCorriente,
        pasivo_total:          kpis.pasivoTotal,
        fondo_maniobra:        kpis.fondoManiobra,
        patrimonio_neto:       kpis.patrimonioNeto,
        fecha_actualizacion:   today,
      }, { onConflict: 'id_ref' });
    if (kpisError) throw new Error(`Error actualizando KPIs de sociedad: ${kpisError.message}`);
  }

  return { batchId, rowCount: parsed.entries.length, batchAlreadyExisted }
}

export async function listImports(entityId?: string) {
  const supabase = getClient()
  let query = supabase
    .from('import_batches')
    .select('id, entity_id, entity_name, period_start, period_end, row_count, imported_at')
    .order('imported_at', { ascending: false })

  if (entityId) query = query.eq('entity_id', entityId)

  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data ?? []
}

function ddmmyyyyToISO(ddmmyyyy: string): string {
  const parts = ddmmyyyy.split('/')
  if (parts.length === 3 && parts[2] && parts[1] && parts[0]) {
    return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`
  }
  return ddmmyyyy
}
