# 01 — Instalación paso a paso

> Objetivo: dejar **Finanzas GEAF** funcionando en tu ordenador en modo DEMO
> (sin backend). Para qué es la app, ver [00-QUE-ES.md](./00-QUE-ES.md).
> Para conectar tus datos reales después, ver
> [03-CONFIGURACION-SUPABASE.md](./03-CONFIGURACION-SUPABASE.md).

## Índice
- [Resumen rápido](#resumen-rápido)
- [Paso 1 — Instalar los requisitos](#paso-1--instalar-los-requisitos)
- [Paso 2 — Descargar el proyecto](#paso-2--descargar-el-proyecto)
- [Paso 3 — Instalar las dependencias](#paso-3--instalar-las-dependencias)
- [Paso 4 — Crear el archivo de configuración (.env)](#paso-4--crear-el-archivo-de-configuración-env)
- [Paso 5 — Arrancar la aplicación](#paso-5--arrancar-la-aplicación)
- [Levantar un módulo por separado](#levantar-un-módulo-por-separado)
- [Comandos útiles](#comandos-útiles)
- [Problemas habituales](#problemas-habituales)

---

## Resumen rápido

Si ya tienes Node y pnpm instalados, esto es todo:

```bash
pnpm install          # instala el proyecto
cp .env.example .env  # crea tu configuración (en Windows: copy .env.example .env)
pnpm dev              # arranca la app en http://localhost:3000
```

Abre **http://localhost:3000** en el navegador. En modo DEMO verás la app poblada con
datos de ejemplo. El detalle de cada paso, abajo.

---

## Paso 1 — Instalar los requisitos

Necesitas dos programas en tu ordenador:

### Node.js (versión 20 o superior)
1. Ve a **https://nodejs.org** y descarga la versión **LTS** (20 o superior).
2. Instálala con las opciones por defecto.
3. Comprueba que funciona abriendo una terminal y escribiendo:
   ```bash
   node --version
   ```
   Debe mostrar `v20.x.x` o superior.

> **¿Qué es una terminal?** En **Windows**, busca "PowerShell" en el menú Inicio.
> En **Mac**, busca "Terminal". Es una ventana donde escribes comandos.

### pnpm (versión 9 o superior)
`pnpm` es el gestor que instala las piezas del proyecto. Con Node ya instalado:

```bash
npm install -g pnpm
```

Comprueba:
```bash
pnpm --version
```
Debe mostrar `9.x.x` o superior. (Si ya tienes una versión anterior:
`npm install -g pnpm@latest`.)

---

## Paso 2 — Descargar el proyecto

Si recibiste el proyecto como **carpeta**, simplemente colócala donde quieras
trabajar (por ejemplo en el Escritorio).

Si lo tienes en un repositorio Git, clónalo:
```bash
git clone <url-del-repositorio> Finanzas-GEAF
```

Luego entra en la carpeta del proyecto. **Todos los comandos de aquí en adelante se
ejecutan desde dentro de esa carpeta** (la que contiene el archivo `package.json`):
```bash
cd Finanzas-GEAF
```

---

## Paso 3 — Instalar las dependencias

Desde la carpeta del proyecto:
```bash
pnpm install
```

Esto descarga todas las piezas necesarias. La primera vez puede tardar unos minutos.
Cuando termine sin errores, estás listo para continuar.

---

## Paso 4 — Crear el archivo de configuración (.env)

El proyecto trae una plantilla de configuración llamada `.env.example`. Tienes que
hacer una copia con el nombre `.env`:

- **Mac / Linux:**
  ```bash
  cp .env.example .env
  ```
- **Windows (PowerShell):**
  ```powershell
  copy .env.example .env
  ```

**Para el modo DEMO no hace falta tocar nada más.** Puedes dejar los valores de ejemplo
tal cual: como las claves de Supabase no son reales, la app entra en modo DEMO sola y
muestra datos ficticios.

Cuando quieras usar datos reales, rellenarás este archivo con tus claves de Supabase,
explicado en [03-CONFIGURACION-SUPABASE.md](./03-CONFIGURACION-SUPABASE.md).

> ⚠️ **Nunca compartas tu archivo `.env` con valores reales** ni lo subas a un repositorio
> público: contiene claves de acceso. Solo `.env.example` (la plantilla vacía) se versiona.

---

## Paso 5 — Arrancar la aplicación

```bash
pnpm dev
```

Esto levanta el **Host** (el panel principal). Cuando veas un mensaje indicando que
está listo, abre en tu navegador:

**http://localhost:3000**

Deberías ver el panel con los módulos. En el módulo **Financiero** verás datos de la
"Empresa Demo" (ficticios). Para parar la app, vuelve a la terminal y pulsa
**Ctrl + C**.

---

## Levantar un módulo por separado

Normalmente con `pnpm dev` te basta. Pero si quieres trabajar en un módulo concreto de
forma aislada, puedes arrancarlo solo:

```bash
pnpm --filter @finanzas-geaf/financiero dev
pnpm --filter @finanzas-geaf/contabilidad dev
pnpm --filter @finanzas-geaf/presupuestos dev
```

Cada módulo se abrirá en su propia dirección local (la terminal te indica el puerto).

---

## Comandos útiles

Todos se ejecutan desde la carpeta del proyecto:

| Comando | Para qué sirve |
|---|---|
| `pnpm install` | Instalar / actualizar las dependencias |
| `pnpm dev` | Arrancar la app en modo desarrollo (puerto 3000) |
| `pnpm build` | Compilar la app para producción |
| `pnpm type-check` | Comprobar que no hay errores de tipos |
| `pnpm lint` | Revisar el estilo y la calidad del código |
| `pnpm test` | Ejecutar las pruebas automáticas (Vitest) |

Conviene ejecutar `type-check`, `lint`, `build` y `test` **antes de aceptar cambios**
hechos por Claude Code (ver [04-USO-CON-CLAUDE-CODE.md](./04-USO-CON-CLAUDE-CODE.md)).

---

## Problemas habituales

| Síntoma | Causa probable | Solución |
|---|---|---|
| `command not found: pnpm` | pnpm no está instalado | Repite el Paso 1 (`npm install -g pnpm`) |
| `Unsupported engine` o error de versión de Node | Node es anterior a la 20 | Instala Node 20 LTS o superior |
| `pnpm install` falla a medias | Instalación corrupta o red interrumpida | Borra la carpeta `node_modules` y vuelve a ejecutar `pnpm install` |
| El puerto 3000 está ocupado | Otra app usa ese puerto | Cierra la otra app, o para el proceso que lo ocupa |
| La app abre pero sale en blanco / sin datos | Falta el archivo `.env` | Repite el Paso 4 (copiar `.env.example` a `.env`) |
| Quiero ver mis datos pero solo aparece la "Empresa Demo" | Aún estás en modo DEMO (Supabase no configurado) | Configura Supabase: [03-CONFIGURACION-SUPABASE.md](./03-CONFIGURACION-SUPABASE.md) |

> ¿Atascado? Es exactamente el tipo de problema que puedes pegarle a **Claude Code**
> (el mensaje de error completo) y pedirle ayuda. Ver
> [04-USO-CON-CLAUDE-CODE.md](./04-USO-CON-CLAUDE-CODE.md).
