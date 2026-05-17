# CLAUDE.md — Módulo `proyectos`

> Punto de entrada para Claude Code cuando trabaja **dentro de este módulo**.
> Las reglas globales de `../../../CLAUDE.md` y `../../../.claude/docs/ways-of-working/`
> aplican siempre y prevalecen. Aquí van solo las especificidades locales.

---

## 🎯 Qué hace este módulo

Dashboard de proyectos inmobiliarios y de negocio del holding Alsari Capital.
Muestra todos los proyectos activos en un grid de tarjetas con sus KPIs financieros
clave (capital expuesto, valoración actual, margen) y permite entrar al detalle de
cada proyecto con un gráfico comparativo de inversión vs valoración.

---

## 📚 Orden de lectura al trabajar en este módulo

1. `CLAUDE.md` raíz del proyecto.
2. `.claude/docs/ways-of-working/00-rol-y-autoridad.md`.
3. **Este archivo.**
4. `ARQUITECTURA.md` (de este módulo).
5. `../../.claude/skills/lessons-learned/log.md` (lecciones globales — CRÍTICO).

---

## 🏗️ Arquitectura local

```
src/
├── App.tsx    # Fetch + grid de tarjetas + detalle por proyecto
├── main.tsx
├── index.ts   # export { ProyectosDashboard }
└── styles.css
```

Módulo de una o dos vistas (grid + detalle). Si crece, extraer `ProjectCard`
y `ProjectDetail` a `components/`.

---

## 🔐 Datos y permisos

Datos: CF Worker en `localhost:8787` (dev) / Cloudflare Workers (prod).
Endpoint: `GET /api/data` — el mismo que usa el módulo financiero.
Se usan los arrays `projects` y `financialProjects` de la respuesta.
No usa Supabase para datos (Fase 2+).

---

## 🚀 Comandos del módulo

```bash
# Desde la raíz del monorepo
pnpm --filter @alsari/proyectos dev     # Puerto 5175
pnpm --filter @alsari/proyectos build
pnpm --filter @alsari/proyectos type-check
```

---

## ⚠️ Particularidades técnicas

- `import.meta.env?.['VITE_API_URL']` — usar siempre optional chaining.
- Los datos de proyectos requieren un join entre `Project` y `FinancialProject`
  (función `cleanProjects` local en App.tsx). Los IDs deben coincidir.
- Recharts: `BarChart` con dos barras (inversión vs valoración). El color de la
  segunda barra indica si hay plusvalía (verde) o minusvalía (rojo).
