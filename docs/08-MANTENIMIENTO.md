# 08 · Mantenimiento

> Una app no se "termina": se mantiene. Este manual cubre las tareas periódicas
> para que Finanzas GEAF siga sano: dependencias, base de datos, copias de
> seguridad y comprobaciones de salud. Casi todo puede hacerlo Claude Code por ti;
> aquí entiendes el qué y el porqué.

---

## Rutina rápida de salud (hazla a menudo)

Antes de cualquier cambio importante, y al menos una vez por semana, ejecuta estos
cuatro comandos. Son tus "análisis de sangre":

```bash
pnpm type-check   # ¿hay errores de tipos? (incoherencias en el código)
pnpm lint         # ¿estilo y errores comunes?
pnpm build        # ¿la app compila para producción?
pnpm test         # ¿pasan las pruebas automáticas?
```

Si los cuatro pasan, el proyecto está en buen estado para seguir trabajando o
desplegar.

---

## 1 · Dependencias (las librerías que usa la app)

Las dependencias se gestionan con **pnpm**. Mantenerlas al día corrige fallos de
seguridad y errores.

Ver qué hay desactualizado:

```bash
pnpm outdated -r
```

Actualizar de forma controlada (recomendado: una tanda, luego comprobar salud):

```bash
pnpm update -r        # actualiza dentro de los rangos permitidos
pnpm install          # reescribe el lockfile
pnpm type-check && pnpm build && pnpm test
```

> Consejo: no actualices "todo a la última" de golpe. Sube versiones, ejecuta la
> rutina de salud, y solo entonces continúa. Si algo se rompe, sabrás qué fue.
> Para saltos de versión grandes (mayores), pídele a Claude Code que lo haga por
> partes y te explique los riesgos.

El archivo `pnpm-lock.yaml` (el "lockfile") debe commitearse siempre: garantiza
que todos instalen exactamente las mismas versiones.

---

## 2 · Migraciones de base de datos (cambios en el SQL)

Cuando necesites una tabla nueva o un cambio en la base de datos, se hace mediante
**migraciones**: archivos SQL versionados en `services/supabase/migrations/`.

Reglas para cada migración nueva:

- **Idempotente**: que se pueda ejecutar varias veces sin romper nada (usar
  `CREATE TABLE IF NOT EXISTS`, `DROP ... IF EXISTS`, etc.).
- **Con RLS**: toda tabla nueva debe activar Row Level Security y definir sus
  políticas. Sin esto, los datos quedan expuestos
  (ver [07-SEGURIDAD.md](./07-SEGURIDAD.md)).
- **Nombre con fecha** para que el orden sea claro, p. ej.
  `202606241200_crear_tabla_tesoreria.sql`.

Tras crear una migración, aplícala en Supabase (panel SQL o CLI). Puedes pedirle a
Claude Code que la **valide antes de aplicarla** (revisa RLS, idempotencia y
riesgos).

---

## 3 · Copias de seguridad (backups)

Las copias de la base de datos se gestionan **desde Supabase**:

- Revisa en **Supabase → Database → Backups** que las copias automáticas están
  activas (depende de tu plan).
- Antes de una migración grande o un cambio arriesgado, **haz una copia manual**
  o exporta los datos.
- Comprueba de vez en cuando que sabrías **restaurar** una copia: una copia que no
  sabes recuperar no es una copia.

El código ya está respaldado en GitHub; lo verdaderamente irreemplazable son los
**datos** de Supabase. Prioriza eso.

---

## 4 · Documentación viva (no la dejes envejecer)

Dos archivos deben actualizarse a medida que el proyecto evoluciona:

- **`docs/CHANGELOG.md`** — qué cambió y cuándo (para ti y para futuros colaboradores).
- **`.claude/skills/lessons-learned/log.md`** — lecciones aprendidas: cada vez que
  algo salga mal y se corrija, se anota aquí para no repetir el error. Esto hace
  que Claude Code acierte más con el tiempo.

Mantenerlos al día es parte del mantenimiento, no un extra.

---

## Calendario sugerido

| Frecuencia | Tarea |
|---|---|
| Antes de cada cambio importante | Rutina de salud (type-check, lint, build, test) |
| Semanal | Revisar `pnpm outdated`, verificar backups activos |
| Mensual | Actualizar dependencias por tandas |
| Antes de cada migración grande | Backup manual de Supabase |
| Tras cada incidencia | Anotar lección en `lessons-learned/log.md` |

Si algo deja de funcionar tras un mantenimiento, ve a
[10-TROUBLESHOOTING.md](./10-TROUBLESHOOTING.md).
