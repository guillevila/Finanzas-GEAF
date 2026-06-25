-- Fix: actualizar parent_sociedad_id con IDs reales de Supabase
-- La migración anterior (20260518140000) usó IDs del SVG del organigrama que no coincidían con la BD.

-- Empresa Demo Holding (S-001) → filiales directas
UPDATE sociedades SET parent_sociedad_id = 'S-001',   pct_en_sociedad_padre = 0.50 WHERE id_ref = 'S-001-1';   -- Sociedad Demo 2
UPDATE sociedades SET parent_sociedad_id = 'S-001',   pct_en_sociedad_padre = 0.05 WHERE id_ref = 'S-001-2';   -- Sociedad Demo 6

-- Sociedad Demo 2 (S-001-1) → sub-filiales (UTEs)
UPDATE sociedades SET parent_sociedad_id = 'S-001-1', pct_en_sociedad_padre = 0.50 WHERE id_ref = 'S-001-1-1'; -- Sociedad Demo 3
UPDATE sociedades SET parent_sociedad_id = 'S-001-1', pct_en_sociedad_padre = 0.50 WHERE id_ref = 'S-001-1-2'; -- UTE Proyecto Demo 3

-- Sociedad Demo 1 (S-002) → filiales directas
UPDATE sociedades SET parent_sociedad_id = 'S-002',   pct_en_sociedad_padre = 1.00 WHERE id_ref = 'S-002-1';   -- Sociedad Demo 4
UPDATE sociedades SET parent_sociedad_id = 'S-002',   pct_en_sociedad_padre = 1.00 WHERE id_ref = 'S-002-2';   -- Sociedad Demo 5
