# 04 — Usar Claude Code para modificar el repositorio

> Objetivo: que puedas **personalizar y mantener Finanzas GEAF sin programar a mano**,
> usando **Claude Code** como tu desarrollador asistente, de forma segura.

## Índice
- [Qué es Claude Code y por qué encaja aquí](#qué-es-claude-code-y-por-qué-encaja-aquí)
- [Cómo está preparado el repo para Claude Code](#cómo-está-preparado-el-repo-para-claude-code)
- [La regla de oro: nunca tocar `main`](#la-regla-de-oro-nunca-tocar-main)
- [El flujo seguro, paso a paso](#el-flujo-seguro-paso-a-paso)
- [Comandos rápidos (slash commands)](#comandos-rápidos-slash-commands)
- [Cómo escribir buenos encargos (prompts)](#cómo-escribir-buenos-encargos-prompts)
- [Comprobaciones antes de aceptar un cambio](#comprobaciones-antes-de-aceptar-un-cambio)
- [Personaliza el contexto de tu empresa](#personaliza-el-contexto-de-tu-empresa)
- [Errores habituales](#errores-habituales)

---

## Qué es Claude Code y por qué encaja aquí

**Claude Code** es un asistente de programación con IA que trabaja **dentro de tu
proyecto**: lee el código, hace cambios, ejecuta comandos y te explica lo que hace en
lenguaje claro. Le hablas en español, le describes lo que quieres ("cambia el color de
marca", "añade un campo a las facturas") y él lo implementa.

Para un perfil no técnico es la pieza clave: te permite adaptar y mantener la plantilla
sin escribir código tú mismo, conservando el control (tú revisas y apruebas todo).

---

## Cómo está preparado el repo para Claude Code

Este proyecto ya viene configurado para sacarle partido. Toda la configuración vive en la
carpeta **`.claude/`**:

| Pieza | Qué hace por ti |
|---|---|
| `CLAUDE.md` | Las "reglas de la casa": cómo debe comportarse Claude en este proyecto. |
| `settings.json` | Configuración: permisos, hooks, integraciones. |
| **Skills** | Conocimiento que Claude carga solo cuando hace falta (ver abajo). |
| **Agents** | Ayudantes especializados (revisor de código, validador de migraciones SQL…). |
| **Commands** | Atajos que tú invocas con `/` (ver abajo). |
| **Hooks** | Comprobaciones automáticas (p. ej. bloquear comandos peligrosos). |

**Skills disponibles** (se activan según el contexto):
- `company-context-template` — el contexto de tu negocio (sociedades, contactos…). **Está
  con datos de ejemplo: sustitúyelos por los tuyos**, así Claude acierta sin preguntarte
  lo básico.
- `financial-formulas` — fórmulas financieras estándar (EBITDA, TIR, VAN, márgenes…).
- `git-protocol` — el flujo de trabajo seguro con Git.
- `ui-quiet-luxury` — el sistema de diseño visual.
- `lessons-learned` — memoria viva: errores ya corregidos para no repetirlos.

---

## La regla de oro: nunca tocar `main`

`main` es la rama "buena", la que siempre debe funcionar. **Nunca se modifica
directamente.** Todo cambio se hace en una **rama nueva** y, cuando está revisado y
probado, se integra a `main` mediante un **Pull Request (PR)** que tú apruebas.

Esto te da una red de seguridad: si un cambio sale mal, `main` sigue intacto y se
descarta la rama. Díselo siempre a Claude: *"trabaja en una rama nueva, no toques main"*.

---

## El flujo seguro, paso a paso

1. **Describe el encargo** a Claude en lenguaje claro (ver "buenos prompts" más abajo).
2. **Pídele una rama nueva** para el cambio (no `main`).
3. **Deja que implemente** el cambio.
4. **Revisa el diff** (el resumen de qué líneas cambió). Puedes usar el comando
   `/revisar-cambios`, que lanza un revisor de código automático.
5. **Ejecuta las comprobaciones** (type-check, lint, build, test) — ver sección dedicada.
6. **Prueba la app** a ojo con `pnpm dev`.
7. Si todo está bien, **acepta** y deja que cree el **Pull Request**.
8. **Apruébalo** para integrarlo a `main`.

> Nunca aceptes "a ciegas". El valor de este flujo está en que tú das el visto bueno con
> la información delante. Si no entiendes un cambio, pídele a Claude que te lo explique en
> lenguaje claro antes de aprobar.

---

## Comandos rápidos (slash commands)

Se escriben empezando por `/` dentro de Claude Code:

| Comando | Para qué sirve |
|---|---|
| `/nuevo-modulo <nombre>` | Crea un módulo nuevo clonando la plantilla `_template`. Ej.: `/nuevo-modulo proyectos`. |
| `/revisar-cambios` | Lanza el revisor de código sobre tus cambios actuales antes de aceptarlos. |
| `/nueva-leccion` | Guarda una lección aprendida para no repetir un error en el futuro. |
| `/reporte-semana` | Genera un borrador de reporte semanal con el formato del proyecto. |

---

## Cómo escribir buenos encargos (prompts)

Un buen encargo es concreto y dice **qué quieres**, **dónde** y **con qué restricciones**.
Plantilla mental:

> "[Qué quiero]. Trabaja en una rama nueva, no toques `main`. Cuando termines, muéstrame
> el diff y explícame los cambios en lenguaje claro."

Ejemplos:
- *"Añade un campo «centro de coste» a las facturas. Rama nueva, RLS en cualquier tabla
  que toques, y muéstrame la migración SQL antes de aplicarla."*
- *"Cambia el color de marca a `#1A2B3C` en `packages/config/tailwind-preset.js` y verifica
  que la estética sigue siendo coherente. Rama nueva y diff."*
- *"El módulo de presupuestos no carga; aquí va el error completo: [pega el error].
  Diagnostícalo y propón un arreglo antes de tocar nada."*

Consejos:
- **Pide pushback.** Si lo que pides es subóptimo o arriesgado, di: *"si ves una forma
  mejor o algún riesgo, dímelo antes de ejecutar"*.
- **Pega los errores completos.** Cuanta más información, mejor diagnóstico.
- **Una tarea por encargo.** Cambios pequeños y revisables > un mega-cambio difícil de
  auditar.

---

## Comprobaciones antes de aceptar un cambio

Ejecuta esto (o pídeselo a Claude) **antes de aprobar** cualquier cambio. Desde la
carpeta del proyecto:

```bash
pnpm type-check   # no debe haber errores de tipos
pnpm lint         # no debe haber errores de estilo
pnpm build        # debe compilar sin fallos
pnpm test         # las pruebas (Vitest) deben pasar
```

Y una prueba visual:
```bash
pnpm dev          # abre http://localhost:3000 y comprueba que funciona
```

Si algo falla, **no apruebes**: dile a Claude *"esto ha fallado: [pega la salida],
arréglalo"*. El proyecto también tiene ayudantes para esto (un ejecutor de tests y un
revisor de código) que Claude puede usar.

---

## Personaliza el contexto de tu empresa

Para que Claude tome decisiones alineadas con tu negocio sin preguntarte lo básico,
edita la skill de contexto:

```
.claude/skills/company-context-template/SKILL.md
```

Sustituye los datos de ejemplo (Empresa Demo, Matriz A/B, Socio 1/2…) por los de tu
empresa. Puedes pedírselo a Claude:
> *"Actualiza `company-context-template` con esta estructura: [tus sociedades y roles].
> Mantén el formato del archivo."*

> 🔒 Este archivo **se versiona en Git**. No pongas en él secretos (claves, IBANs,
> importes sensibles). Si el repo va a ser público, mantén los nombres genéricos.

---

## Errores habituales

| Error | Consecuencia | Cómo evitarlo |
|---|---|---|
| Dejar que trabaje sobre `main` | Pierdes la red de seguridad | Pide siempre "rama nueva, no toques main" |
| Aceptar el diff sin leerlo | Se cuelan errores | Revisa el diff (o usa `/revisar-cambios`) antes de aprobar |
| Saltarse type-check/lint/build/test | Aceptas algo roto | Ejecútalos siempre antes de aprobar |
| Encargos vagos ("mejora esto") | Resultados impredecibles | Sé concreto: qué, dónde, con qué límites |
| Pedir tablas sin mencionar RLS | Riesgo de seguridad | Exige RLS en toda tabla nueva |
| No actualizar el contexto de empresa | Claude pregunta lo básico o asume datos demo | Edita `company-context-template` con tus datos |
| Cambios enormes de una vez | Difíciles de revisar y revertir | Trocea en cambios pequeños |

---

Con esto tienes el ciclo completo: **encarga → revisa → prueba → aprueba**. Es la forma
de mantener y hacer crecer la plataforma con seguridad, sin depender de saber programar.
Para qué tocar en cada caso, apóyate en
[02-CONFIGURACION-EMPRESA.md](./02-CONFIGURACION-EMPRESA.md) y
[03-CONFIGURACION-SUPABASE.md](./03-CONFIGURACION-SUPABASE.md).
