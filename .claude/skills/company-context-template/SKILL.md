---
name: company-context-template
description: Contexto corporativo de TU empresa (plantilla). Entidades del grupo, proyectos, contactos clave y operativa. Cárgalo cuando trabajes en cualquier feature que toque datos del negocio. Sustituye los datos DEMO por los reales de tu empresa.
---

# Contexto Corporativo — PLANTILLA (datos DEMO)

> ⚠️ **Esto es una plantilla.** Todos los nombres, sociedades, proyectos y contactos
> de abajo son **ficticios** (datos "Demo"). Sustitúyelos por los de tu empresa para
> que Claude tome decisiones técnicas alineadas con tu negocio sin preguntarte lo básico.
>
> **Privacidad:** este archivo se versiona en Git. No pongas aquí secretos (claves,
> IBANs, importes sensibles). Si el repo va a ser público, mantén los datos genéricos.

---

## 🏢 Estructura del grupo (ejemplo Demo)

Estructura de ejemplo: 2 socios personas físicas que participan en 2 holdings, y estos
en varias sociedades operativas. Adáptala a tu caso (puede ser 1 sola sociedad).

### Socios (personas físicas)
- **Socio 1** — Participa en el grupo vía *Matriz A, S.L.*
- **Socio 2** — Participa en el grupo vía *Matriz B, S.L.*

### Holdings / matrices
- **Matriz A, S.L.** — Holding del Socio 1.
- **Matriz B, S.L.** — Holding del Socio 2.

### Sociedades operativas
- **Empresa Demo Holding, S.L.** — Sociedad cabecera de inversiones (50% Matriz A / 50% Matriz B).
- **Sociedad Demo 1, S.L.** — Filial operativa.
- **Sociedad Demo 2, S.L.** — Filial operativa.

---

## 🏗️ Proyectos / activos (ejemplo Demo)

| Proyecto / Activo | Sociedad tenedora | Estado | Notas |
|-------------------|-------------------|--------|-------|
| **Proyecto Demo 1** | Empresa Demo Holding | Activo | Activo de ejemplo |
| **Proyecto Demo 2** | Sociedad Demo 1 | Activo | Promoción de ejemplo |

---

## 👥 Contactos clave (ejemplo Demo)

### Internos (toma de decisiones)
| Persona | Rol |
|---------|-----|
| **El propietario** | Dirección / interlocutor de Claude |
| **Socio 1** | Socio (vía Matriz A) |
| **Socio 2** | Socio (vía Matriz B) |

### Externos (proveedores de servicios)
| Entidad | Función |
|---------|---------|
| **Asesor Demo** | Asesoría legal / fiscal |
| **Banco Demo** | Banca |
| **Gestoría Demo** | Contabilidad externa |

---

## 💼 Particularidades financieras (rellénalas)

Documenta aquí cosas que Claude debe tener presentes: earn-outs, préstamos intragrupo,
garantías, vencimientos relevantes… **sin importes ni datos sensibles** si el repo es
compartido. Ejemplos genéricos:

1. **Préstamos intragrupo** — pueden existir entre las sociedades; requieren tracking
   para no descuadrar la consolidación.
2. **Vencimientos relevantes** — seguros, impuestos, devoluciones de garantías, etc.

---

## 🌍 Idioma y locale

- **Idioma de UI y comunicación:** Español (es-ES) por defecto.
- **Locale numérico:** `es-ES` → miles con punto (`1.234.567`), decimales con coma
  (`1.234,56`), moneda `1.234,56 €` (€ al final con espacio).
- **Fechas:** `DD/MM/YYYY` en UI; `YYYY-MM-DD` en BD y código.
- **Zona horaria:** Europe/Madrid (ajústala a la tuya).

---

## 🔐 Sensibilidad de datos

| Tipo de dato | Sensibilidad | Reglas |
|--------------|-------------|--------|
| CIFs, IBANs, importes | Alta | RLS obligatorio, sin logs |
| Contactos personales | Media | RLS, no exposición pública |
| Estructura societaria | Media | Solo admins |

---

## 🧭 Cómo usar este contexto

- **Módulo financiero:** trata las entidades como contexto multientidad; filtra por `entity_id`/`sociedad_id`.
- **Módulo de contabilidad:** emisoras/receptoras son las sociedades del grupo + externas.
- **Módulo de proyectos/presupuestos:** los proyectos listados son el seed inicial.
- **Cualquier reporte:** asume que puede enviarse a terceros; protege datos sensibles.

---

## 🔄 Cómo personalizar este skill

1. Sustituye las tablas de arriba por las entidades, proyectos y contactos reales de tu empresa.
2. Renombra el título y la `description` del frontmatter si quieres.
3. Mantén el archivo conciso (< 500 líneas); si crece, divídelo en sub-archivos.
4. Commit: `docs(claude-skill): personalizar company-context-template con datos de mi empresa`.
