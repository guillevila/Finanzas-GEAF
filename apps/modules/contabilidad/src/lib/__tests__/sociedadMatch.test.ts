import { describe, it, expect } from 'vitest';
import { normalizeNif, matchSociedadPorNif, type SociedadLite } from '../sociedadMatch';

const SOCIEDADES: SociedadLite[] = [
  { id_ref: 'S-002-1', cif: null },              // Sociedad Demo 4 (sin cif)
  { id_ref: 'S-001', cif: 'B-00000001' },        // Empresa Demo Holding (con guion)
  { id_ref: 'S-002', cif: 'B-00000002.' },       // Sociedad Demo 1 (con punto)
  { id_ref: 'H-002', cif: 'B-00000003' },        // Matriz B
];

describe('normalizeNif', () => {
  it('quita guiones, puntos, espacios y pasa a mayúsculas', () => {
    expect(normalizeNif('B-00000001')).toBe('B00000001');
    expect(normalizeNif('b 93626158')).toBe('B00000001');
    expect(normalizeNif('B-00000002.')).toBe('B00000002');
    expect(normalizeNif('25727984t')).toBe('25727984T');
  });
  it('null/undefined → cadena vacía', () => {
    expect(normalizeNif(null)).toBe('');
    expect(normalizeNif(undefined)).toBe('');
  });
});

describe('matchSociedadPorNif', () => {
  it('B00000001 (OCR sin guion) casa con B-00000001 (almacenado con guion)', () => {
    expect(matchSociedadPorNif('B00000001', SOCIEDADES)?.id_ref).toBe('S-001');
  });
  it('tolera punto en el cif almacenado (Sociedad Demo 1)', () => {
    expect(matchSociedadPorNif('B00000002', SOCIEDADES)?.id_ref).toBe('S-002');
  });
  it('sin match → null', () => {
    expect(matchSociedadPorNif('X00000000', SOCIEDADES)).toBeNull();
  });
  it('nif vacío/null → null (no asigna nada)', () => {
    expect(matchSociedadPorNif('', SOCIEDADES)).toBeNull();
    expect(matchSociedadPorNif(null, SOCIEDADES)).toBeNull();
  });
  it('ignora sociedades con cif null', () => {
    expect(matchSociedadPorNif('', [{ id_ref: 'S-002-1', cif: null }])).toBeNull();
  });
  it('match múltiple (dos sociedades con mismo NIF) → null (no asigna)', () => {
    const dup: SociedadLite[] = [
      { id_ref: 'A', cif: 'B-00000001' },
      { id_ref: 'B', cif: 'B00000001' },
    ];
    expect(matchSociedadPorNif('B00000001', dup)).toBeNull();
  });
});
