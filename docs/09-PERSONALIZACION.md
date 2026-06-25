# 09 · Personalización (marca, tema visual y fórmulas)

> Finanzas GEAF es una plantilla. Este manual explica cómo convertirla en *tu*
> aplicación: tu nombre, tu logo, tus colores, el contexto de tu negocio y tus
> fórmulas financieras. Todo lo de aquí puede pedírselo a Claude Code; aquí ves
> exactamente qué tocar.

---

## 1 · Nombre y marca

El nombre de la aplicación se controla, sobre todo, desde una variable de entorno:

- **`NEXT_PUBLIC_APP_NAME`** en tu archivo `.env` (en local) y en el panel de
  Vercel (en producción). Por defecto es `"Finanzas GEAF"`. Cámbialo por el
  nombre que quieras mostrar.

Además, conviene revisar los títulos que aparecen en la pestaña del navegador:

- **`apps/host/src/app/layout.tsx`** — título general del Host.
- **`index.html`** de cada módulo (`apps/modules/<modulo>/index.html`) — título
  del módulo cuando se ejecuta aislado.

---

## 2 · Logo

El logo está en:

- **`apps/host/public/logo.png`**

> Ahora mismo es un **marcador de posición transparente** (un placeholder).
> Sustitúyelo por tu logo manteniendo el mismo nombre de archivo (`logo.png`).
> Idealmente con fondo transparente, ya que el tema es oscuro.

No hace falta tocar código: basta con reemplazar el archivo.

---

## 3 · Tema visual y colores

El sistema de diseño se llama **"Quiet Luxury"**: dark mode ejecutivo, sobrio,
con negro casi puro, crema/marfil y acentos azul tenue.

Los colores y el tema se definen en un único sitio:

- **`packages/config/tailwind-preset.js`**

Ahí están los colores de la marca, el fondo, los acentos, etc. Cambia los valores
de color en ese archivo y se propagarán a todo el sistema (Host y módulos), porque
todos comparten ese preset.

> Si no dominas los códigos de color, descríbele a Claude Code la paleta que
> quieres ("quiero los acentos en verde botella en vez de azul") y deja que ajuste
> el preset. Después comprueba el resultado con `pnpm dev`.

---

## 4 · Contexto de negocio para Claude

Para que Claude Code entienda *tu* empresa (entidades, proyectos, contactos,
operativa) y deje de usar datos genéricos, edita:

- **`.claude/skills/company-context-template/`**

Es una plantilla con datos DEMO. Sustituye esos datos demo por los reales de tu
negocio. A partir de ahí, cuando trabajes con Claude en cualquier funcionalidad
que toque datos del negocio, tendrá el contexto correcto.

> Recuerda: este archivo contiene información sensible. Mantén el repositorio
> **privado** mientras lo rellenas (ver [07-SEGURIDAD.md](./07-SEGURIDAD.md)).

---

## 5 · Fórmulas financieras

Los cálculos financieros (márgenes, EBITDA, TIR, VAN, ROI, etc.) tienen dos capas:

- **Implementación (el código):** funciones puras en **`packages/utils/`**. Aquí
  está la matemática real que usan todos los módulos.
- **Documentación (la referencia):** el skill **`financial-formulas`**, donde se
  describen las fórmulas y su formato esperado.

Si necesitas una fórmula propia o ajustar una existente:

1. Pide a Claude que añada/ajuste la función en `packages/utils/`.
2. Pide que actualice el skill `financial-formulas` para mantener la referencia
   alineada con el código.
3. Comprueba con `pnpm test` que los cálculos siguen correctos.

> Centralizar las fórmulas en `packages/utils/` evita que cada módulo "reinvente"
> el cálculo y dé números distintos. Mantén siempre el cálculo en un único sitio.

---

## Lista de personalización inicial

- [ ] `NEXT_PUBLIC_APP_NAME` cambiado (en `.env` y en Vercel).
- [ ] Títulos en `layout.tsx` e `index.html` de cada módulo.
- [ ] `logo.png` sustituido por el real.
- [ ] Colores en `tailwind-preset.js` ajustados a tu marca.
- [ ] `company-context-template/` rellenado con datos reales.
- [ ] Fórmulas de `packages/utils/` revisadas para tu negocio.

Tras personalizar, verifica con `pnpm type-check && pnpm build` y revisa el
resultado en `pnpm dev`.
