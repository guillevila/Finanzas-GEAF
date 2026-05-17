# Log de Lecciones Aprendidas — Alsari Capital OS

> Crónica cronológica de errores corregidos y lecciones generalizadas.
> Cada entrada sigue el formato de `SKILL.md`. Crece sin tope.
> **No editar entradas antiguas; añadir entradas nuevas siempre al final.**

---

## 📊 Estadísticas rápidas

- **Total de lecciones:** 3
- **Última actualización:** 2026-05-17
- **Lecciones promovidas a ways-of-working:** 0

---

## 📚 Convención

Las entradas se añaden al final del archivo, separadas por `---`.
Las más recientes quedan abajo. La búsqueda se hace con `grep` por tags.

---

## 2026-05-15 — JSON no admite comentarios: eliminar todas las claves `_comment*` de settings.json

**Contexto:** Configuración inicial del repo. Se creó `.claude/settings.json` con claves `_comment` y `_comment_*` a modo de anotaciones inline dentro del JSON.

**Error:** Se incluyeron claves `_comment` dentro de los objetos `permissions`, `hooks` y `env`, y claves `_comment_*` en el nivel raíz del JSON.

**Corrección de Guille:** JSON no admite comentarios de ningún tipo. Claude Code parsea `permissions`, `hooks` y `env` como objetos con forma fija — cualquier clave inesperada (`_comment`) dentro de esos objetos rompe o contamina la configuración.

**Causa raíz:** Intento de documentar la configuración inline usando una convención propia (`_comment`), sin tener en cuenta que JSON es un formato estricto sin soporte de comentarios y que Claude Code valida la forma exacta de esos objetos.

**Lección:** `settings.json` debe ser JSON puro y válido. Sin claves `_comment`, `_comment_*` ni ninguna otra pseudoanotación. La documentación de la configuración va en `.claude/hooks/README.md` o en los `ways-of-working`, no en el propio JSON.

**Acciones tomadas:**
- [x] Eliminadas todas las claves `_comment*` de `.claude/settings.json`
- [x] Verificado que `permissions.allow` y `permissions.deny` quedan como arrays directos bajo `permissions`

**Tags:** #config #json #settings #claude-code

---

## 2026-05-15 — Formato incorrecto de hooks en settings.json: falta nivel de anidamiento `hooks`

**Contexto:** Configuración inicial de hooks en `.claude/settings.json`. Se escribió el campo `command` directamente en el objeto de cada entrada del array de eventos.

**Error:** Estructura usada (incorrecta):
```json
"PreToolUse": [{ "matcher": "Bash", "command": "script.sh" }]
```
Además, los patrones Bash usaban `:*` como sufijo (`"Bash(git status:*)"`) en vez del wildcard correcto.

**Corrección:** El schema oficial requiere un nivel extra de anidamiento: cada entrada del array de eventos debe tener un campo `hooks` que es un array de objetos `{ "type": "command", "command": "..." }`. Los patrones Bash deben usar solo el prefijo del comando sin `:*`.

**Causa raíz:** Se asumió una estructura plana sin verificar el schema. El campo `command` existe en el tipo de hook interno, no en el objeto matcher externo.

**Lección:** Antes de escribir o generar `settings.json`, consultar el schema en `https://json.schemastore.org/claude-code-settings.json`. La estructura correcta de hooks tiene **dos niveles**: matcher externo → array `hooks` interno con `type` + `command`.

**Acciones tomadas:**
- [x] Reestructurados los 4 hooks (PreToolUse, PostToolUse, SessionStart, Stop) al formato correcto
- [x] Corregidos los patrones Bash eliminando el sufijo `:*`

**Tags:** #config #hooks #settings #claude-code #schema

---

## 2026-05-17 — Tailwind del host NO escanea `apps/modules/` por defecto: el CSS de los módulos no se genera y el layout se rompe sin error visible

**Contexto:** Tras montar el módulo `financiero` (Vite + React) dentro del host (Next.js) como dependencia workspace (`@alsari/financiero`), el sidebar del módulo se renderizaba en flujo normal en vez de como overlay/fixed: el dropdown del selector de sociedad se mezclaba con la Vista Operativa y el Terminal Status, el icono de Layers caía debajo del select en vez de dentro, el sidebar no se quedaba pegado a la izquierda. Visualmente parecía un problema de JSX/estructura.

**Error:** Asumí que el problema era de markup y reescribí el JSX del `FinancialSidebar` **cinco veces** probando `sticky top-0`, `fixed left-16`, restructurando la jerarquía DOM, moviendo el dropdown fuera del scroll, cambiando `overflow-hidden` por `overflow-visible`, etc. Nada funcionaba porque la causa real era otra: **las clases Tailwind del módulo simplemente no existían como CSS**.

**Corrección de Guille:** "porque no copias el formato de la original exacto?" — al releer el original y comparar con mi código, eran idénticos en JSX. Eso me forzó a mirar la cadena de build, donde encontré que `apps/host/tailwind.config.ts` solo escaneaba `./src/**/*` y `../../packages/ui/src/**/*`. El módulo `financiero` no estaba en el `content` array.

**Causa raíz:** Tailwind v3 genera CSS solo para las clases que detecta vía glob en `content`. Cuando Next.js (host) transpila e importa un módulo workspace cuyas fuentes están fuera de la carpeta del host, esas fuentes **no se escanean automáticamente** — pnpm las symlinkea, no las copia. Resultado: las clases que solo se usan en el módulo (`absolute`, `fixed`, `z-50`, `left-16`, `top-full`, `appearance-none`, etc.) se omiten del CSS generado, y el componente renderiza sin estilos críticos. Sin error visible: solo "se ve mal".

**Lección:**
1. Cuando un proyecto Next.js consume módulos workspace con sus propios componentes, el `content` de Tailwind del host **debe** incluir explícitamente las fuentes de esos módulos: `'../modules/*/src/**/*.{ts,tsx}'`.
2. Importante: **NO** uses `'../modules/**/*.{ts,tsx}'` sin restringir a `src/` — escaneará `node_modules/` y `dist/` de cada módulo, lo que cuelga el dev server o provoca Internal Server Error.
3. Heurística de diagnóstico: si el JSX "parece bien" pero el resultado visual es desastroso (especialmente posicionamiento y layout), **antes de tocar el JSX**, comprueba que las clases Tailwind se están generando — abre devtools y mira si el elemento tiene `position: absolute` aplicado de verdad.

**Acciones tomadas:**
- [x] Añadido `'../modules/*/src/**/*.{ts,tsx}'` al `content` de `apps/host/tailwind.config.ts`
- [x] Borrado `apps/host/.next` para forzar regeneración del CSS
- [ ] Aplicar el mismo patrón a cualquier nuevo host/app que consuma módulos workspace
- [ ] Documentar este requisito en `ways-of-working` o en el README del `_template` de módulos

**Tags:** #tailwind #monorepo #pnpm #nextjs #vite #build #css #workspace
<!--

Plantilla para copiar:

## YYYY-MM-DD HH:MM — [Título corto]

**Contexto:** ...

**Error:** ...

**Corrección de Guille:** ...

**Causa raíz:** ...

**Lección:** ...

**Acciones tomadas:**
- [ ] ...
- [ ] ...

**Tags:** #tag1 #tag2

---

-->
