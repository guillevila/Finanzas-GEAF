# Roadmap — Alsari Capital OS

> Declaración priorizada de intenciones.
> **No es un compromiso de fechas.** Es el orden actual en el que queremos avanzar.
> Guille marca prioridades; Claude propone detalles técnicos.

**Última revisión:** 2026-05-21 · Fase 4 completada — Módulo Contabilidad

---

## 🎯 Visión a 12 meses

Llegar a un **OS funcional con 3 módulos productivos** (financiero, facturas,
proyectos) que cubran la operativa diaria del holding, con un sistema de aprendizaje
maduro y deuda técnica mínima.

---

## 🛣️ Fases

### Fase 0 — Cimientos ✅ COMPLETADA

- [x] Estructura del monorepo
- [x] Ways of Working
- [x] Skills de Claude
- [x] CI/CD básico
- [x] Sistema de aprendizaje vivo
- [x] Documentación maestra inicial

---

### Fase 1 — Migración del código actual ✅ COMPLETADA (2026-05-16)

Objetivo: mover la app actual de Guille al nuevo monorepo, ya con la arquitectura
correcta.

**Plan de ejecución detallado:** `docs/decisiones/0002-plan-migracion-fase1.md`

#### Pasos de ejecución

- [x] **Paso 1** — `packages/utils`: `cn`, `parseCurrency`, `formatCurrency`, `formatPercent` ✅ 2026-05-15
- [x] **Paso 2** — `packages/types`: tipos del holding organizados por dominio ✅ 2026-05-15
- [x] **Paso 3** — `packages/ui`: `.glass-panel`, `.glass-header`, scrollbar, tokens ✅ 2026-05-15
- [x] **Paso 4** — `apps/host/`: shell Next.js (boot screen, sidebar OS, routing, Error Boundaries) ✅ 2026-05-15
- [x] **Paso 5** — `apps/modules/financiero/`: FinancialDashboard + 5 vistas ✅ 2026-05-16
- [x] **Paso 6** — `apps/modules/proyectos/`: dashboard + detalle por proyecto ✅ 2026-05-16
- [x] **Paso 7** — `apps/modules/facturas/`: lista + filtros + KPIs ✅ 2026-05-16
- [x] **Paso 8** — Verificación, type-check limpio, docs actualizados ✅ 2026-05-16

**Resultado:** la app actual vive en el monorepo con arquitectura correcta.
Los 3 módulos (financiero, proyectos, facturas) pasan type-check estricto e integran
en el Host OS vía `transpilePackages`. CF Worker sigue en `localhost:8787`
(sin cambios funcionales — Fase 1 era solo estructura).

---

### Fase 2 — Autenticación + reorganización + UX del Host ⚡ PARCIAL (2026-05-17)

Objetivo original: backend completo en Supabase. **Pivote estratégico:** Auth y
estructura sí; datos en Supabase se aplazan a Fase final. Los módulos siguen
consumiendo CF Worker + Google Sheets (que ya funciona).

#### Completado
- [x] Autenticación en el Host OS (Supabase Auth + middleware + route group `(app)`)
- [x] Login page Quiet Luxury con `signInWithPassword`
- [x] Reorganización de servicios al monorepo (`services/workers/cf-api/`,
      `services/python/`)
- [x] CF Worker como backend operativo (lee Google Sheets, gestiona facturas,
      Drive, IMAP/SMTP)
- [x] Home launcher en `/` con grid de módulos
- [x] Sidebar expandable con logo Alsari Capital
- [x] Governance docs por módulo (CLAUDE.md, README.md, ARQUITECTURA.md,
      CHANGELOG.md, ways-of-working-local/)
- [x] Limpieza estructural: `packages/config` y `supabase-client` con package.json,
      workspaces consistentes, npm lockfile eliminado, carpetas legacy aisladas
      en `IGNORE/`

#### Aplazado a Fase final (Fase N)
- [ ] Schema inicial en Supabase: `entidades`, `transacciones`, `proyectos`,
      `facturas`, `usuarios`
- [ ] RLS en todas las tablas (con tests de políticas)
- [ ] Migraciones SQL versionadas en `services/supabase/migrations/`
- [ ] Tipos TypeScript autogenerados desde Supabase
- [ ] Cliente Supabase compartido en `packages/supabase-client`
- [ ] Seed de datos (entidades reales: Pavier, Armia, Alsari Inversiones, …)
- [ ] MFA para admins

**Razón del aplazamiento:** priorizar funcionalidad nueva sobre migración de
infraestructura. El stack CF Worker + Sheets ya funciona; cambiar la capa de
datos antes de construir las herramientas reales sería trabajo desechable.

---

### Fase 3 — Módulo Financiero completo

Objetivo: dashboard financiero útil para el día a día.

- [ ] KPIs consolidados (EBITDA, Margen, Tesorería, Deuda)
- [ ] Vista por entidad (filtro por Pavier / Armia / Alsari Inv. / Rialsa / …)
- [ ] Cash flow mensual (gráfico)
- [ ] Préstamos intragrupo (tabla + alertas de vencimientos)
- [ ] Tracking del earn-out de Evariste S.A.S.
- [ ] Estado de fondos pignorados en Santander
- [ ] Reporte de Semana automatizable (export PDF/email)

---

### Fase 4 — Módulo Contabilidad ✅ COMPLETADA (2026-05-21)

> Reemplaza y supera el antiguo plan de "Módulo Facturas".
> El módulo `@alsari/contabilidad` cubre todo lo planeado en Fase 4 y más.

- [x] CRUD de facturas recibidas con OCR (Claude Vision via Edge Function)
- [x] Workflow de aprobación multi-paso (borrador_ocr → revision_javi → pendiente_pago → pagada)
- [x] Conciliación bancaria (Reconciliación borrador vs oficial)
- [x] Importación de extractos bancarios CSV (Santander, BBVA, CaixaBank, Caja Rural)
- [x] Motor de categorización automática con aprendizaje
- [x] Asientos contables automáticos con cuentas PGC
- [x] Diario Borrador (asientos generados vs importados desde gestoría)
- [x] 10 tablas en Supabase con RLS + Edge Function desplegada
- [x] Fusión de `@alsari/facturas` en `@alsari/contabilidad`

**Pendiente en iteraciones futuras:**
- [ ] Facturas emitidas (UI completa — tablas y API ya existentes)
- [ ] Importación de asientos oficiales desde A3/Sage/CSV (view Reconciliación preparada)
- [ ] Vinculación factura ↔ movimiento bancario (matching automático)
- [ ] Exportación CSV/PDF para gestoría
- [ ] Notificaciones email cuando una factura entra en `revision_javi`

---

### Fase 5 — Módulo Proyectos completo

- [ ] Tracking de cada proyecto inmobiliario (Las Mesas, Capellanía, Campanillas, …)
- [ ] Presupuesto vs real
- [ ] Hitos y vencimientos
- [ ] Documentación asociada (link a Google Drive)
- [ ] Stakeholders (FMC Legal, Proinco, bancos, …)
- [ ] Cálculos de TIR / VAN / ROI por proyecto

---

### Fase 6 — Ecosistema MCP y automatización

- [ ] MCP propio para consultar el OS desde Claude.ai
- [ ] Integración con Gmail (clasificación automática de facturas adjuntas)
- [ ] Integración con Google Drive (sincronización de documentos)
- [ ] Reportes automáticos semanales por email

---

### Fase 7 — Módulos futuros (backlog priorizable)

- [ ] **Tesorería** — Vista en tiempo real de saldos y previsiones.
- [ ] **Contratos** — Repositorio y alertas de vencimientos.
- [ ] **Socios** — Portal con Reporte de Semana y métricas clave.
- [ ] **CENS / Antifrágil** — Si requieren herramienta dedicada.

---

### Fase N — Migración de datos a Supabase (al final de todo)

Objetivo: sustituir CF Worker + Google Sheets como capa de datos por Supabase
nativo. Solo se aborda **cuando todos los módulos del OS están consolidados** y
las features están construidas. La idea es no rehacer la capa de datos a
mitad del camino.

- [ ] Schema completo en Supabase con todas las entidades del holding
- [ ] RLS en todas las tablas + tests de políticas
- [ ] Migraciones SQL versionadas
- [ ] Tipos TypeScript autogenerados
- [ ] `packages/supabase-client` operativo
- [ ] Seed de datos reales
- [ ] Adaptadores en cada módulo: dejan de consumir CF Worker, pasan a Supabase
- [ ] MFA para admins
- [ ] Decommission del CF Worker (o lo mantenemos solo para IMAP/Drive)

**Razón:** durante el desarrollo de Fases 3-7, los módulos siguen apuntando al
CF Worker. Esto permite iterar rápido sobre Sheets sin tener que mantener un
schema SQL en paralelo. La migración es trabajo mecánico al final.

---

## 🚧 Deuda técnica acumulada

> Cuando aparezca, se lista aquí con prioridad.

(Vacío todavía. Es buena señal.)

---

## 💡 Ideas a evaluar

- Notificaciones push para alertas críticas (vencimientos, alertas bancarias).
- Modo offline-first en el Host OS (PWA) para acceso desde móvil sin conexión.
- IA generativa para resumir hilos largos de email del holding.
- Conexión con la API de la AEAT para presentaciones automáticas (largo plazo).

---

## 🔄 Cómo se actualiza este roadmap

1. **Mensualmente** Guille revisa prioridades y mueve items entre fases.
2. **En cada fase completada**, Claude mueve los items a `CHANGELOG.md` y limpia
   esta lista.
3. **Nuevas ideas** van al final, sección "Ideas a evaluar", hasta que se priorizan.
