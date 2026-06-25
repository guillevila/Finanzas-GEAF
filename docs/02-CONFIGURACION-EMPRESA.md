# 02 — Adaptar la plantilla a tu empresa

> Objetivo: convertir la plantilla genérica en **la aplicación de tu empresa real**:
> nombre, marca, sociedades, usuarios y datos. Antes de empezar deberías tener la app
> funcionando ([01-INSTALACION.md](./01-INSTALACION.md)).
>
> 💡 **No necesitas saber programar.** Muchos de estos pasos puedes pedírselos a
> **Claude Code** con un prompt. Hay prompts listos al final de cada sección y en
> [04-USO-CON-CLAUDE-CODE.md](./04-USO-CON-CLAUDE-CODE.md). Trabaja siempre en una rama,
> no sobre `main`.

## Índice
1. [Información a preparar](#1-información-a-preparar)
2. [Cambiar nombre, marca y tema](#2-cambiar-nombre-marca-y-tema)
3. [Definir tus sociedades](#3-definir-tus-sociedades)
4. [Definir usuarios y roles](#4-definir-usuarios-y-roles)
5. [Activar (o desactivar) módulos](#5-activar-o-desactivar-módulos)
6. [Cargar los datos iniciales](#6-cargar-los-datos-iniciales)
7. [Validar que todo funciona](#7-validar-que-todo-funciona)
8. [Prompts recomendados para Claude Code](#8-prompts-recomendados-para-claude-code)
9. [Errores habituales](#9-errores-habituales)
10. [Checklist final](#10-checklist-final)

---

## 1. Información a preparar

Antes de tocar nada, ten a mano estos datos de tu empresa. Te ahorrará idas y vueltas:

- **Marca:** nombre comercial de la app, logo (un archivo de imagen) y, si quieres,
  un color principal corporativo (en formato hexadecimal, p. ej. `#1A2B3C`).
- **Estructura societaria:** lista de tus sociedades. Para cada una: nombre, y de qué
  matriz/holding depende (si aplica). Ejemplo genérico: *Matriz A* y *Matriz B*
  (holdings), *Sociedad Demo 1*, *Sociedad Demo 2* (operativas).
- **Personas:** quién usará la app (correos electrónicos) y con qué nivel de acceso
  (por ejemplo: administrador, financiero, solo lectura).
- **Datos contables/financieros de partida:** plan de cuentas, saldos iniciales,
  facturas o movimientos bancarios que quieras cargar de salida.

> 🔒 **Privacidad:** datos sensibles (IBANs, CIFs, importes reales, nombres de personas)
> **no deben acabar en archivos que se versionan en Git** ni en un repositorio público.
> Van en la base de datos (Supabase) y en tu `.env` local, que nunca se sube.

---

## 2. Cambiar nombre, marca y tema

### 2.1 Nombre de la app
El nombre se controla con la variable `NEXT_PUBLIC_APP_NAME` en tu archivo `.env`.
Ábrelo y cámbialo:

```bash
NEXT_PUBLIC_APP_NAME="Finanzas de Empresa Demo"
```

Guarda y reinicia la app (`Ctrl + C` y de nuevo `pnpm dev`) para ver el cambio.

> Algunos títulos visibles (cabeceras, pestaña del navegador) pueden estar escritos a
> mano dentro de `apps/host`. Si tras cambiar la variable aún ves el nombre antiguo en
> algún sitio, es texto fijo en el código: pídele a Claude Code que lo localice y lo
> sustituya (prompt en la sección 8).

### 2.2 Logo
Sustituye el archivo del logo por el tuyo, **manteniendo el mismo nombre**:

```
apps/host/public/logo.png
```

Reemplaza ese `logo.png` por tu imagen (mismo nombre `logo.png`, formato PNG, fondo
transparente recomendado). Refresca el navegador.

### 2.3 Colores / tema
La paleta de colores está centralizada en:

```
packages/config/tailwind-preset.js
```

Ahí viven los colores de marca (por ejemplo un token `brand` con un valor hexadecimal y
la escala de grises `zinc` del tema oscuro). Para cambiar el color corporativo, edita el
valor hexadecimal correspondiente en ese archivo.

> El cambio de paleta es donde más fácil es romper la estética. Recomendación: pídeselo
> a Claude Code indicando tu color, y deja que ajuste el conjunto de forma coherente
> (prompt en la sección 8). El diseño sigue un sistema llamado "Quiet Luxury" (modo
> oscuro ejecutivo); conviene respetarlo.

---

## 3. Definir tus sociedades

Las sociedades, holdings y su estructura **no se escriben en código**: son **datos** que
viven en la base de datos (Supabase). Por tanto:

- **En modo DEMO** (sin Supabase) verás siempre la estructura ficticia de ejemplo
  (Matriz A/B, Sociedad Demo 1/2…). Es solo para enseñar la app; no es editable de forma
  persistente.
- **Para tener tus sociedades reales**, primero conecta Supabase siguiendo
  [03-CONFIGURACION-SUPABASE.md](./03-CONFIGURACION-SUPABASE.md). Una vez conectado,
  introduces tus sociedades reales (su nombre y de qué matriz dependen) y la app las usa
  en lugar de los datos DEMO.

> Si quieres precargar tus sociedades de golpe en vez de a mano, pídele a Claude Code
> que prepare un script SQL de carga inicial (ver sección 6 y prompt en la sección 8).

---

## 4. Definir usuarios y roles

Los usuarios y el control de acceso se gestionan en **Supabase** (es quien hace de
backend y de sistema de autenticación). El flujo es:

1. Conecta Supabase ([03-CONFIGURACION-SUPABASE.md](./03-CONFIGURACION-SUPABASE.md)).
2. En el panel de Supabase, sección **Authentication → Users**, das de alta a las
   personas que usarán la app (por su correo).
3. Los **niveles de acceso (roles)** y qué puede ver/editar cada uno se aplican mediante
   **RLS (Row Level Security)**, que es **obligatorio en todas las tablas** de este
   proyecto. Es la capa que garantiza que cada usuario solo accede a lo que le
   corresponde.

> Definir roles a medida (p. ej. "financiero puede editar facturas pero solo lectura en
> presupuestos") es una tarea técnica de reglas RLS. Descríbele a Claude Code los roles
> que quieres en lenguaje claro y que él prepare las reglas y la migración SQL
> (prompt en la sección 8).

---

## 5. Activar (o desactivar) módulos

La plantilla trae tres módulos: **financiero**, **contabilidad** y **presupuestos**
(en `apps/modules/`). El panel principal (Host) decide cuáles muestra en la navegación.

- **Quitar un módulo de la vista:** pídele a Claude Code que retire del menú del Host el
  módulo que no usas (sin borrarlo, por si lo necesitas luego).
- **Añadir un módulo nuevo** (p. ej. "Proyectos"): existe una plantilla interna
  `apps/modules/_template` justamente para eso. Usa el comando `/nuevo-modulo` de
  Claude Code, que la clona y la personaliza con el nombre que indiques (ver
  [04-USO-CON-CLAUDE-CODE.md](./04-USO-CON-CLAUDE-CODE.md)).

---

## 6. Cargar los datos iniciales

Tres formas, de menos a más técnica:

1. **A mano, desde la propia app:** una vez conectado Supabase, vas creando tus datos
   (sociedades, facturas, presupuestos) desde la interfaz. Lo más sencillo para volúmenes
   pequeños.
2. **Importación, si el módulo la ofrece:** el módulo financiero incluye utilidades de
   importación de datos (por ejemplo, cargas de cashflow, maestros, sumas y saldos,
   vencimientos). Si tienes esos datos en archivos, esta vía es más rápida.
3. **Carga masiva por SQL:** para precargar mucho de golpe, se prepara un script SQL de
   datos iniciales. Esta opción la mejor candidata para delegar en Claude Code: le das
   tus datos (sin información sensible que no quieras versionar) y prepara el script para
   ejecutarlo contra Supabase. Las migraciones y cómo aplicarlas están en
   [03-CONFIGURACION-SUPABASE.md](./03-CONFIGURACION-SUPABASE.md).

---

## 7. Validar que todo funciona

Después de personalizar, comprueba que no se ha roto nada. Desde la carpeta del proyecto:

```bash
pnpm type-check   # no debe dar errores de tipos
pnpm lint         # no debe dar errores de estilo
pnpm build        # debe compilar sin fallos
pnpm test         # las pruebas deben pasar
pnpm dev          # arranca y revisa la app a ojo
```

Revisión visual recomendada:
- [ ] El **nombre** de la app es el tuyo (cabecera y pestaña del navegador).
- [ ] El **logo** es el tuyo.
- [ ] Los **colores** son los esperados.
- [ ] Tras conectar Supabase, ves **tus sociedades** (no la Empresa Demo).
- [ ] Puedes **iniciar sesión** con un usuario real y ves solo lo que te corresponde.

---

## 8. Prompts recomendados para Claude Code

Copia, pega y adapta. Recuerda: pídele siempre **trabajar en una rama nueva** y
**revisar el diff** antes de aceptar.

**Renombrar la marca en textos fijos:**
> "Busca en `apps/host` todos los textos donde aparezca el nombre por defecto de la app
> y sustitúyelos por «Empresa Demo». No toques la variable `NEXT_PUBLIC_APP_NAME`.
> Hazlo en una rama nueva y muéstrame el diff."

**Cambiar el color corporativo:**
> "Quiero cambiar el color de marca a `#1A2B3C`. Ajusta el token `brand` en
> `packages/config/tailwind-preset.js` y verifica que el resto de la paleta sigue
> siendo coherente con el sistema de diseño Quiet Luxury. Rama nueva y diff."

**Definir mis sociedades como carga inicial:**
> "Prepara una migración SQL en `services/supabase/migrations/` que inserte estas
> sociedades: [lista]. Respeta el formato de nombre de migración y asegúrate de que las
> tablas tienen RLS. No incluyas datos sensibles en el archivo."

**Definir roles de usuario:**
> "Quiero tres roles: administrador (todo), financiero (edita facturas y presupuestos,
> lectura en lo demás) y consulta (solo lectura). Diseña las políticas RLS necesarias y
> entrégame la migración. Explícame en lenguaje claro qué hace cada política."

**Quitar un módulo del menú:**
> "Retira el módulo «presupuestos» de la navegación del Host sin borrar su carpeta.
> Rama nueva y diff."

**Crear un módulo nuevo:**
> Usa el comando: `/nuevo-modulo proyectos`

---

## 9. Errores habituales

| Error | Por qué pasa | Cómo evitarlo |
|---|---|---|
| Trabajar directamente sobre `main` | Es la rama protegida | Crea siempre una rama nueva por cada cambio |
| Cambiar el nombre solo en `.env` y verlo viejo en algún sitio | Hay títulos escritos a mano en el código | Pídele a Claude Code que localice y cambie esos textos |
| Romper la estética al cambiar colores a mano | El tema es un sistema coherente | Cambia el token de marca y deja que Claude valide la coherencia |
| Esperar ver tus sociedades sin conectar Supabase | Sin backend la app está en modo DEMO | Configura Supabase primero |
| Meter IBANs, CIFs o importes reales en archivos del repo | Esos datos van en la base de datos, no en el código | Datos sensibles solo en Supabase / `.env` local |
| Olvidar el RLS al crear tablas nuevas | El RLS es obligatorio | Pide explícitamente que toda tabla lleve RLS |
| Aceptar cambios sin revisar | Riesgo de meter errores | Revisa el diff y ejecuta `type-check`/`lint`/`build`/`test` antes de aceptar |

---

## 10. Checklist final

- [ ] `NEXT_PUBLIC_APP_NAME` cambiado al nombre de tu empresa.
- [ ] Logo sustituido en `apps/host/public/logo.png`.
- [ ] Color de marca ajustado en `packages/config/tailwind-preset.js`.
- [ ] Textos fijos del Host renombrados (sin restos del nombre por defecto).
- [ ] Supabase conectado ([03-CONFIGURACION-SUPABASE.md](./03-CONFIGURACION-SUPABASE.md)).
- [ ] Tus sociedades definidas y visibles (ya no aparece la Empresa Demo).
- [ ] Usuarios dados de alta y roles (RLS) aplicados.
- [ ] Módulos activos = solo los que usas.
- [ ] Datos iniciales cargados.
- [ ] `type-check`, `lint`, `build` y `test` pasan sin errores.
- [ ] Revisión visual hecha (nombre, logo, colores, datos, login).
