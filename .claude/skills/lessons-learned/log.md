# Log de Lecciones Aprendidas — Alsari Capital OS

> Crónica cronológica de errores corregidos y lecciones generalizadas.
> Cada entrada sigue el formato de `SKILL.md`. Crece sin tope.
> **No editar entradas antiguas; añadir entradas nuevas siempre al final.**

---

## 📊 Estadísticas rápidas

- **Total de lecciones:** 2
- **Última actualización:** 2026-05-15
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
