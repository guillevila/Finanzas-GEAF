# 06 · Despliegue (poner la app en producción)

> Objetivo: pasar de "funciona en mi ordenador" a "funciona en una web accesible".
> El stack recomendado es **Vercel** (para la aplicación) + **Supabase gestionado**
> (para la base de datos). Ambos tienen planes gratuitos para empezar.

---

## Cómo está montado

- **La aplicación** es el Host (Next.js) que vive en `apps/host`. Es lo que se
  publica. Los módulos viajan dentro de ese build.
- **La base de datos** es Supabase (un servicio gestionado, no necesitas mantener
  servidores).

El repositorio ya incluye un archivo `vercel.json` que le dice a Vercel cómo
construir solo el Host dentro del monorepo:

```json
{
  "buildCommand": "turbo run build --filter=@finanzas-geaf/host",
  "outputDirectory": ".next",
  "installCommand": "pnpm install --frozen-lockfile"
}
```

No necesitas tocar este archivo en el caso normal.

---

## Paso 1 · Preparar Supabase (base de datos)

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. Aplica las migraciones SQL del repositorio (las que están en
   `services/supabase/migrations/`) desde el panel SQL de Supabase o con su CLI.
   Esto crea las tablas y, muy importante, las políticas de seguridad (RLS).
3. Anota las claves del proyecto: **Project Settings → API**. Necesitarás
   `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

> Sin este paso, la app arrancará pero mostrará **datos demo** en lugar de los
> tuyos. Ver [10-TROUBLESHOOTING.md](./10-TROUBLESHOOTING.md).

---

## Paso 2 · Conectar el repositorio a Vercel

1. Sube el repositorio a GitHub (mantenlo **privado**; ver
   [07-SEGURIDAD.md](./07-SEGURIDAD.md)).
2. En [vercel.com](https://vercel.com), **Import Project** y elige el repositorio.
3. Vercel detectará el `vercel.json` automáticamente. No cambies los comandos de
   build.

---

## Paso 3 · Configurar las variables de entorno

Aquí está la clave de un despliegue correcto. En tu ordenador las variables viven
en un archivo `.env`; **ese archivo NO se sube** (ver seguridad). En producción se
configuran en el panel del proveedor.

En **Vercel → Project → Settings → Environment Variables**, añade las **mismas
claves** que aparecen en el archivo `.env.example` del repositorio, con tus
valores reales:

| Variable | Para qué sirve | ¿Visible en el navegador? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL de tu base de datos | Sí (es pública) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública de Supabase | Sí (es pública) |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave de administrador | **NO — solo backend** |
| `NEXT_PUBLIC_APP_NAME` | Nombre de marca de la app | Sí |
| `NEXT_PUBLIC_APP_VERSION` | Versión mostrada | Sí |
| `ANTHROPIC_API_KEY` | Solo si un módulo llama a Claude | No |
| `RESEND_API_KEY` | Solo si envías emails | No |

> Regla: las que empiezan por `NEXT_PUBLIC_` son visibles para cualquiera que use
> la web (es normal y seguro para esas claves). La `SUPABASE_SERVICE_ROLE_KEY`
> **nunca** debe llevar ese prefijo ni usarse en el cliente.

---

## Paso 4 · Desplegar

Con todo conectado, cada vez que subas cambios a la rama principal, Vercel
construye y publica automáticamente. Para forzar un despliegue desde tu equipo
puedes hacer push de un commit, o usar el botón **Deploy** del panel de Vercel.

Para comprobar que el build funciona **antes** de desplegar, ejecútalo en local:

```bash
pnpm install --frozen-lockfile
pnpm build
```

Si `pnpm build` pasa en tu ordenador, casi con seguridad pasará en Vercel.

---

## Lista de verificación antes de salir a producción

- [ ] Migraciones SQL aplicadas en Supabase (con RLS).
- [ ] Variables de entorno configuradas en Vercel (las de `.env.example`).
- [ ] `pnpm build` pasa en local.
- [ ] El repositorio está privado y revisado (ver [07-SEGURIDAD.md](./07-SEGURIDAD.md)).
- [ ] La marca/nombre está personalizada (ver [09-PERSONALIZACION.md](./09-PERSONALIZACION.md)).

Si algo falla tras desplegar, empieza por [10-TROUBLESHOOTING.md](./10-TROUBLESHOOTING.md).
