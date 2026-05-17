# Módulo `proyectos` — @alsari/proyectos

> Dashboard de proyectos inmobiliarios y de negocio del holding Alsari Capital.

---

## 🎯 Responsabilidades

- Grid de tarjetas por proyecto con KPIs financieros clave.
- Capital expuesto, valoración actual, margen y estado por proyecto.
- Vista de detalle con gráfico Recharts (inversión vs valoración).
- Enriquecimiento de datos: une `Project` con `FinancialProject` por ID.

---

## 🛠️ Stack

- Vite 5 + React 19 + TypeScript estricto
- Tailwind CSS + `@alsari/ui`
- `@alsari/types` (`Project`, `FinancialProject`) + `@alsari/utils`
- Recharts (gráfico de barras en vista de detalle)
- CF Worker como backend de datos

---

## 🚀 Desarrollo

```bash
# Desde la raíz del monorepo
pnpm install
pnpm --filter @alsari/proyectos dev      # Levanta en :5175
```

---

## 📂 Estructura

```
src/
├── App.tsx         # Fetch + grid de tarjetas + detalle por proyecto
├── main.tsx
├── index.ts        # export { ProyectosDashboard }
└── styles.css
```

---

## 📚 Documentación

- `CLAUDE.md` — Contexto para Claude Code.
- `ARQUITECTURA.md` — Decisiones técnicas de este módulo.
- `CHANGELOG.md` — Historial.
- `ways-of-working-local/` — Reglas específicas del módulo.
