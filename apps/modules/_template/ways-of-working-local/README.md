# Ways of Working — Locales del Módulo `[NOMBRE]`

> Reglas específicas de este módulo. **No pueden contradecir las globales.**
> Si necesitas contradecir una global, abre un PR para discutirlo y, si procede,
> modifica la global.

---

## 📚 Índice

| Nº | Archivo | Propósito |
|----|---------|-----------|
| 01 | (Pendiente) | Modelo de datos del módulo |
| 02 | (Pendiente) | Reglas de negocio específicas |

---

## 🧭 Cuándo añadir reglas locales

✅ SÍ:
- Reglas de cálculo financiero particulares (ej. cómo se calcula el yield específico
  para Alsari).
- Convenciones de naming de entidades (ej. todas las tablas del módulo financiero
  llevan prefijo `fin_`).
- Particularidades de UI del módulo (ej. este módulo usa una visualización de gráficos
  específica con configuración estándar).

❌ NO:
- Reglas que aplican a todo el OS → van al global.
- Justificaciones de decisiones técnicas → van a un ADR.
