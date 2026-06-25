# 05 · Cómo crear un módulo nuevo

> Un **módulo** es una "filial digital": una aplicación independiente (Vite + React)
> que se cuelga del Host. Ejemplos que ya existen: `financiero`, `contabilidad`,
> `presupuestos`. Si un módulo falla, el resto del sistema sigue funcionando.

Este manual explica cómo crear uno nuevo (por ejemplo, un módulo de "Tesorería" o
"Proyectos") copiando la plantilla `_template`.

---

## La vía rápida: deja que Claude lo haga

La forma más cómoda y segura es pedírselo a Claude Code con el comando incluido:

```
/nuevo-modulo tesoreria
```

Claude clonará la plantilla, renombrará el paquete, lo registrará en el Host e
instalará dependencias. Aun así, conviene que entiendas los pasos por si algo
falla o quieres revisarlo. Lo verás abajo.

> Regla de oro: usa nombres en minúsculas, sin espacios ni acentos
> (`tesoreria`, no `Tesorería`).

---

## La vía manual (paso a paso)

### 1. Copiar la plantilla

La plantilla vive en `apps/modules/_template`. Cópiala a una carpeta con el nombre
de tu módulo:

```bash
cp -r apps/modules/_template apps/modules/tesoreria
```

### 2. Renombrar el paquete

Abre `apps/modules/tesoreria/package.json` y cambia el campo `name` para que
coincida con la convención del proyecto:

```json
{
  "name": "@finanzas-geaf/tesoreria"
}
```

### 3. Registrar el módulo en el Host

El Host (Next.js, en `apps/host`) necesita conocer el módulo nuevo. Hay **cuatro
puntos** que tocar:

**a) Permitir que el Host lo compile** — añade el paquete a `transpilePackages`
en `apps/host/next.config.ts`:

```ts
transpilePackages: [
  "@finanzas-geaf/ui",
  "@finanzas-geaf/utils",
  "@finanzas-geaf/tesoreria", // ← nuevo
],
```

**b) Crear la ruta** — crea la carpeta y página en
`apps/host/src/app/(app)/tesoreria/page.tsx`.

**c) Crear el componente cliente** que importa el módulo (la página del paso
anterior renderiza este componente, normalmente con carga dinámica para aislar
errores).

**d) Añadir la entrada al menú** — edita `apps/host/src/components/OSSidebar.tsx`
para que aparezca el módulo en la barra lateral de navegación.

### 4. Instalar dependencias

Esto enlaza el paquete nuevo dentro del monorepo:

```bash
pnpm install
```

### 5. Probar

Levanta el módulo aislado para desarrollarlo rápido:

```bash
pnpm --filter @finanzas-geaf/tesoreria dev
```

Y/o levanta todo el sistema (Host + módulos) para verlo integrado:

```bash
pnpm dev
```

Abre `http://localhost:3000` y comprueba que el módulo aparece en la barra
lateral y carga sin errores.

---

## Comprobación final

Antes de dar el módulo por bueno, ejecuta:

```bash
pnpm type-check
pnpm lint
pnpm build
```

Si los tres pasan, el módulo está correctamente integrado.

---

## Errores típicos al crear un módulo

- **No aparece en el menú** → revisa el paso 3d (`OSSidebar.tsx`).
- **Error de compilación al abrir la ruta** → falta el paso 3a
  (`transpilePackages` en `next.config.ts`).
- **`Cannot find module @finanzas-geaf/tesoreria`** → no se ejecutó
  `pnpm install` (paso 4) tras renombrar el paquete.

Más casos en [10-TROUBLESHOOTING.md](./10-TROUBLESHOOTING.md).
