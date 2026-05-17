# Módulo `facturas` — @alsari/facturas

> Gestión y seguimiento del ciclo de vida de facturas del holding.

---

## 🎯 Responsabilidades

- Lista de todas las facturas con búsqueda por texto libre (proveedor, proyecto, ID).
- Filtro por estado: pending, en_propiedad, en_finanzas, paid, paid_archived, rejected.
- KPIs: total facturas, pendientes de revisión (con importe), pagadas, importe total.
- Panel de detalle por factura (importe, fecha, proveedor, proyecto, link a documento).
- Indicación del motivo de rechazo cuando aplica.

---

## 🛠️ Stack

- Vite 5 + React 19 + TypeScript estricto
- Tailwind CSS + `@alsari/ui`
- `@alsari/types` (`Invoice`, `InvoiceStatus`) + `@alsari/utils` (`formatCurrency`)
- CF Worker como backend de datos

---

## 🚀 Desarrollo

```bash
# Desde la raíz del monorepo
pnpm install
pnpm --filter @alsari/facturas dev      # Levanta en :5176
```

---

## 📂 Estructura

```
src/
├── App.tsx         # Todo el módulo: fetch + filtros + tabla + detalle inline
├── main.tsx
├── index.ts        # export { FacturasApp }
└── styles.css
```

---

## 📚 Documentación

- `CLAUDE.md` — Contexto para Claude Code.
- `ARQUITECTURA.md` — Decisiones técnicas de este módulo.
- `CHANGELOG.md` — Historial.
- `ways-of-working-local/` — Reglas específicas del módulo.
