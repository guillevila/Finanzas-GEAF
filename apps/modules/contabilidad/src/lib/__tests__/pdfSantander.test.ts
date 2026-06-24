import { describe, it, expect } from 'vitest';
import {
  parseSantanderDoc, detectarSantander, validarSaldoEncadenado,
  importeEurANumero, fechaEsAIso, PdfSantanderError,
} from '../pdfSantander';
import { prepararMovimientos } from '../extractoImport';
import {
  docSantanderValido, docSantanderDescuadrado, docNoSantander,
  IBAN_FIXTURE, TITULAR_FIXTURE, PERIODO_DESDE_FIXTURE, PERIODO_HASTA_FIXTURE,
  GENERACION_FIXTURE, EXPECTED_IMPORTES, EXPECTED_SALDOS, EXPECTED_CONCEPTO_0,
} from './fixtures/santanderFixture';

// ── Helpers puros ─────────────────────────────────────────────────────────────
describe('helpers de parseo', () => {
  it('importeEurANumero: formato español con signo y miles', () => {
    expect(importeEurANumero('-250.000,00 EUR')).toBe(-250000);
    expect(importeEurANumero('1.530,00 EUR')).toBe(1530);
    expect(importeEurANumero('87,73')).toBe(87.73);
    expect(importeEurANumero('basura')).toBeNaN();
  });
  it('fechaEsAIso: DD/MM/YYYY → YYYY-MM-DD', () => {
    expect(fechaEsAIso('05/06/2026')).toBe('2026-06-05');
    expect(fechaEsAIso('no')).toBe('');
  });
});

// ── Los 10 tests del spec ─────────────────────────────────────────────────────
describe('PR F.1 — parser PDF Santander', () => {
  // 1
  it('fixture del PDF (estructura real) → 31 movimientos', () => {
    const { movimientos } = parseSantanderDoc(docSantanderValido);
    expect(movimientos).toHaveLength(31);
  });

  // 2
  it('titular correcto', () => {
    const { meta } = parseSantanderDoc(docSantanderValido);
    expect(meta.titular).toBe(TITULAR_FIXTURE);
  });

  // 3
  it('IBAN correcto (normalizado, entidad 0049)', () => {
    const { meta } = parseSantanderDoc(docSantanderValido);
    expect(meta.iban).toBe(IBAN_FIXTURE);
    expect(meta.iban?.slice(4, 8)).toBe('0049');
  });

  // 4
  it('periodo y fecha de generación correctos', () => {
    const { meta } = parseSantanderDoc(docSantanderValido);
    expect(meta.periodoDesde).toBe(PERIODO_DESDE_FIXTURE);
    expect(meta.periodoHasta).toBe(PERIODO_HASTA_FIXTURE);
    expect(meta.fechaGeneracion).toBe(GENERACION_FIXTURE);
  });

  // 5
  it('importes positivos y negativos correctos (incluye movimientos grandes)', () => {
    const { movimientos } = parseSantanderDoc(docSantanderValido);
    expect(movimientos.map(m => m.importe)).toEqual(EXPECTED_IMPORTES);
    expect(movimientos.some(m => m.importe < 0)).toBe(true);
    expect(movimientos.some(m => m.importe > 0)).toBe(true);
    expect(movimientos.some(m => Math.abs(m.importe) >= 100000)).toBe(true);
  });

  // 6
  it('saldos correctos', () => {
    const { movimientos } = parseSantanderDoc(docSantanderValido);
    expect(movimientos.map(m => m.saldo)).toEqual(EXPECTED_SALDOS);
  });

  // concepto multilínea unido correctamente
  it('une el concepto partido en dos líneas', () => {
    const { movimientos } = parseSantanderDoc(docSantanderValido);
    expect(movimientos[0]?.concepto).toBe(EXPECTED_CONCEPTO_0);
  });

  // 7
  it('validación de saldo encadenado OK en el extracto válido', () => {
    const { movimientos } = parseSantanderDoc(docSantanderValido);
    expect(validarSaldoEncadenado(movimientos).ok).toBe(true);
  });

  // 8
  it('fixture manipulado con saldo descuadrado → aborta la importación', () => {
    expect(() => parseSantanderDoc(docSantanderDescuadrado)).toThrowError(PdfSantanderError);
    try {
      parseSantanderDoc(docSantanderDescuadrado);
    } catch (e) {
      expect(e).toBeInstanceOf(PdfSantanderError);
      expect((e as PdfSantanderError).code).toBe('validacion_saldo');
    }
  });

  // 9
  it('PDF que no es Santander → bloquea con código no_santander', () => {
    expect(detectarSantander(docNoSantander)).toBe(false);
    try {
      parseSantanderDoc(docNoSantander);
      throw new Error('no debería llegar aquí');
    } catch (e) {
      expect(e).toBeInstanceOf(PdfSantanderError);
      expect((e as PdfSantanderError).code).toBe('no_santander');
    }
  });

  // 10
  it('integra con el hashing/dedup de PR F (mismo movimiento → mismo hash)', async () => {
    const { movimientos } = parseSantanderDoc(docSantanderValido);
    const ctx = {
      sociedad_id_ref: 'S-001', iban: IBAN_FIXTURE, banco: 'santander',
      fuente: 'pdf_santander', cuenta_bancaria_id: null, reglas: [],
    } as const;
    const a = await prepararMovimientos(movimientos, { ...ctx, reglas: [] });
    const b = await prepararMovimientos(movimientos, { ...ctx, reglas: [] });
    expect(a).toHaveLength(31);
    expect(a.every(m => /^[0-9a-f]{64}$/.test(m.hash))).toBe(true);
    // determinista: reimportar el mismo PDF produce los mismos hashes → se deduplica
    expect(a.map(m => m.hash)).toEqual(b.map(m => m.hash));
  });
});
