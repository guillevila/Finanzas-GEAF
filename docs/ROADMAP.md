# Roadmap (sugerido)

Orden recomendado al adoptar la plantilla. Adáptalo a tu caso.

## 1. Puesta en marcha
- [ ] Instalar y arrancar en local ([01-INSTALACION](01-INSTALACION.md)).
- [ ] Crear proyecto Supabase y aplicar migraciones ([03-CONFIGURACION-SUPABASE](03-CONFIGURACION-SUPABASE.md)).
- [ ] Renombrar marca y configurar tu empresa ([02-CONFIGURACION-EMPRESA](02-CONFIGURACION-EMPRESA.md)).

## 2. Datos y módulos
- [ ] Cargar tus sociedades, proyectos y cuentas.
- [ ] Activar/ajustar los módulos que uses; retirar los que no.
- [ ] Sustituir el contexto de Claude (`company-context-template`).

## 3. Operación
- [ ] Definir roles y permisos (RLS).
- [ ] Configurar despliegue ([06-DESPLIEGUE](06-DESPLIEGUE.md)).
- [ ] Establecer rutina de mantenimiento y backups ([08-MANTENIMIENTO](08-MANTENIMIENTO.md)).

## Ideas futuras
- Generalizar la consolidación a N socios/matrices.
- Nuevos módulos a partir de `apps/modules/_template`.
