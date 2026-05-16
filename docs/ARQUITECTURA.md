# Arquitectura — Alsari Capital OS

> Documento vivo. Estado técnico actual del sistema.
> **Claude actualiza este archivo inmediatamente cuando cambia algo relevante.**

**Última actualización:** v0.2 · Fase 1 completada (2026-05-16)
**Mantenedor técnico:** Claude (con validación de Guille)

---

## 🗺️ Visión general

Alsari Capital OS es un **monorepo** que aloja un ecosistema digital privado del
holding Alsari Capital. Está compuesto por:

- Un **Host OS** (`apps/host`, Next.js 15) que es el cascarón unificador:
  autenticación, navegación, routing entre módulos, manejo de errores transversal.
- Una colección de **módulos independientes** (`apps/modules/*`, Vite + React 19),
  cada uno una herramienta de negocio aislada que el Host carga bajo demanda.
- **Packages compartidos** (`packages/*`: ui, utils, types, supabase-client, config)
  que aportan consistencia sin acoplar los módulos entre sí.
- **Servicios** (`services/`: Supabase como BaaS, Edge Functions, integraciones MCP)
  que constituyen el backend.
- **Capa de agente Claude** (`.claude/`) con constitución, skills, hooks, subagents,
  commands y reglas operativas (ways-of-working).

---

## 🏗️ Diagrama de alto nivel

```
┌───────────────────────────────────────────────────────────────┐
│                       Navegador / Cliente                     │
└───────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌───────────────────────────────────────────────────────────────┐
│              apps/host  ·  Next.js 15 (App Router)            │
│   ┌─────────────────────────────────────────────────────────┐ │
│   │  Auth · Sidebar · Routing · Error Boundaries · Theming  │ │
│   └─────────────────────────────────────────────────────────┘ │
│            │                  │                  │            │
│   ┌────────▼──────┐   ┌───────▼───────┐  ┌──────▼────────┐   │
│   │ apps/modules/ │   │ apps/modules/ │  │ apps/modules/ │   │
│   │  financiero   │   │   facturas    │  │  proyectos    │   │
│   │  Vite+React   │   │  Vite+React   │  │  Vite+React   │   │
│   └───────────────┘   └───────────────┘  └───────────────┘   │
└───────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌───────────────────────────────────────────────────────────────┐
│              packages/  (librerías internas)                  │
│   ui · utils · types · supabase-client · config               │
└───────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌───────────────────────────────────────────────────────────────┐
│                       Supabase                                │
│   PostgreSQL · Auth · Storage · Edge Functions · RLS          │
└───────────────────────────────────────────────────────────────┘
```

---

## 🧱 Componentes principales

### Host OS (`apps/host/`)
**Stack:** Next.js 15 (App Router) · React 19 · TypeScript estricto · Tailwind CSS.
**Responsabilidades:**
- Autenticación de usuarios (Supabase Auth).
- Navegación entre módulos (sidebar persistente).
- Routing top-level (`/financiero`, `/facturas`, `/proyectos`, …).
- Carga lazy de módulos envueltos en Error Boundaries.
- Theming global (Dark Mode, tokens de Quiet Luxury).
- Boot screen unificado (logo + tagline "NEURAL FINANCE V3.0").

**No hace:** lógica interna de módulos, cálculos financieros, queries específicas
de cada dominio.

### Módulos (`apps/modules/*`)
**Stack:** Vite 5 · React 19 · TypeScript · Tailwind CSS · Zustand · Zod.
**Responsabilidades por módulo:**
- Su propio enrutado interno.
- Sus queries a Supabase (a través de `@alsari/supabase-client`).
- Su propio estado local (Zustand stores aislados).
- Sus propios tests.

**Reglas duras:**
- Un módulo NO importa código de otro módulo.
- Un módulo NO accede al `apps/host`.
- Si dos módulos necesitan compartir lógica, esa lógica va a `packages/*`.

**Módulos activos:**
- `financiero` ✅ — Dashboard financiero (migrado Fase 1). KPIs por sociedad,
  mapa corporativo SVG, vista de proyectos, contabilidad (libro mayor), workspace
  semanal. Consume CF Worker en `localhost:8787`. Exporta `FinancieroDashboard`.
- `proyectos` ✅ — Dashboard de proyectos del holding (migrado Fase 1). Vista de
  tarjetas por proyecto con KPIs (capital expuesto, valoración, margen) y detalle
  individual. Puerto 5175. Exporta `ProyectosDashboard`.
- `facturas` ✅ — Gestión de facturas (migrado Fase 1). Lista con filtros por
  estado (pending → paid_archived), búsqueda, KPIs totales y detalle por factura.
  Puerto 5176. Exporta `FacturasApp`.

**Módulos futuros (roadmap):**
- `tesoreria` — Posición de tesorería en tiempo real.
- `contratos` — Repositorio y vencimientos.
- `socios` — Reportes a socios (Reporte de Semana automatizado).
- `salud` (CENS) — Si el proyecto de salud requiere herramienta dedicada.

_Nota: los 3 módulos de Fase 1 (financiero, proyectos, facturas) consumen datos
del CF Worker en `localhost:8787` y de `@alsari/types`. La conexión a Supabase
es trabajo de Fase 2._

### Packages (`packages/*`)

| Package | Propósito |
|---------|-----------|
| `@alsari/ui` | Design system: GlassPanel, KPICard, Button, Sidebar, etc. |
| `@alsari/utils` | Utilities puras: `formatCurrency`, `cn`, cálculos financieros |
| `@alsari/types` | Tipos compartidos: entidades, schemas Zod canónicos |
| `@alsari/supabase-client` | Cliente Supabase configurado con tipos generados |
| `@alsari/config` | Configs compartidas: TS base, ESLint, Tailwind preset, env Zod |

### Services (`services/`)

| Carpeta | Propósito |
|---------|-----------|
| `supabase/migrations/` | Migraciones SQL versionadas |
| `supabase/functions/` | Edge Functions (TypeScript, Deno runtime) |
| `integrations/` | MCPs, conectores externos (Gmail, Drive, etc.) |

### Capa Claude (`.claude/`)

Esta capa hace que Claude Code opere de forma consistente:

| Subcarpeta | Función |
|------------|---------|
| `CLAUDE.md` | Constitución detallada del agente |
| `settings.json` | Config central (hooks, permisos, MCPs) |
| `skills/` | Conocimiento on-demand auto-cargado |
| `agents/` | Subagents con contexto aislado |
| `hooks/` | Scripts shell ejecutados en eventos del agente |
| `commands/` | Slash commands custom |
| `docs/ways-of-working/` | Reglas técnicas detalladas |

---

## 🔄 Flujos clave

### 1. Arranque y autenticación

```
Usuario abre la app
  → apps/host carga el boot screen (logo animado + "NEURAL FINANCE V3.0")
  → Supabase Auth comprueba sesión persistida
  → Si hay sesión → carga sidebar y módulo por defecto (financiero)
  → Si no → redirige a /login
```

### 2. Carga de un módulo

```
Usuario hace click en "Financiero" en sidebar
  → apps/host navega a /financiero
  → Lazy load del módulo (code split)
  → Suspense muestra skeleton mientras carga
  → Error Boundary envuelve el módulo
    → Si el módulo falla en render → fallback panel + el resto del OS sigue vivo
    → Si el módulo funciona → renderiza su UI
```

### 3. Query a Supabase desde un módulo

```
Componente del módulo financiero quiere "ingresos del Q4 por entidad"
  → Llama a hook `useMonthlyRevenue()` (en src/hooks/)
  → Hook llama a `getMonthlyRevenue()` (en src/api/)
  → API usa cliente compartido `@alsari/supabase-client`
  → Supabase aplica RLS (filtra por permisos del usuario)
  → Datos vuelven, se parsean con Zod, se cachean
  → Hook devuelve { data, loading, error }
```

### 4. Sesión de trabajo con Claude

```
Guille abre Antigravity en la carpeta del proyecto
  → Claude Code lee CLAUDE.md raíz → delega a .claude/CLAUDE.md
  → SessionStart.sh hook imprime estado del repo
  → Claude carga skills relevantes según el contexto
  → Guille escribe la tarea
  → Antes de cada tool call → PreToolUse.sh decide si permitir
  → Después de cada edición → PostToolUse.sh formatea
  → Si Guille corrige a Claude → entrada en lessons-learned/log.md
  → Al cerrar → Stop.sh recuerda registrar lecciones pendientes
```

---

## 🌐 Dependencias externas

| Servicio | Uso | Sensibilidad |
|----------|-----|--------------|
| **Supabase** | BD + Auth + Storage + Edge Functions | Alta (datos del holding) |
| **GitHub** | Repositorio privado, CI/CD | Alta (código propietario) |
| **Vercel** (planificado) | Hosting del Host OS | Media |
| **Anthropic API** | Claude embebido en módulos (futuro) | Media (API key) |
| **Resend** (opcional) | Emails transaccionales | Media |

---

## 📊 Estado actual de implementación

> **Esta sección es la "fotografía" del proyecto en cada momento.**

| Componente | Estado | Notas |
|------------|--------|-------|
| Estructura del monorepo | ✅ Creado | apps/ + packages/ + services/ |
| Ways of Working | ✅ Documentado | 10 archivos en `.claude/docs/ways-of-working/` |
| Claude Skills | ✅ Creado | 5 skills auto-cargadas |
| Hooks de Claude | ✅ Creado | 4 scripts shell activos |
| Subagents | ✅ Creado | 4 agents listos para invocar |
| Slash commands | ✅ Creado | 4 commands disponibles |
| `packages/utils` | ✅ Completo | `cn`, `formatCurrency`, `formatPercent`, helpers financieros |
| `packages/types` | ✅ Completo | Tipos del holding: entidades, proyectos, facturas, workspace |
| `packages/ui` | ✅ Completo | GlassPanel, KPICard, Button, Sidebar — Quiet Luxury Dark |
| `apps/host` | ✅ Completo | Shell Next.js 15: boot, sidebar, routing, Error Boundaries |
| `apps/modules/financiero` | ✅ Completo | 5 vistas migradas, modo privado, recharts, CF Worker |
| `apps/modules/proyectos` | ✅ Completo | Dashboard + detalle por proyecto, recharts |
| `apps/modules/facturas` | ✅ Completo | Lista + filtros + KPIs por estado |
| Supabase: schema inicial | 🚧 Pendiente | Fase 2 — tablas, RLS, tipos autogenerados |
| Autenticación | 🚧 Pendiente | Fase 2 — Supabase Auth en el Host |
| CI/CD | ✅ Configurado | Workflow `.github/workflows/ci.yml` listo |
| Deploy a producción | ❌ No iniciado | Vercel pendiente de configurar |

**Leyenda:** ✅ Completo · 🚧 En curso o pendiente · ❌ No iniciado.

---

## 🔐 Modelo de seguridad

Detalle en `.claude/docs/ways-of-working/05-seguridad.md`.

**Resumen:**
- RLS activado en todas las tablas de Supabase.
- Roles: `admin`, `operator`, `viewer` (en `user_metadata.role`).
- Secrets vía variables de entorno validadas con Zod al arranque.
- Headers de seguridad en el Host OS.
- MFA obligatorio para admins.
- Hooks de Claude (`PreToolUse.sh`) bloquean accesos a `.env` y comandos peligrosos.

---

## 🎯 Decisiones arquitectónicas vigentes

| ADR | Título | Estado |
|-----|--------|--------|
| 0001 | Stack tecnológico inicial | ✅ Aceptado |
| 0002 | Plan de migración Fase 1 | ✅ Completado (2026-05-16) |

---

## 🛠️ Comandos operativos

```powershell
# Desarrollo
pnpm install                                    # Instalar todo el monorepo
pnpm dev                                        # Levantar Host OS
pnpm --filter @alsari/financiero dev            # Levantar solo un módulo
pnpm build                                      # Build de todo
pnpm test                                       # Tests
pnpm lint                                       # Lint
pnpm type-check                                 # Comprobación de tipos

# Crear nuevo módulo (slash command en Claude Code)
/nuevo-modulo financiero
```

---

## 📚 Referencias

- `CLAUDE.md` (raíz) — puntero corto para Claude Code.
- `.claude/CLAUDE.md` — constitución completa del agente.
- `.claude/docs/ways-of-working/` — reglas supremas del proyecto.
- `docs/decisiones/` — ADRs.
- `docs/CHANGELOG.md` — historial de cambios.
- `docs/ROADMAP.md` — qué viene después.
