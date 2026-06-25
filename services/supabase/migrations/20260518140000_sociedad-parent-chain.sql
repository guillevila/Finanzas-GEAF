-- Migration: sociedad-parent-chain
-- Añade relación padre-hijo entre sociedades intermedias para consolidación recursiva.
-- Las sociedades directamente participadas por S-001/S-002 usan pct_matriz_a/pct_matriz_b.
-- Las sub-participaciones (EMPRESA DEMO → SOCIEDAD DEMO 2, SOCIEDAD DEMO 2 → UTEs) usan estas columnas.
-- Seguro ejecutar múltiples veces (IF NOT EXISTS / DO UPDATE).

-- ─────────────────────────────────────────────
-- 1. Añadir columnas
-- ─────────────────────────────────────────────
ALTER TABLE sociedades
  ADD COLUMN IF NOT EXISTS parent_sociedad_id      TEXT REFERENCES sociedades(id_ref) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS pct_en_sociedad_padre   NUMERIC(7,4);

-- ─────────────────────────────────────────────
-- 2. Seed: relaciones extraídas del mapa corporativo
--    Ajustar si los id_ref en producción difieren.
-- ─────────────────────────────────────────────

-- SOCIEDAD DEMO 1 → filiales operativas (100%)
UPDATE sociedades SET parent_sociedad_id = 'S-DEMO-1',          pct_en_sociedad_padre = 1.0000 WHERE id_ref = 'S-DEMO-4';
UPDATE sociedades SET parent_sociedad_id = 'S-DEMO-1',          pct_en_sociedad_padre = 1.0000 WHERE id_ref = 'S-DEMO-5';

-- EMPRESA DEMO HOLDING → participadas (50% Sociedad Demo 2, 5% Sociedad Demo 6)
UPDATE sociedades SET parent_sociedad_id = 'empresa_demo_holding', pct_en_sociedad_padre = 0.5000 WHERE id_ref = 'S-DEMO-2';
UPDATE sociedades SET parent_sociedad_id = 'empresa_demo_holding', pct_en_sociedad_padre = 0.0500 WHERE id_ref = 'S-DEMO-6';

-- SOCIEDAD DEMO 2 → UTEs (50% cada una)
UPDATE sociedades SET parent_sociedad_id = 'S-DEMO-2',         pct_en_sociedad_padre = 0.5000 WHERE id_ref = 'S-003-1-2';
UPDATE sociedades SET parent_sociedad_id = 'S-DEMO-2',         pct_en_sociedad_padre = 0.5000 WHERE id_ref = 'S-003-1-1';
