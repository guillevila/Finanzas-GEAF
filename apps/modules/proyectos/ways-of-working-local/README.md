# Ways of Working — Locales del Módulo `proyectos`

> Reglas específicas de este módulo. **No pueden contradecir las globales.**

---

## 📚 Índice

| Nº | Archivo | Propósito |
|----|---------|-----------|
| — | (Sin archivos adicionales por ahora) | |

---

## Reglas específicas del módulo proyectos

### Join de datos
Los proyectos requieren unir `Project` y `FinancialProject` por ID mediante
`cleanProjects`. Si falta un `FinancialProject` para un `Project`, el proyecto
aparece con datos financieros en cero (no se omite). Mantener este comportamiento
defensivo para evitar proyectos invisibles.

### Fuente de datos
Todos los datos vienen de `GET /api/data` del CF Worker. No conectar directamente
a Supabase hasta que se decida la migración de datos.

### Recharts
Usar siempre colores semánticos: azul para capital expuesto/inversión, verde para
valoración cuando hay plusvalía, rojo cuando hay minusvalía. Mantener consistencia
con el módulo financiero (misma paleta Recharts).
