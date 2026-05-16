# Roadmap — Alsari Capital OS

> Declaración priorizada de intenciones.
> **No es un compromiso de fechas.** Es el orden actual en el que queremos avanzar.
> Guille marca prioridades; Claude propone detalles técnicos.

**Última revisión:** 2026-05-16 · Fase 1 completada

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

### Fase 2 — Backend real con Supabase

Objetivo: conectar los módulos a datos reales del holding (hasta ahora probablemente
mock o estáticos).

- [ ] Schema inicial en Supabase: `entidades`, `transacciones`, `proyectos`,
      `facturas`, `usuarios`
- [ ] RLS en todas las tablas (con tests de políticas)
- [ ] Migraciones SQL versionadas en `services/supabase/migrations/`
- [ ] Tipos TypeScript autogenerados desde Supabase
- [ ] Cliente Supabase compartido en `packages/supabase-client`
- [ ] Seed de datos (entidades reales: Pavier, Armia, Alsari Inversiones, …)
- [ ] Autenticación en el Host OS (Supabase Auth + MFA para admins)

**Resultado esperado:** los módulos leen y escriben en BD real, con permisos correctos.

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

### Fase 4 — Módulo Facturas completo

- [ ] CRUD de facturas emitidas y recibidas
- [ ] Conciliación bancaria (matching contra movimientos)
- [ ] Subida de PDFs con OCR (Edge Function)
- [ ] Estado de cobro/pago + alertas de vencimientos
- [ ] Exportación a contabilidad (CSV para Asesoría MM)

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
