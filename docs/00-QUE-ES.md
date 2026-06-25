# 00 — Qué es Finanzas GEAF

> Manual introductorio. Léelo primero. Para instalar, pasa a
> [01-INSTALACION.md](./01-INSTALACION.md).

## Índice
- [En una frase](#en-una-frase)
- [Para quién es](#para-quién-es)
- [Qué incluye](#qué-incluye)
- [Cómo está organizado por dentro](#cómo-está-organizado-por-dentro)
- [Modo DEMO: arranca sin instalar nada de backend](#modo-demo-arranca-sin-instalar-nada-de-backend)
- [Qué necesitas para usarlo](#qué-necesitas-para-usarlo)
- [Por dónde seguir](#por-dónde-seguir)

---

## En una frase

**Finanzas GEAF** es una **plantilla de software financiero interno** para empresas:
un panel de control privado donde centralizar la información financiera de tus
sociedades (tesorería, contabilidad, presupuestos) en una sola aplicación, que tú
controlas y adaptas a tu negocio.

No es un producto que se "contrata": es una **base lista para personalizar**. Viene
con datos ficticios de ejemplo (una "Empresa Demo") para que la veas funcionando en
minutos, y luego la adaptas a tu empresa real.

## Para quién es

- **Empresarios, directores financieros o gerentes** que quieren tener su información
  financiera ordenada en un solo sitio, sin depender de hojas de cálculo sueltas.
- **No hace falta ser técnico.** La plantilla está pensada para personalizarse con la
  ayuda de **Claude Code** (un asistente de programación con IA). Tú describes lo que
  quieres en lenguaje natural; él hace los cambios. Ver
  [04-USO-CON-CLAUDE-CODE.md](./04-USO-CON-CLAUDE-CODE.md).

## Qué incluye

La plantilla trae un **panel principal** (el "Host") y tres **módulos** funcionales
que cuelgan de él:

| Módulo | Para qué sirve |
|---|---|
| **Financiero** | Visión de tesorería y estructura del grupo: sociedades, holdings, patrimonio, vencimientos, cashflow. |
| **Contabilidad** | Trabajo contable: facturas, asientos, plan de cuentas, movimientos bancarios, conciliación. |
| **Presupuestos** | Elaboración y seguimiento de presupuestos. |

> Si necesitas otro módulo (por ejemplo "Proyectos"), se puede clonar uno nuevo a
> partir de la plantilla interna `_template`. Ver
> [04-USO-CON-CLAUDE-CODE.md](./04-USO-CON-CLAUDE-CODE.md).

## Cómo está organizado por dentro

No necesitas entender esto para usar la app, pero ayuda a saber "dónde vive cada cosa"
cuando le pidas cambios a Claude Code:

```
Finanzas GEAF (monorepo)
├── apps/host             → El panel principal (cascarón, login, navegación)
├── apps/modules/
│   ├── financiero        → Módulo financiero
│   ├── contabilidad      → Módulo de contabilidad
│   ├── presupuestos      → Módulo de presupuestos
│   └── _template         → Plantilla para crear módulos nuevos
├── packages/             → Piezas compartidas (diseño, utilidades, tipos)
└── services/supabase/    → El backend (base de datos y funciones)
```

- El **Host** es el marco: barra de navegación, inicio de sesión, contenedor.
- Cada **módulo** es independiente. Si uno falla, el resto del panel sigue funcionando.
- Los **paquetes compartidos** (`@finanzas-geaf/ui`, `utils`, `types`, `config`,
  `supabase-client`) evitan repetir código entre módulos.
- **Supabase** es el backend: guarda tus datos de forma segura y privada.

## Modo DEMO: arranca sin instalar nada de backend

Punto clave para empezar sin fricción: **si no configuras el backend (Supabase), el
módulo financiero muestra automáticamente un conjunto de datos de ejemplo ficticios**
(una "Empresa Demo" con sociedades y cifras inventadas).

Esto significa que puedes **levantar la aplicación y verla poblada y funcionando antes
de conectar ninguna base de datos**. Ideal para evaluarla. Cuando estés listo, conectas
Supabase y empiezas a usar tus datos reales (ver
[03-CONFIGURACION-SUPABASE.md](./03-CONFIGURACION-SUPABASE.md)).

## Qué necesitas para usarlo

| Cosa | ¿Para qué? | ¿Obligatorio? |
|---|---|---|
| Tu ordenador con **Node 20+** y **pnpm 9+** | Ejecutar la aplicación en local | Sí |
| Una cuenta de **Supabase** | Guardar tus datos reales | Solo cuando dejes el modo DEMO |
| **Claude Code** | Personalizar la plantilla sin escribir código a mano | Recomendado |
| Cuentas de **Anthropic** / **Resend** | Funciones opcionales (IA en la app, envío de emails) | Opcional |

La instalación de estos requisitos está paso a paso en
[01-INSTALACION.md](./01-INSTALACION.md).

## Por dónde seguir

1. **[01-INSTALACION.md](./01-INSTALACION.md)** — pon la app en marcha en tu ordenador.
2. **[02-CONFIGURACION-EMPRESA.md](./02-CONFIGURACION-EMPRESA.md)** — conviértela en
   la app de **tu** empresa (nombre, marca, sociedades, usuarios).
3. **[03-CONFIGURACION-SUPABASE.md](./03-CONFIGURACION-SUPABASE.md)** — conecta el
   backend para guardar datos reales.
4. **[04-USO-CON-CLAUDE-CODE.md](./04-USO-CON-CLAUDE-CODE.md)** — usa la IA para hacer
   cambios con seguridad.
