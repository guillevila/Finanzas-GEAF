# Arquitectura — Finanzas GEAF

> Estado técnico de la plantilla. Mantén este documento alineado con el código.

## Visión general

Monorepo **pnpm + Turborepo**. Un **Host OS** en Next.js (`apps/host`) carga
**módulos** independientes (Vite + React) desde `apps/modules/*` como dependencias
de workspace (`transpilePackages` en `next.config.ts`). Cada módulo se aísla con un
**Error Boundary**: si uno falla, el resto del OS sigue funcionando.

```
apps/host (Next.js)
 ├─ /financiero    → @finanzas-geaf/financiero
 ├─ /contabilidad  → @finanzas-geaf/contabilidad
 └─ /presupuestos  → @finanzas-geaf/presupuestos   (etiqueta "Proyectos" en el menú)
```

## Datos

- Backend: **Supabase** (Postgres + RLS), acceso vía PostgREST.
- El token, la URL y los headers se centralizan en `@finanzas-geaf/supabase-client`
  (`getJwt`, `sbUrl`, `sbHeaders`). El host inyecta `window.appToken` tras el login;
  si no existe, se usa la `anon key`.
- El módulo `financiero` incluye un **dataset demo** (`src/lib/demoData.ts`) que se
  usa cuando Supabase no está configurado, para que el dashboard arranque poblado.

## Paquetes compartidos

`@finanzas-geaf/ui` (design system), `/utils` (utilidades puras: formato, finanzas),
`/types` (tipos y schemas canónicos), `/config` (TS/ESLint/Tailwind base),
`/supabase-client` (cliente tipado + auth bridge).

## Backend

- `services/supabase/migrations/` — SQL versionado (`YYYYMMDDHHmm_descripcion.sql`),
  idempotente cuando es posible, **RLS obligatorio** por tabla.
- `services/supabase/functions/` — Edge Functions (Deno).

## Notas / deuda técnica

- La consolidación del módulo `financiero` asume una estructura de **2 matrices**
  (Matriz A / Matriz B). Generalizarla a N socios es una mejora futura.
- Una versión anterior leía datos de un CF Worker + Google Sheets; **eliminado**.
  La fuente actual es Supabase (con fallback a datos demo).
