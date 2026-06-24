# Guía de limpieza del repositorio `finanzas-geaf`

## 1. Contexto del proyecto

El repositorio `finanzas-geaf` nace como una duplicidad del repositorio original `alsari-capital-os`.

El objetivo no es simplemente cambiar nombres, sino convertirlo en una **plantilla reutilizable** para que cualquier empresa, holding, patrimonial o grupo de inversión pueda usarla como base de su propio sistema financiero interno.

La idea final es que una persona pueda:

1. Clonar el repositorio.
2. Instalarlo localmente.
3. Configurar su empresa, sociedades, proyectos y módulos.
4. Usarlo como sistema financiero interno.
5. Adaptarlo con Claude Code sin depender del creador original.
6. Entender la arquitectura mediante un manual claro.

Actualmente el repositorio todavía conserva demasiadas referencias a Alsari Capital OS, personas reales, sociedades reales, proyectos internos, reglas específicas del holding y documentación pensada para un caso privado.

Por eso la limpieza debe hacerse por fases, no con un único prompt.

---

## 2. Objetivo final

Convertir el repositorio en una plantilla genérica llamada provisionalmente:

**Finanzas GEAF**

o, a nivel conceptual:

**Company Finance OS Template**

La plantilla debe servir como base para crear un sistema financiero modular con:

- Dashboard financiero.
- Gestión multiempresa / multisociedad.
- Módulo de facturas o contabilidad.
- Módulo de presupuestos.
- Módulo de proyectos o inversiones.
- Supabase como backend.
- Next.js / React / TypeScript como frontend.
- Arquitectura modular.
- Documentación clara.
- Guías específicas para modificarlo con Claude Code.

---

## 3. Principio más importante

No se debe hacer una limpieza superficial.

No basta con buscar y reemplazar `Alsari` por `GEAF`.

Hay que distinguir entre:

| Elemento | Qué hacer |
|---|---|
| Arquitectura útil | Mantener |
| Código reutilizable | Mantener |
| Patrones de módulos | Mantener |
| Estética y sistema visual | Mantener si aporta valor |
| Nombres reales | Eliminar o sustituir |
| Sociedades reales | Eliminar o convertir en ficticias |
| Contactos reales | Eliminar |
| Datos financieros reales | Eliminar |
| Workflows internos de Alsari | Convertir en ejemplos genéricos |
| Prompts de Claude específicos de Guille/Alsari | Reescribir como prompts de plantilla |
| Documentación operativa privada | Reescribir |

---

## 4. Advertencia de seguridad

Antes de compartir el repositorio con más personas, lo recomendable es:

1. Mantenerlo privado.
2. Dar acceso solo a personas de confianza.
3. No hacerlo público hasta completar la sanitización.
4. No desplegarlo con datos reales.
5. Revisar migraciones, seeds, documentación y archivos `.claude`.

Especial atención a:

- `.claude/`
- `docs/`
- `supabase/`
- `scripts/`
- `.env.example`
- `README.md`
- `CLAUDE.md`
- migraciones SQL
- seeds de datos
- archivos de configuración
- nombres de paquetes
- commits antiguos si el repo se va a hacer público

---

## 5. Resultado esperado

Al terminar, el repo debería cumplir estos criterios:

### Identidad

- No aparece `Alsari Capital OS`.
- No aparecen sociedades reales.
- No aparecen personas reales.
- No aparecen bancos, proveedores, contactos o proyectos reales.
- El nombre del producto es genérico.
- El usuario final puede renombrarlo fácilmente para su empresa.

### Documentación

Debe existir documentación clara para:

- Qué es el proyecto.
- Cómo instalarlo.
- Cómo configurar variables de entorno.
- Cómo crear una empresa.
- Cómo crear sociedades.
- Cómo activar módulos.
- Cómo crear nuevos módulos.
- Cómo usar Claude Code.
- Cómo desplegar.
- Cómo mantenerlo.
- Cómo auditar seguridad.

### Código

- Los paquetes no deben llamarse `@alsari/*`.
- Los imports deben ser genéricos.
- Los módulos deben funcionar sin depender de datos privados.
- El proyecto debe compilar.
- El proyecto debe poder arrancar localmente.
- Los errores conocidos deben estar documentados.

### Claude Code

Debe haber instrucciones claras para que Claude Code sepa:

- Qué arquitectura respetar.
- Qué puede modificar.
- Qué no debe tocar sin permiso.
- Cómo crear módulos.
- Cómo mantener documentación.
- Cómo revisar cambios antes de commit.
- Cómo trabajar por ramas y PRs.

---

## 6. Fases recomendadas de trabajo

## Fase 0 — Auditoría inicial

Antes de tocar nada, hacer un diagnóstico.

### Objetivo

Saber exactamente qué hay en el repo y dónde están las referencias privadas.

### Prompt sugerido para Claude Code

```txt
Analiza este repositorio completo.

Objetivo:
Detectar todas las referencias específicas a Alsari, sociedades reales, personas reales, proyectos reales, bancos, proveedores, datos financieros privados o reglas internas que impidan convertir este repo en una plantilla genérica.

No modifiques archivos todavía.

Devuélveme:
1. Mapa de estructura del repo.
2. Tecnologías usadas.
3. Módulos existentes.
4. Archivos críticos.
5. Referencias sensibles encontradas.
6. Riesgos de privacidad.
7. Lista priorizada de archivos a limpiar.
8. Estimación de fases para convertirlo en plantilla.
```

### Entregable de esta fase

Un informe de auditoría inicial.

---

## Fase 1 — Crear rama de trabajo

No trabajar directamente sobre `main`.

### Prompt sugerido

```txt
Crea una nueva rama llamada:

refactor/generic-finance-template

No hagas cambios en main.

A partir de ahora, todos los cambios de limpieza y conversión a plantilla deben realizarse en esta rama.
```

---

## Fase 2 — Barrido de referencias sensibles

### Objetivo

Eliminar o sustituir referencias privadas.

### Términos a buscar

Buscar, como mínimo:

```txt
Alsari
Alsari Capital
Alsari Capital OS
Rialsa
Pavier
Armia
Javier
Iván
Guille
Francisco
CENS
Antifrágil
Evariste
Santander
CaixaBank
Sabadell
Campanillas
Las Mesas
Laguna Park
Alborán
King's Haven
Ruralidays
FMC Legal
Mariano
Víctor Manuel
```

### Prompt sugerido

```txt
Haz un barrido global del repositorio buscando referencias a:

Alsari, Rialsa, Pavier, Armia, Javier, Iván, Guille, Francisco, CENS, Antifrágil, Evariste, Santander, CaixaBank, Sabadell, Campanillas, Las Mesas, Laguna Park, Alborán, King's Haven, Ruralidays, FMC Legal, Mariano, Víctor Manuel.

No hagas cambios todavía.

Devuélveme una tabla con:
- término encontrado
- archivo
- línea o zona aproximada
- tipo de sensibilidad
- recomendación: eliminar, renombrar, convertir en ejemplo ficticio o mantener
```

### Criterio de aceptación

No debe quedar ninguna referencia privada no justificada.

---

## Fase 3 — Rebranding del proyecto

### Objetivo

Cambiar la identidad del proyecto de caso privado a plantilla reutilizable.

### Cambios esperados

| Antes | Después sugerido |
|---|---|
| Alsari Capital OS | Finanzas GEAF |
| alsari-capital-os | finanzas-geaf |
| @alsari/* | @company-os/* o @finanzas-geaf/* |
| setup-alsari-os.ps1 | setup-template.ps1 |
| corporate-context | company-context-template |
| Quiet Luxury de Alsari | tema visual configurable |

### Prompt sugerido

```txt
Rebrandiza el repositorio para convertirlo en una plantilla genérica llamada Finanzas GEAF.

Cambios:
1. Sustituye la identidad Alsari Capital OS por Finanzas GEAF.
2. Cambia el package root de `alsari-capital-os` a `finanzas-geaf`.
3. Sustituye namespaces `@alsari/*` por `@company-os/*` o `@finanzas-geaf/*`.
4. Actualiza imports afectados.
5. Renombra scripts y referencias de setup específicas.
6. No elimines arquitectura útil.
7. No cambies lógica funcional salvo que sea necesario por el cambio de nombres.

Después ejecuta:
- pnpm install si es necesario
- pnpm type-check
- pnpm lint
- pnpm build

Devuélveme:
- archivos modificados
- errores encontrados
- errores corregidos
- errores pendientes
```

---

## Fase 4 — Reescritura del README

### Objetivo

Que el README explique la plantilla desde cero.

Debe responder:

- Qué es Finanzas GEAF.
- Para quién sirve.
- Qué módulos incluye.
- Qué stack usa.
- Cómo se instala.
- Cómo se configura.
- Cómo se usa con Claude Code.
- Cómo se adapta a otra empresa.
- Qué partes son plantilla y cuáles debe completar el usuario.

### Prompt sugerido

```txt
Reescribe README.md desde cero.

Debe presentar el repositorio como una plantilla reutilizable para crear un sistema financiero interno de empresa.

Incluye:
1. Descripción breve.
2. Para quién es.
3. Funcionalidades incluidas.
4. Stack técnico.
5. Estructura del monorepo.
6. Instalación rápida.
7. Configuración de variables de entorno.
8. Uso con Claude Code.
9. Cómo personalizarlo para una empresa.
10. Estado actual del proyecto.
11. Roadmap recomendado.
12. Advertencias de seguridad.

No menciones Alsari ni ninguna sociedad/persona real.
```

---

## Fase 5 — Reescritura de documentación técnica

### Archivos recomendados

Crear o reescribir:

```txt
docs/00-QUE-ES.md
docs/01-INSTALACION.md
docs/02-CONFIGURACION-EMPRESA.md
docs/03-CONFIGURACION-SUPABASE.md
docs/04-USO-CON-CLAUDE-CODE.md
docs/05-COMO-CREAR-UN-MODULO.md
docs/06-DESPLIEGUE.md
docs/07-SEGURIDAD.md
docs/08-MANTENIMIENTO.md
docs/09-PERSONALIZACION.md
docs/10-TROUBLESHOOTING.md
docs/CHANGELOG.md
```

### Prompt sugerido

```txt
Reestructura la documentación del proyecto para que sea una plantilla usable por terceros.

Crea o reescribe los siguientes documentos:

- docs/00-QUE-ES.md
- docs/01-INSTALACION.md
- docs/02-CONFIGURACION-EMPRESA.md
- docs/03-CONFIGURACION-SUPABASE.md
- docs/04-USO-CON-CLAUDE-CODE.md
- docs/05-COMO-CREAR-UN-MODULO.md
- docs/06-DESPLIEGUE.md
- docs/07-SEGURIDAD.md
- docs/08-MANTENIMIENTO.md
- docs/09-PERSONALIZACION.md
- docs/10-TROUBLESHOOTING.md
- docs/CHANGELOG.md

La documentación debe estar escrita para una persona no necesariamente técnica, pero que pueda trabajar con Claude Code.

No debe incluir datos reales ni referencias a Alsari.
```

---

## Fase 6 — Reescritura de `.claude`

### Objetivo

Convertir Claude Code en un asistente de plantilla genérica, no en un agente privado de Alsari.

### Zonas críticas

```txt
CLAUDE.md
.claude/CLAUDE.md
.claude/settings.json
.claude/skills/
.claude/commands/
.claude/agents/
.claude/docs/
```

### Qué cambiar

| Antes | Después |
|---|---|
| Claude como arquitecto de Alsari Capital OS | Claude como arquitecto de Finanzas GEAF |
| Guille como DG de Alsari | Usuario/propietario del proyecto |
| corporate-context real | company-context-template ficticio |
| comandos de reporte Alsari | comandos genéricos |
| reglas de socios reales | reglas configurables |
| manual interno | manual de plantilla |

### Prompt sugerido

```txt
Reescribe la configuración de Claude Code para que este repositorio sea una plantilla genérica.

Objetivo:
Claude debe comportarse como arquitecto técnico de Finanzas GEAF, una plantilla para construir sistemas financieros internos de empresa.

Revisa y modifica:
- CLAUDE.md
- .claude/CLAUDE.md
- .claude/settings.json
- .claude/skills/
- .claude/commands/
- .claude/agents/
- .claude/docs/

Elimina:
- referencias a Alsari
- personas reales
- sociedades reales
- proyectos reales
- bancos reales
- instrucciones privadas

Mantén:
- buenas prácticas técnicas
- workflow con ramas
- documentación viva
- aprendizaje de errores
- modularidad
- seguridad
- revisión antes de commit

Crea un skill llamado company-context-template con datos ficticios y explicación de cómo el usuario debe sustituirlos.
```

---

## Fase 7 — Limpieza de Supabase, migraciones y seeds

### Objetivo

Evitar que existan datos reales en base de datos, migraciones, seeds o políticas.

### Revisar

```txt
supabase/
migrations/
seed.sql
schema.sql
types generated
fixtures
mock data
scripts de carga
```

### Prompt sugerido

```txt
Audita toda la carpeta de Supabase y cualquier archivo SQL o seed.

Objetivo:
Eliminar datos reales y dejar únicamente estructura genérica o datos ficticios.

Revisa:
- migraciones
- seeds
- funciones SQL
- políticas RLS
- buckets
- nombres de entidades
- ejemplos de sociedades
- ejemplos de facturas
- ejemplos de proyectos

No elimines estructura útil.

Convierte datos reales en ejemplos ficticios como:
- Empresa Demo Holding S.L.
- Sociedad Patrimonial Demo S.L.
- Proyecto Inmobiliario Demo
- Banco Demo
- Proveedor Demo

Devuélveme un informe con:
1. datos sensibles encontrados
2. cambios realizados
3. riesgos pendientes
4. si las migraciones siguen siendo ejecutables desde cero
```

---

## Fase 8 — Revisar módulos de aplicación

### Objetivo

Que los módulos funcionen como módulos genéricos.

### Revisar

```txt
apps/host/
apps/modules/financiero/
apps/modules/facturas/
apps/modules/contabilidad/
apps/modules/presupuestos/
apps/modules/proyectos/
apps/modules/_template/
packages/
```

### Prompt sugerido

```txt
Revisa todos los módulos de aplicación.

Objetivo:
Asegurar que cada módulo funciona como parte de una plantilla genérica.

Para cada módulo, revisa:
1. nombre del package
2. imports
3. textos visibles en UI
4. nombres de empresas/sociedades/proyectos
5. datos mock
6. dependencias cruzadas
7. documentación local
8. CLAUDE.md local si existe
9. errores de compilación

Cuando haya datos reales, sustitúyelos por datos ficticios.
Cuando haya lógica útil, mantenla.
Cuando haya acoplamiento excesivo a un caso concreto, propón desacoplarlo.
```

---

## Fase 9 — Crear manual de adaptación para empresas

Este es uno de los documentos más importantes.

Debe explicar cómo una empresa transforma la plantilla en su propio sistema.

### Debe incluir

- Cambiar nombre del producto.
- Cambiar logo.
- Cambiar colores.
- Crear sociedades.
- Crear usuarios.
- Configurar roles.
- Configurar Supabase.
- Configurar módulos.
- Crear nuevos módulos.
- Personalizar fórmulas financieras.
- Añadir datos reales.
- Desplegar.
- Trabajar con Claude Code.

### Prompt sugerido

```txt
Crea el documento:

docs/02-CONFIGURACION-EMPRESA.md

Debe ser una guía paso a paso para adaptar Finanzas GEAF a una empresa real.

La guía debe estar escrita para un empresario/director financiero que usará Claude Code como apoyo técnico.

Incluye:
1. Información que debe preparar antes de empezar.
2. Cómo cambiar nombre, marca y tema visual.
3. Cómo definir sociedades.
4. Cómo definir usuarios y roles.
5. Cómo activar módulos.
6. Cómo cargar datos iniciales.
7. Cómo validar que todo funciona.
8. Prompts recomendados para pedir cambios a Claude Code.
9. Errores habituales.
10. Checklist final.
```

---

## Fase 10 — Crear manual específico de Claude Code

### Objetivo

Que cualquier persona pueda modificar la plantilla con Claude Code sin romperla.

### Prompt sugerido

```txt
Crea el documento:

docs/04-USO-CON-CLAUDE-CODE.md

Debe explicar cómo usar Claude Code para modificar este repositorio.

Incluye:
1. Cómo abrir el repo en VS Code o Antigravity.
2. Qué archivos debe leer Claude al inicio.
3. Cómo pedirle una auditoría.
4. Cómo pedirle un nuevo módulo.
5. Cómo pedirle cambios visuales.
6. Cómo pedirle cambios de base de datos.
7. Cómo revisar sus cambios.
8. Qué comandos ejecutar antes de aceptar cambios.
9. Qué no se debe pedir en un solo prompt.
10. Ejemplos de prompts buenos y malos.
11. Flujo recomendado por sprints.
```

---

## Fase 11 — Crear template de módulo

### Objetivo

Que sea fácil crear nuevos módulos.

Debe existir una carpeta tipo:

```txt
apps/modules/_template/
```

con:

```txt
README.md
CLAUDE.md
src/
package.json
ARQUITECTURA.md
```

### Prompt sugerido

```txt
Revisa y mejora el módulo `apps/modules/_template`.

Objetivo:
Debe servir como plantilla real para crear nuevos módulos.

Incluye:
1. estructura mínima
2. package.json genérico
3. componente principal
4. rutas si aplica
5. ejemplo de tabla
6. ejemplo de integración con Supabase
7. README local
8. CLAUDE.md local con instrucciones para modificar solo ese módulo
9. checklist para crear un nuevo módulo copiando este template
```

---

## Fase 12 — Validación técnica completa

### Comandos mínimos

```bash
pnpm install
pnpm type-check
pnpm lint
pnpm build
pnpm test
```

Si alguno no existe, documentar cuál falta y por qué.

### Prompt sugerido

```txt
Ejecuta validación técnica completa:

1. pnpm install
2. pnpm type-check
3. pnpm lint
4. pnpm build
5. pnpm test, si existe

Corrige errores evidentes.

No hagas refactors grandes en esta fase salvo que sean necesarios para compilar.

Devuélveme:
- comando ejecutado
- resultado
- errores
- archivos corregidos
- pendientes
```

---

## Fase 13 — Auditoría final de privacidad

### Objetivo

Asegurar que no queda información privada.

### Prompt sugerido

```txt
Haz una auditoría final de privacidad y plantilla.

Busca de nuevo:
- nombres reales
- sociedades reales
- bancos reales
- proyectos reales
- datos financieros reales
- rutas o comentarios privados
- referencias a Alsari
- referencias a Guille como DG de Alsari
- referencias a workflows privados
- variables de entorno reales
- secretos
- tokens
- emails
- teléfonos

Devuélveme:
1. términos encontrados
2. archivos afectados
3. riesgo
4. propuesta de corrección
5. si el repo puede compartirse con terceros
6. si el repo puede hacerse público
```

---

## Fase 14 — PR final

### Objetivo

No mezclarlo directamente en main sin revisión.

### Prompt sugerido

```txt
Prepara un Pull Request desde `refactor/generic-finance-template` hacia `main`.

El PR debe incluir:
1. resumen ejecutivo
2. objetivo del cambio
3. archivos principales modificados
4. referencias privadas eliminadas
5. documentación creada
6. pruebas ejecutadas
7. limitaciones conocidas
8. próximos pasos recomendados

No hagas merge.
```

---

## 7. Checklist final

Antes de dar el repo por limpio:

```txt
[ ] El repo está privado durante la limpieza.
[ ] No queda Alsari Capital OS en README.
[ ] No queda Alsari Capital OS en package.json.
[ ] No quedan namespaces @alsari/*.
[ ] No quedan sociedades reales.
[ ] No quedan personas reales.
[ ] No quedan bancos reales.
[ ] No quedan proyectos reales.
[ ] No quedan datos financieros reales.
[ ] No quedan comandos Claude específicos de Alsari.
[ ] `.claude/` está reescrito para plantilla.
[ ] `docs/` está reescrito para plantilla.
[ ] `supabase/` no contiene datos reales.
[ ] `.env.example` no contiene secretos ni datos reales.
[ ] Hay manual de instalación.
[ ] Hay manual de configuración de empresa.
[ ] Hay manual de uso con Claude Code.
[ ] Hay manual para crear módulos.
[ ] Hay guía de despliegue.
[ ] Hay guía de seguridad.
[ ] pnpm install funciona.
[ ] pnpm type-check funciona.
[ ] pnpm lint funciona.
[ ] pnpm build funciona.
[ ] Hay PR final revisable.
```

---

## 8. Prompts de trabajo por sprints

### Sprint 1 — Auditoría y privacidad

```txt
Actúa como auditor técnico y de privacidad.

Revisa el repositorio para detectar cualquier información privada, sensible o específica de la empresa original.

No modifiques nada.

Devuélveme un informe con prioridad alta/media/baja y archivos afectados.
```

### Sprint 2 — Rebranding base

```txt
Convierte la identidad del proyecto a Finanzas GEAF.

Cambia nombres de proyecto, paquetes, scripts y documentación base.

No toques todavía Supabase ni módulos profundos salvo que sea necesario para compilar.
```

### Sprint 3 — Documentación pública

```txt
Reescribe README.md y docs/ para que el proyecto sea entendible como plantilla reutilizable.

No incluyas referencias privadas.

Prioriza claridad para usuarios no técnicos que trabajarán con Claude Code.
```

### Sprint 4 — Claude Code

```txt
Reescribe toda la configuración de Claude Code para que sea un asistente de plantilla genérica.

Mantén buenas prácticas, pero elimina contexto privado.
```

### Sprint 5 — Supabase y datos

```txt
Limpia Supabase, migraciones y seeds.

Mantén estructura útil, pero elimina o sustituye cualquier dato real por datos ficticios.
```

### Sprint 6 — Validación técnica

```txt
Ejecuta la validación completa del proyecto, corrige errores y deja documentado qué funciona y qué queda pendiente.
```

---

## 9. Criterio de decisión: qué mantener y qué eliminar

### Mantener

- Arquitectura modular.
- Host Next.js.
- Módulos React/Vite.
- Packages compartidos.
- Sistema de estilos si es reutilizable.
- Fórmulas financieras genéricas.
- Workflows técnicos.
- Sistema de documentación viva.
- Comandos Claude reutilizables.
- Templates de módulos.
- Buenas prácticas de Git.

### Eliminar o sustituir

- Nombres de sociedades reales.
- Personas reales.
- Proyectos reales.
- Bancos reales.
- Datos financieros reales.
- Prompts internos de reporte de Alsari.
- Reglas de negocio que solo apliquen al holding original.
- Comentarios que revelen decisiones privadas.
- Ejemplos con datos reales.

---

## 10. Recomendación final

No intentar resolverlo con un único prompt.

Lo correcto es tratarlo como una migración de producto:

1. Auditoría.
2. Rama nueva.
3. Sanitización.
4. Rebranding.
5. Documentación.
6. Configuración Claude.
7. Validación técnica.
8. Auditoría final.
9. PR revisable.

Una vez esté limpio, el repositorio puede convertirse en una plantilla muy potente: no solo una app financiera, sino una base replicable para crear sistemas operativos financieros internos con ayuda de Claude Code.

