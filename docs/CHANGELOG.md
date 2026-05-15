# Changelog — Alsari Capital OS

Todos los cambios relevantes del proyecto se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y este proyecto se adhiere a [Semantic Versioning](https://semver.org/lang/es/).

---

## [Unreleased]

### Added
- (Vacío — añadir aquí los cambios que se mergeen antes de la próxima release)

---

## [0.2.0] — 2026-05-15

### Added
- **Constitución completa del agente** movida a `.claude/CLAUDE.md`; el archivo
  raíz `CLAUDE.md` queda como puntero corto.
- **`.claude/settings.json`** — configuración central de Claude Code (hooks,
  permisos de tools, MCPs).
- **`.claude/hooks/`** — guardrails deterministas (shell scripts):
  - `PreToolUse.sh` bloquea comandos peligrosos (`rm -rf`, `git push --force`,
    acceso a `.env`).
  - `PostToolUse.sh` auto-formatea código tras edición y audita cambios críticos.
  - `SessionStart.sh` imprime estado del repo al arrancar.
  - `Stop.sh` recuerda registrar lecciones aprendidas.
- **`.claude/agents/`** — subagents especializados con contexto aislado:
  - `code-reviewer` (revisión contra ways-of-working).
  - `test-runner` (ejecuta tests y consolida resultados).
  - `migration-checker` (valida migraciones SQL).
  - `architecture-explorer` (mapea zonas del monorepo).
- **`.claude/commands/`** — slash commands custom:
  - `/nueva-leccion` (registrar lección en lessons-learned).
  - `/nuevo-modulo <nombre>` (crear módulo desde plantilla).
  - `/reporte-semana` (generar Reporte de Semana ejecutivo).
  - `/revisar-cambios` (invocar code-reviewer sobre diff).

### Changed
- **Refactor estructural completo:**
  - `core-host/` → `apps/host/`.
  - `modulos/_template-modulo/` → `apps/modules/_template/`.
  - `modulos/*` → `apps/modules/*`.
  - `ways-of-working-global/` → `.claude/docs/ways-of-working/`.
- **Distinción `.claude/docs/` (para Claude) vs `docs/` (para humanos).**
- `package.json` y `pnpm-workspace.yaml` actualizados con nuevas rutas.
- Todos los archivos referencian las nuevas rutas (CLAUDE.md, ways-of-working,
  README, scripts).
- VSCode `settings.json` actualizado con nuevas rutas de ESLint.
- Script PowerShell `setup-alsari-os.ps1` regenerado para validar v0.2.

### Rationale
- La estructura `apps/` + `packages/` es el estándar de la industria (Turborepo,
  Vercel) y mejora el reconocimiento universal frente a `core-host` + `modulos`.
- Mantener `apps/host/` separado de `apps/modules/` preserva la metáfora visual
  "tronco + ramas" que pidió Guille, sin sacrificar el patrón estándar.
- Mover todo lo del agente a `.claude/` aprovecha la convención oficial de
  Anthropic y permite auto-carga sin configuración manual.
- Los hooks añaden una capa de seguridad imposible de saltarse (las reglas de
  `ways-of-working` ya no dependen solo de la buena voluntad de Claude).
- Los subagents permiten delegar tareas pesadas sin contaminar el contexto
  principal.

---

## [0.1.0] — 2026-05-14

### Added
- **Estructura inicial del monorepo** con pnpm workspaces + Turborepo.
- **Ways of Working globales** (10 archivos): rol y autoridad, arquitectura, código,
  git workflow, UI/UX, seguridad, testing, documentación, glosario, protocolo de
  aprendizaje.
- **Claude Skills globales** (5 skills): `corporate-context`, `financial-formulas`,
  `git-protocol`, `ui-quiet-luxury`, `lessons-learned`.
- **Sistema de aprendizaje vivo** con `lessons-learned/log.md` y protocolo de captura.
- **Documentación maestra inicial:** `CLAUDE.md`, `README.md`, `ARQUITECTURA.md`,
  `ROADMAP.md`, primer ADR (`0001-stack-tecnico.md`).
- **Configuración base:** `tsconfig.json`, `.prettierrc`, `.editorconfig`,
  `.gitignore`, `.env.example`, `.nvmrc`.
- **CI/CD:** workflow de GitHub Actions con type-check, lint, format, test, build.
- **Plantillas:** `PULL_REQUEST_TEMPLATE.md`, issue templates para bug y feature.
- **VSCode/Antigravity:** `settings.json` y `extensions.json` recomendados.
- **Plantilla de módulo** para crear nuevos módulos rápidamente.
- **Script PowerShell** para validar la estructura en Windows.

### Notas
- Esta es la **versión 0 conceptual**: la infraestructura está montada pero el
  código de aplicación (Host OS y módulos) aún se va a generar/migrar en sesiones
  posteriores.
- El branding "Quiet Luxury" (zinc-950 + crema `#F5F0E1` + glassmorphism) se ha
  codificado a partir de la app actual de Guille (Neural Finance V3.0).
