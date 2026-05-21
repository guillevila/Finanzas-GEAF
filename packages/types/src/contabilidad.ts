// Tipos para el módulo de contabilidad: movimientos bancarios, facturas, asientos, reconciliación.

export type BancoOrigen = 'santander' | 'bbva' | 'caixabank' | 'caja_rural' | 'otro';

export type CategoriaMovimiento =
  | 'intragrupo_entrada'
  | 'intragrupo_salida'
  | 'fiscal'
  | 'rentas_cobradas'
  | 'cobros_operacion_inmobiliaria'
  | 'gastos_inmobiliarios'
  | 'notaria_legal'
  | 'proveedores'
  | 'personal'
  | 'bancarios'
  | 'dividendos'
  | 'rendimientos_financieros'
  | 'devoluciones'
  | 'extraordinario';

export type MovimientoBancario = {
  id: string;
  sociedad_id_ref: string;
  iban: string;
  banco: BancoOrigen;
  fecha: string;                // ISO date
  fecha_valor: string | null;
  concepto: string;
  concepto_normalizado: string | null;
  importe: number;              // negativo = salida, positivo = entrada
  saldo: number | null;
  categoria: CategoriaMovimiento | null;
  subcategoria: string | null;
  es_intragrupo: boolean;
  entidad_contraparte: string | null;
  proyecto_id_ref: string | null;
  factura_recibida_id: string | null;
  asiento_borrador_id: string | null;
  revisado: boolean;
  notas: string | null;
  fuente: string;
  importado_at: string;
  created_at: string;
};

export type LineaFactura = {
  descripcion: string;
  cantidad: number;
  precio_unitario: number;
  tipo_iva: number;
  subtotal: number;
};

// Workflow: validacion → revision? → pago → pagada
//           any estado → rechazada (con motivo obligatorio)
export type EstadoFacturaRecibida =
  | 'validacion'   // procesada por OCR, pendiente de dar visto bueno
  | 'revision'     // en revisión (importe > umbral)
  | 'pago'         // aprobada, pendiente de pago
  | 'pagada'       // pagada
  | 'rechazada';   // rechazada con motivo obligatorio

// Confianza OCR por campo (0–1). Ausente = sin dato OCR.
export type OcrConfianza = Partial<Record<
  | 'proveedor_nombre' | 'proveedor_nif' | 'numero_factura'
  | 'fecha_factura' | 'fecha_vencimiento'
  | 'base_imponible' | 'tipo_iva' | 'cuota_iva'
  | 'retencion_pct' | 'retencion_importe' | 'total' | 'concepto',
  number
>>;

export type RolAprobacion = 'guille' | 'javi' | 'alicia';

export type ConfiguracionContabilidad = {
  id: string;
  umbral_aprobacion_javi: number;
  email_guille: string;
  email_javi: string;
  email_alicia: string;
  updated_at: string;
};

export type FacturaRecibida = {
  id: string;
  sociedad_id_ref: string;
  numero_factura: string | null;
  proveedor_nombre: string;
  proveedor_nif: string | null;
  fecha_factura: string;
  fecha_vencimiento: string | null;
  base_imponible: number;
  tipo_iva: number;
  cuota_iva: number;
  retencion_pct: number;
  retencion_importe: number;
  total: number;
  total_a_pagar: number;
  concepto: string | null;
  categoria: string | null;
  subcategoria: string | null;
  proyecto_id_ref: string | null;
  estado: EstadoFacturaRecibida;
  movimiento_id: string | null;
  cuenta_gasto: string | null;
  motivo_rechazo: string | null;
  paso_rechazo: string | null;
  ocr_raw: Record<string, unknown> | null;
  ocr_confianza: OcrConfianza | null;
  archivo_url: string | null;
  notas: string | null;
  created_at: string;
  updated_at: string;
};

export type EstadoFacturaEmitida = 'borrador' | 'emitida' | 'cobrada' | 'vencida' | 'anulada';

export type FacturaEmitida = {
  id: string;
  sociedad_id_ref: string;
  numero_factura: string;
  serie: string;
  cliente_nombre: string;
  cliente_nif: string | null;
  cliente_direccion: string | null;
  fecha_factura: string;
  fecha_vencimiento: string | null;
  lineas: LineaFactura[];
  base_imponible: number;
  tipo_iva: number;
  cuota_iva: number;
  retencion_pct: number;
  retencion_importe: number;
  total: number;
  total_a_cobrar: number;
  estado: EstadoFacturaEmitida;
  movimiento_id: string | null;
  notas: string | null;
  created_at: string;
  updated_at: string;
};

export type LineaAsiento = {
  cuenta_codigo: string;
  cuenta_descripcion: string;
  debe: number;
  haber: number;
};

export type EstadoAsientoBorrador = 'borrador' | 'confirmado' | 'rechazado';

export type AsientoBorrador = {
  id: string;
  sociedad_id_ref: string;
  fecha: string;
  numero: string | null;
  concepto: string;
  lineas: LineaAsiento[];
  total_debe: number;
  total_haber: number;
  estado: EstadoAsientoBorrador;
  movimiento_id: string | null;
  factura_recibida_id: string | null;
  factura_emitida_id: string | null;
  created_at: string;
  updated_at: string;
};

export type FuenteAsientoOficial = 'a3' | 'sage' | 'holded' | 'contasol' | 'csv' | 'manual';
export type EstadoReconciliacion = 'pendiente' | 'coincide' | 'diferencia' | 'sin_borrador';

export type AsientoOficial = {
  id: string;
  sociedad_id_ref: string;
  fecha: string;
  numero_oficial: string | null;
  concepto: string;
  lineas: LineaAsiento[];
  total_debe: number;
  total_haber: number;
  fuente: FuenteAsientoOficial;
  asiento_borrador_id: string | null;
  estado_reconciliacion: EstadoReconciliacion;
  created_at: string;
};

export type PlanCuenta = {
  id: string;
  sociedad_id_ref: string;
  codigo: string;
  descripcion: string;
  tipo: 'activo' | 'pasivo' | 'patrimonio' | 'ingreso' | 'gasto' | 'resultado';
  padre_codigo: string | null;
  nivel: number;
  activa: boolean;
  created_at: string;
};

export type ReglaCategorizacion = {
  id: string;
  patron: string;
  campo: 'concepto' | 'contraparte' | 'banco';
  es_regex: boolean;
  categoria: CategoriaMovimiento;
  subcategoria: string | null;
  es_intragrupo: boolean;
  prioridad: number;
  fuente: 'sistema' | 'usuario' | 'aprendizaje';
  confirmaciones: number;
  activa: boolean;
  created_at: string;
};

export type TipoReconciliacion =
  | 'coincide'
  | 'diferencia_importe'
  | 'diferencia_cuenta'
  | 'diferencia_fecha'
  | 'sin_borrador'
  | 'sin_oficial';

export type ReconciliacionItem = {
  id: string;
  sociedad_id_ref: string;
  periodo: string;
  asiento_oficial_id: string | null;
  asiento_borrador_id: string | null;
  tipo: TipoReconciliacion;
  score_similitud: number | null;
  diferencias: Record<string, unknown> | null;
  resuelto: boolean;
  resolucion_notas: string | null;
  created_at: string;
};

// ── DTOs para importación CSV ──────────────────────────────────────────────────

export type MovimientoCsvRaw = {
  fecha: string;
  fecha_valor?: string;
  concepto: string;
  importe: number;
  saldo?: number;
};

export type ResultadoImportacion = {
  total: number;
  importados: number;
  duplicados: number;
  errores: number;
  movimientos: MovimientoBancario[];
};
