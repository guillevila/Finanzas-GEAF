# Changelog — Módulo `proyectos`

Cambios relevantes del módulo. Formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

---

## [Unreleased]

### Added
- (Vacío)

---

## [0.1.0] — 2026-05-16

### Added
- Módulo inicial de dashboard de proyectos (Fase 1).
- Grid de tarjetas con capital expuesto, valoración y margen por proyecto.
- Vista de detalle con Recharts BarChart (inversión vs valoración).
- Función `cleanProjects`: join entre `Project` y `FinancialProject` por ID.
- Integración con `@alsari/types` (Project, FinancialProject) y `@alsari/utils`.
- `import.meta.env?.['VITE_API_URL']` con optional chaining (fix runtime en host).
