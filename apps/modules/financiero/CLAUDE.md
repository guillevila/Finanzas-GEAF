# CLAUDE.md — Módulo `financiero`

> Punto de entrada para Claude Code cuando trabaja **dentro de este módulo**.
> Las reglas globales de `../../../CLAUDE.md` y `../../../.claude/docs/ways-of-working/`
> aplican siempre y prevalecen. Aquí van solo las especificidades locales.

---

## 🎯 Qué hace este módulo

Dashboard financiero central de la plantilla. Consolida KPIs de todas las sociedades,
muestra el mapa corporativo interactivo, permite navegar por proyectos con gráficos
de inversión/valoración y consultar el balance contable (PGC).

Es el módulo de cabecera del OS: lo primero que ve el usuario al autenticarse.

---

## 📚 Orden de lectura al trabajar en este módulo

1. `CLAUDE.md` raíz del proyecto.
2. `.claude/docs/ways-of-working/00-rol-y-autoridad.md`.
3. **Este archivo.**
4. `ARQUITECTURA.md` (de este módulo).
5. `../../.claude/skills/lessons-learned/log.md` (lecciones globales).

---

## 🏗️ Arquitectura local

```
src/
├── components/
│   ├── DashboardLayout.tsx    # Shell: sidebar + main content
│   ├── FinancialSidebar.tsx   # Navegación lateral (fixed left-16 top-0)
│   ├── CorporateMap.tsx       # Mapa corporativo SVG interactivo
│   └── views/                 # Vistas (Overview, Entidades, Balance, NAV, ...)
├── lib/
│   ├── demoData.ts            # Dataset DEMO ficticio (fallback sin Supabase)
│   └── ...Import.ts           # Importadores (balances, vencimientos, patrimonio)
├── App.tsx                    # Entry point: fetch de datos + router de vistas
├── main.tsx
└── index.ts                   # export { FinancieroDashboard }
```

### Origen de datos

```
App.tsx → fetchFromSupabase()  (tablas: sociedades, proyectos, kpis_sociedades, kpis_proyectos)
  → si Supabase no está configurado o vacío → DEMO_DASHBOARD_DATA (lib/demoData.ts)
  → DashboardLayout con estado en App.tsx → vista activa recibe props
```

La resolución del token, la URL y los headers de Supabase viven centralizados en
`@finanzas-geaf/supabase-client` (`getJwt`, `sbUrl`, `sbHeaders`). Los módulos NO
deben declarar estas constantes en local. El auth bridge inyecta `window.appToken`
desde el host; si no existe, se usa la `anon key`.

> Nota de plantilla: una versión anterior leía los datos de un CF Worker + Google
> Sheets (ya eliminado). Ahora la fuente es Supabase, con un dataset demo de fallback.

---

## 🧱 Estructura de ejemplo (DEMO)

El dataset demo modela 2 socios (Socio 1 / Socio 2) que participan en 2 holdings
(Matriz A / Matriz B), y estos en varias sociedades (Empresa Demo Holding, Sociedad
Demo 1/2). Las columnas `% Matriz A` / `% Matriz B` (BD: `pct_matriz_a` / `pct_matriz_b`)
expresan la participación *look-through* de cada matriz en cada sociedad.

> ⚠️ Acoplamiento conocido (deuda técnica): la lógica de consolidación asume **2
> matrices**. Generalizarla a N socios/matrices es una mejora futura; de momento la
> estructura de 2 matrices es el ejemplo que el usuario adapta.

---

## 🚀 Comandos del módulo

```bash
# Desde la raíz del monorepo
pnpm --filter @finanzas-geaf/financiero dev          # Puerto 5174 (Vite default)
pnpm --filter @finanzas-geaf/financiero build
pnpm --filter @finanzas-geaf/financiero type-check
```

---

## ⚠️ Particularidades técnicas

- `import.meta.env?.['VITE_...']` — usar siempre optional chaining. Next.js no inyecta
  `import.meta.env` al transpilar módulos Vite.
- `FinancialSidebar` usa `fixed left-16 top-0 z-50` para posicionarse después del rail
  del OSSidebar (64px). Si cambia el ancho del OSSidebar, actualizar aquí.
- Modo privado (`isPrivateMode`): oculta importes con `****`. Toggle en el header.
