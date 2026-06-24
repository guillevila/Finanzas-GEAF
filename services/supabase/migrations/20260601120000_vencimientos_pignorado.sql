-- Ampliar tipo CHECK para incluir fondos pignorados como tipo propio
ALTER TABLE vencimientos DROP CONSTRAINT IF EXISTS vencimientos_tipo_check;
ALTER TABLE vencimientos ADD CONSTRAINT vencimientos_tipo_check
  CHECK (tipo IN ('seguro', 'deuda', 'contrato', 'impuesto', 'compromiso', 'otro', 'pignorado'));

-- (Plantilla) Esta migración solo amplía el CHECK de `tipo` para admitir
-- 'pignorado'. No incluye datos de ejemplo: el sistema arranca sin vencimientos.
-- El usuario crea sus propios vencimientos desde la app.
