# 03 — Configurar el backend (Supabase)

> Objetivo: conectar tu app a una base de datos real para dejar de usar el modo DEMO y
> empezar a guardar tus datos. Antes deberías tener la app funcionando
> ([01-INSTALACION.md](./01-INSTALACION.md)).

## Índice
- [Qué es Supabase y por qué lo usamos](#qué-es-supabase-y-por-qué-lo-usamos)
- [Paso 1 — Crear el proyecto en Supabase](#paso-1--crear-el-proyecto-en-supabase)
- [Paso 2 — Copiar tus claves al archivo .env](#paso-2--copiar-tus-claves-al-archivo-env)
- [Paso 3 — Crear las tablas (migraciones)](#paso-3--crear-las-tablas-migraciones)
- [Paso 4 — Comprobar que está conectado](#paso-4--comprobar-que-está-conectado)
- [Seguridad: RLS obligatorio](#seguridad-rls-obligatorio)
- [Edge Functions (opcional)](#edge-functions-opcional)
- [Buenas prácticas y errores habituales](#buenas-prácticas-y-errores-habituales)

---

## Qué es Supabase y por qué lo usamos

**Supabase** es el "backend" de la app: una base de datos en la nube (más
autenticación de usuarios y funciones de servidor) que guarda tu información de forma
segura y privada. Tiene un panel web (el "Dashboard") para gestionarlo todo.

Mientras no lo configures, la app funciona en **modo DEMO** con datos ficticios. En
cuanto pongas tus claves de Supabase, la app empieza a leer y escribir datos reales.

---

## Paso 1 — Crear el proyecto en Supabase

1. Entra en **https://supabase.com** y crea una cuenta (o inicia sesión).
2. Pulsa **New project**. Elige:
   - Un **nombre** (p. ej. "finanzas-empresa-demo").
   - Una **contraseña de base de datos** (guárdala en un gestor de contraseñas).
   - La **región** más cercana a ti.
3. Espera a que el proyecto termine de aprovisionarse (un par de minutos).

---

## Paso 2 — Copiar tus claves al archivo .env

En el Dashboard de tu proyecto, ve a **Project Settings → API**. Verás:

- **Project URL** → es tu `NEXT_PUBLIC_SUPABASE_URL`.
- **anon public key** → es tu `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **service_role key** → es tu `SUPABASE_SERVICE_ROLE_KEY` (clave sensible, ver aviso).

Abre tu archivo **`.env`** (el que copiaste en la instalación) y rellena:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://tu-referencia.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anon-publica
SUPABASE_SERVICE_ROLE_KEY=tu-clave-service-role
```

> ⚠️ **La `service_role` es una clave maestra.** Da acceso total saltándose la seguridad.
> Úsala **solo en el backend / Edge Functions, NUNCA en el navegador**, y **nunca la
> subas a un repositorio**. Si se filtra, rótala (genera una nueva) inmediatamente desde
> el Dashboard.

### El módulo financiero tiene su propio `.env`
El módulo financiero, al ser independiente, lee sus claves con otro prefijo. Si lo
ejecutas por separado, copia también su plantilla y rellénala con **las mismas URL y
clave anon**:

```bash
# dentro de apps/modules/financiero/
cp .env.example .env     # Windows: copy .env.example .env
```
```bash
VITE_SUPABASE_URL=https://tu-referencia.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-anon-publica
```

Tras editar cualquier `.env`, **reinicia la app** (`Ctrl + C` y de nuevo `pnpm dev`)
para que tome los nuevos valores.

---

## Paso 3 — Crear las tablas (migraciones)

Tu proyecto de Supabase nace vacío. Hay que crear las tablas que la app espera. Esas
tablas están definidas como **migraciones SQL** versionadas en:

```
services/supabase/migrations/
```

Cada archivo se llama con el formato `AAAAMMDDHHmm_descripcion.sql` (fecha + descripción)
para que se apliquen en orden. Tienes **dos formas** de aplicarlas:

### Opción A — Con la CLI de Supabase (recomendada)
Aplica todas las migraciones de una vez. Necesitas tener tu proyecto enlazado:

```bash
npx supabase db push
```

> La primera vez la CLI puede pedirte iniciar sesión (`npx supabase login`) y enlazar el
> proyecto (`npx supabase link`). Sigue las indicaciones que muestre en pantalla.

### Opción B — Pegando el SQL en el Dashboard (sin CLI)
Si prefieres no usar la línea de comandos:
1. En el Dashboard, abre **SQL Editor**.
2. Abre los archivos de `services/supabase/migrations/` **en orden** (por fecha, del más
   antiguo al más nuevo).
3. Copia el contenido de cada uno, pégalo en el editor y pulsa **Run**.
4. Repite hasta haberlos aplicado todos en orden.

> 💡 Esto es perfecto para delegar en **Claude Code**: pídele que te aplique las
> migraciones pendientes o que prepare/valide una nueva. El proyecto incluye un
> validador de migraciones que comprueba RLS, nombres y riesgos antes de aplicar.

---

## Paso 4 — Comprobar que está conectado

1. Reinicia la app: `pnpm dev`.
2. Abre **http://localhost:3000**.
3. Señal de éxito: el módulo financiero **deja de mostrar la "Empresa Demo"** y empieza
   a mostrar tus datos reales (al principio, vacío hasta que cargues datos).

Si sigues viendo la Empresa Demo, casi siempre es porque: el `.env` no se guardó bien,
no reiniciaste la app, o las claves están mal copiadas. Revisa el Paso 2.

---

## Seguridad: RLS obligatorio

**RLS (Row Level Security)** es la capa que decide qué fila de datos puede ver o editar
cada usuario. En este proyecto **es obligatorio en todas las tablas**: una tabla sin RLS
es un agujero de seguridad (cualquiera con la clave anon podría leerlo todo).

- Las migraciones incluidas ya vienen con RLS.
- Si creas o pides una tabla nueva, **exige que lleve RLS**. Prompt útil:
  > "Crea la tabla [nombre] con sus columnas [...]. Activa RLS y define las políticas
  > para que cada usuario solo acceda a lo suyo. Entrégame la migración."

---

## Edge Functions (opcional)

Las **Edge Functions** son pequeñas funciones de servidor (escritas para Deno) que viven
en:

```
services/supabase/functions/
```

Son para tareas que no deben ocurrir en el navegador (por ejemplo procesar un documento o
archivar en almacenamiento externo). **No son obligatorias** para usar la app: actívalas
solo si vas a usar la funcionalidad que dependa de ellas. Algunas pueden requerir claves
opcionales en tu `.env` (`ANTHROPIC_API_KEY` para IA, `RESEND_API_KEY` para emails) y la
`SUPABASE_SERVICE_ROLE_KEY`. Si necesitas desplegarlas, pídeselo a Claude Code.

---

## Buenas prácticas y errores habituales

| Error | Consecuencia | Cómo evitarlo |
|---|---|---|
| Subir `.env` con claves reales a Git | Filtración de credenciales | `.env` nunca se versiona; solo `.env.example` |
| Usar la `service_role` en el navegador / cliente | Salta toda la seguridad | Esa clave solo en backend / Edge Functions |
| Aplicar migraciones en desorden | Tablas mal creadas / errores | Aplícalas por fecha, de la más antigua a la más nueva |
| Crear tablas sin RLS | Datos expuestos a cualquiera | Toda tabla con RLS, sin excepción |
| Copiar las claves con espacios o incompletas | La app no conecta y vuelve a modo DEMO | Copia/pega exacto y reinicia la app |
| Confundir la URL del módulo financiero | El módulo no conecta | Mismas URL y anon key, pero con prefijo `VITE_` |

> ¿Una credencial se ha filtrado por error? Ve al Dashboard de Supabase, **rota la clave**
> (genera una nueva) y actualiza tu `.env`. Mejor prevenir que lamentar.

---

Cuando el backend esté listo, vuelve a
[02-CONFIGURACION-EMPRESA.md](./02-CONFIGURACION-EMPRESA.md) para definir tus
sociedades, usuarios y datos iniciales.
