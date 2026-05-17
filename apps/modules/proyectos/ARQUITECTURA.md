# Arquitectura — Módulo `proyectos`

> Documento vivo. Estado técnico actual del módulo.

**Última actualización:** 2026-05-17
**Versión del módulo:** 0.1.0

---

## 🗺️ Visión general

Módulo de dos vistas (grid + detalle). Consume el mismo endpoint `/api/data` que el
módulo financiero pero solo usa los arrays `projects` y `financialProjects`. Une ambos
arrays por ID en la función `cleanProjects` para tener un objeto enriquecido por
proyecto con datos operativos y financieros combinados.

---

## 🧱 Estructura interna

```
src/
├── App.tsx    # ProyectosDashboard + cleanProjects + renderizado
├── index.ts
├── main.tsx
└── styles.css
```

---

## 🔄 Flujos clave

### Carga inicial
```
ProyectosDashboard monta
  → fetch /api/data
  → { projects: Project[], financialProjects: FinancialProject[], ... }
  → cleanProjects(projects, financialProjects) → EnrichedProject[]
  → Grid de tarjetas
```

### Vista de detalle
```
Click en tarjeta de proyecto
  → setSelected(project)
  → Panel de detalle con Recharts BarChart
    → Dos barras: capitalExpuesto (azul) vs valoracionActual (verde/rojo)
  → Click en "Volver" → setSelected(null)
```

---

## 📊 Fuente de datos

| Endpoint | Propósito |
|----------|-----------|
| `GET /api/data` | Estado completo del holding (se usan projects + financialProjects) |

Mismo endpoint que el módulo financiero. No usa Supabase para datos.

---

## 🔐 Permisos

Solo accesible tras autenticación en el Host OS.

---

## 🎯 Decisiones técnicas locales

- **`cleanProjects`:** join en cliente entre `Project` y `FinancialProject` por ID.
  Si los IDs no coinciden, el proyecto queda sin datos financieros (no crashea).
- **Recharts color dinámico:** la barra de valoración es verde si `valoracion > capital`
  y roja en caso contrario — feedback visual inmediato de plusvalía/minusvalía.

---

## 🚧 Deuda técnica

- `cleanProjects` vive inline en App.tsx. Candidato a mover a `@alsari/utils`
  cuando otro módulo necesite la misma lógica.
