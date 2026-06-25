# Finanzas GEAF

> **Plantilla de sistema financiero interno modular para empresas.**
> Clónala, configúrala con tu empresa y úsala como base de tu propio "sistema
> operativo" financiero. Pensada para evolucionar con la ayuda de **Claude Code**.

⚠️ **Todos los datos de ejemplo son ficticios** (sociedades, proyectos, personas y
bancos: todo "Demo"). Sustitúyelos por los de tu empresa antes de usarla en serio.

---

## ✨ Qué incluye

- **Dashboard financiero** (`financiero`): KPIs consolidados, mapa corporativo,
  balance PGC, vencimientos y patrimonio. Arranca con datos demo si no hay backend.
- **Contabilidad** (`contabilidad`): facturas (recibidas/emitidas), movimientos
  bancarios (importación CSV de varios bancos), conciliación y plan de cuentas.
- **Proyectos y presupuestos** (`presupuestos`): proyectos/inversiones, presupuestos
  de gasto e ingreso, escenarios, calendario de pagos e informes en PDF.
- **Plantilla de módulo** (`_template`): para crear módulos nuevos en minutos.
- **Configuración de Claude Code** (`.claude/`): skills, subagents, comandos, hooks
  y "ways of working" para que un asistente trabaje el repo con criterio.

## 🧱 Stack

- **Monorepo:** pnpm workspaces + Turborepo.
- **Host:** Next.js 15 (`apps/host`) — auth, navegación y carga de módulos.
- **Módulos:** Vite + React 19 (`apps/modules/*`), aislados por Error Boundaries.
- **Paquetes compartidos:** `@finanzas-geaf/{ui,utils,types,config,supabase-client}`.
- **Backend:** Supabase (Postgres + RLS) — migraciones en `services/supabase/migrations`.
- **Estilo:** Tailwind, tema "Quiet Luxury" (dark mode ejecutivo).

## 🗺️ Estructura

```
apps/host/            Host OS (Next.js)
apps/modules/         Módulos (financiero, contabilidad, presupuestos, _template)
packages/             Librerías internas (@finanzas-geaf/*)
services/supabase/    Migraciones SQL + Edge Functions
.claude/              Configuración del agente Claude Code
docs/                 Documentación para personas (esta carpeta)
```

## 🚀 Instalación rápida

```bash
pnpm install          # instala todo el monorepo
cp .env.example .env  # rellena tus claves de Supabase (o déjalo: arranca con datos demo)
pnpm dev              # levanta el Host OS
```

Un módulo suelto: `pnpm --filter @finanzas-geaf/financiero dev`.
Validación: `pnpm type-check`, `pnpm lint`, `pnpm build`, `pnpm test`.

> Sin Supabase configurado, el dashboard financiero muestra un **dataset demo**.
> Para datos reales, crea un proyecto Supabase y aplica las migraciones de
> `services/supabase/migrations`. Ver [docs/03-CONFIGURACION-SUPABASE.md](docs/03-CONFIGURACION-SUPABASE.md).

## 🤖 Uso con Claude Code

Este repo está preparado para trabajarse con Claude Code: abre la carpeta, pídele
una auditoría o un cambio acotado, y revisa su diff antes de aceptar. Guía completa
en [docs/04-USO-CON-CLAUDE-CODE.md](docs/04-USO-CON-CLAUDE-CODE.md). Las reglas del
agente viven en `.claude/`.

## 🧩 Personalízalo para tu empresa

Cambia nombre/marca, define tus sociedades y proyectos, conecta Supabase y activa
módulos siguiendo [docs/02-CONFIGURACION-EMPRESA.md](docs/02-CONFIGURACION-EMPRESA.md)
y [docs/09-PERSONALIZACION.md](docs/09-PERSONALIZACION.md). El contexto de negocio
para Claude vive en `.claude/skills/company-context-template/`.

## 📚 Documentación

| Doc | Contenido |
|-----|-----------|
| [00-QUE-ES](docs/00-QUE-ES.md) | Qué es y para quién |
| [01-INSTALACION](docs/01-INSTALACION.md) | Instalación paso a paso |
| [02-CONFIGURACION-EMPRESA](docs/02-CONFIGURACION-EMPRESA.md) | Adaptarlo a tu empresa |
| [03-CONFIGURACION-SUPABASE](docs/03-CONFIGURACION-SUPABASE.md) | Backend y base de datos |
| [04-USO-CON-CLAUDE-CODE](docs/04-USO-CON-CLAUDE-CODE.md) | Trabajar con Claude Code |
| [05-COMO-CREAR-UN-MODULO](docs/05-COMO-CREAR-UN-MODULO.md) | Crear módulos nuevos |
| [06-DESPLIEGUE](docs/06-DESPLIEGUE.md) | Despliegue |
| [07-SEGURIDAD](docs/07-SEGURIDAD.md) | Seguridad y privacidad |
| [08-MANTENIMIENTO](docs/08-MANTENIMIENTO.md) | Mantenimiento |
| [09-PERSONALIZACION](docs/09-PERSONALIZACION.md) | Marca, tema y fórmulas |
| [10-TROUBLESHOOTING](docs/10-TROUBLESHOOTING.md) | Problemas frecuentes |

## 🔐 Seguridad

- Nunca commitees `.env` con valores reales (solo `.env.example`).
- RLS obligatorio en todas las tablas de Supabase.
- Antes de hacer público el repo: revisa que no queden datos reales y considera
  **reiniciar el historial de Git** (datos del proyecto original podrían vivir en
  commits antiguos). Ver [docs/07-SEGURIDAD.md](docs/07-SEGURIDAD.md).

## 📄 Licencia

Define la licencia que prefieras antes de distribuir (p. ej. MIT). Sin archivo
`LICENSE`, el repo es "todos los derechos reservados" por defecto.
