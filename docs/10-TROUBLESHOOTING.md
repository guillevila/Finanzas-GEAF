# 10 · Troubleshooting (problemas frecuentes y soluciones)

> Catálogo de los fallos más comunes y cómo resolverlos. Busca tu síntoma. Si nada
> encaja, copia el mensaje de error exacto y pídeselo a Claude Code: con el texto
> literal suele identificar la causa rápido.

---

## El dashboard muestra "datos demo" en vez de los míos

**Causa más probable:** Supabase no está configurado, así que la app cae en datos
de demostración.

**Solución:**
1. Comprueba que tienes un archivo `.env` (copiado de `.env.example`) con
   `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` rellenados con tus
   valores reales.
2. En producción, comprueba esas mismas variables en el panel de Vercel.
3. Reinicia el servidor de desarrollo tras cambiar el `.env`:

   ```bash
   pnpm dev
   ```

> Las variables solo se leen al arrancar. Si editas `.env` con la app encendida,
> tienes que reiniciarla.

---

## Error con `import.meta.env` en un módulo

**Síntoma:** un módulo Vite falla al cargarse dentro del Host con un error
relacionado con `import.meta.env` (variables de entorno).

**Causa:** los módulos Vite, cuando se ejecutan **embebidos** dentro del Host
Next.js, no siempre tienen disponible `import.meta.env` igual que cuando corren
solos.

**Solución:** acceder a esas variables con *optional chaining* para que no
reviente si no existen:

```ts
// En vez de:
const url = import.meta.env.VITE_ALGO;
// Usa:
const url = import.meta.env?.VITE_ALGO;
```

Si el error aparece en código de la plantilla, pídele a Claude Code que aplique
optional chaining en los accesos a `import.meta.env`.

---

## "El puerto 3000 ya está en uso"

**Síntoma:** al hacer `pnpm dev`, error tipo *port 3000 already in use*.

**Causa:** ya hay otra instancia de la app (u otro programa) ocupando el puerto.

**Solución (Windows / PowerShell):**

```powershell
# Ver qué proceso usa el puerto 3000
netstat -ano | findstr :3000
# Cerrar ese proceso por su PID (la última columna del resultado)
taskkill /PID <numero_pid> /F
```

Alternativa: cierra terminales antiguas que dejaste abiertas con la app corriendo.

---

## La app no muestra datos / "no tengo permiso" aunque hay datos en la base

**Causa más probable:** faltan políticas RLS, o están mal definidas. RLS controla
qué filas puede ver cada usuario; si una tabla tiene RLS activado pero sin
políticas, **no se ve nada** (comportamiento por defecto seguro).

**Solución:**
1. En Supabase, revisa que la tabla tenga políticas RLS que permitan leer a los
   usuarios correctos.
2. Si creaste una tabla nueva sin políticas, añádelas en una migración
   (ver [08-MANTENIMIENTO.md](./08-MANTENIMIENTO.md)).

> Lo contrario —ver datos que NO deberías— también es RLS mal hecho, pero más
> peligroso. Revísalo igualmente (ver [07-SEGURIDAD.md](./07-SEGURIDAD.md)).

---

## `pnpm install` falla o se queja del lockfile

**Síntomas y soluciones:**

- **"Frozen lockfile" / el lockfile no coincide:** ocurre cuando el
  `pnpm-lock.yaml` está desincronizado. En tu equipo, regenera el lockfile:

  ```bash
  pnpm install
  ```

  (en producción/Vercel se usa `--frozen-lockfile` a propósito, para no cambiarlo).

- **Versión de pnpm o Node demasiado antigua:** necesitas **Node >= 20** y
  **pnpm >= 9**. Comprueba:

  ```bash
  node -v
  pnpm -v
  ```

- **Instalación corrupta o rara:** borra y reinstala desde cero:

  ```bash
  rm -rf node_modules
  pnpm install
  ```

---

## Un módulo nuevo no aparece o da error de compilación

Revisa los pasos de registro del módulo (ver
[05-COMO-CREAR-UN-MODULO.md](./05-COMO-CREAR-UN-MODULO.md)):

- **No aparece en el menú** → falta la entrada en `OSSidebar.tsx`.
- **Error al abrir su ruta** → falta añadirlo a `transpilePackages` en
  `apps/host/next.config.ts`.
- **`Cannot find module @finanzas-geaf/<modulo>`** → no se ejecutó `pnpm install`
  tras renombrar el paquete.

---

## `pnpm build` falla en Vercel pero "a mí me funcionaba"

**Causas habituales:**
1. **Variables de entorno** no configuradas en Vercel (sí están en tu `.env`
   local). Revísalas en el panel (ver [06-DESPLIEGUE.md](./06-DESPLIEGUE.md)).
2. **Lockfile desactualizado**: Vercel usa `--frozen-lockfile`, así que si tu
   `pnpm-lock.yaml` no está al día, falla. Haz `pnpm install` en local y commitea
   el lockfile.
3. **Errores de tipos** que en local ignoraste. Ejecuta antes de subir:

   ```bash
   pnpm type-check && pnpm build
   ```

---

## Cambié algo y ahora no compila

Vuelve a la rutina de salud para localizar el problema:

```bash
pnpm type-check   # suele señalar el archivo y la línea exactos
pnpm lint
pnpm build
```

El primer comando que falle te dice dónde mirar. Pega el error a Claude Code si no
lo entiendes.

---

## Nada de esto encaja

1. Copia el **mensaje de error completo** (no lo resumas).
2. Indica **qué estabas haciendo** justo antes.
3. Pásaselo a Claude Code. Cuanto más literal sea el error, más rápida la solución.

Y si el problema reveló un fallo del proyecto, anota la lección en
`.claude/skills/lessons-learned/log.md` para no repetirlo
(ver [08-MANTENIMIENTO.md](./08-MANTENIMIENTO.md)).
