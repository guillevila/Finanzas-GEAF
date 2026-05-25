export type PresupuestoEstado = 'borrador' | 'activo' | 'cerrado';
export type PresupuestoTipo   = 'obra' | 'explotacion' | 'capex' | 'corporativo' | 'tesoreria';
export type PagoEstado        = 'pendiente' | 'pagado' | 'cancelado';
export type PagoTipoFlujo     = 'gasto' | 'ingreso';

export type Presupuesto = {
  id: string;
  nombre: string;
  tipo: PresupuestoTipo;
  proyecto_id_ref: string | null;
  proyecto_nombre: string | null;
  sociedad_id_ref: string | null;
  estado: PresupuestoEstado;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  notas: string | null;
  created_at: string;
  updated_at: string;
  // Calculados en cliente
  importe_total?: number;
  importe_pagado?: number;
};

export type PresupuestoCapitulo = {
  id: string;
  presupuesto_id: string;
  nombre: string;
  orden: number;
  created_at: string;
  partidas?: PresupuestoPartida[];
};

export type PresupuestoPartida = {
  id: string;
  presupuesto_id: string;
  capitulo_id: string;
  codigo: string | null;
  descripcion: string;
  importe_presupuestado: number;
  tipo_iva: PagoTipoIva;
  proveedor_esperado: string | null;
  notas: string | null;
  created_at: string;
  updated_at: string;
  pagos?: PresupuestoPago[];
};

export type PagoTipoIva = 0 | 4 | 10 | 21;

export type PresupuestoPago = {
  id: string;
  presupuesto_id: string;
  partida_id: string;
  descripcion: string | null;
  importe: number;
  tipo_iva: PagoTipoIva;
  fecha_prevista: string;
  fecha_real_pago: string | null;
  estado: PagoEstado;
  tipo_flujo: PagoTipoFlujo;
  factura_recibida_id: string | null;
  notas: string | null;
  created_at: string;
  partida_descripcion?: string;
  presupuesto_nombre?: string;
  proyecto_nombre?: string;
  sociedad_id_ref?: string | null;
};

// ── Módulo Proyectos ──────────────────────────────────────────

export type ProyectoEstadoKanban = 'activo' | 'pausado' | 'cerrado';
export type TareaColumna  = 'backlog' | 'todo' | 'doing' | 'on_hold' | 'done';
export type TareaCategoria = 'general' | 'obra' | 'legal' | 'financiero';
export type KRUnidad      = 'porcentaje' | 'euros' | 'numero' | 'fecha' | 'booleano';
export type ObjetivoEstado = 'activo' | 'completado' | 'cancelado';

export type ProyectoObjetivo = {
  id: string;
  proyecto_id: string;
  titulo: string;
  descripcion: string | null;
  fecha_objetivo: string | null;
  estado: ObjetivoEstado;
  orden: number;
  created_at: string;
  krs?: ProyectoKR[];
};

export type ProyectoKR = {
  id: string;
  objetivo_id: string;
  proyecto_id: string;
  titulo: string;
  unidad: KRUnidad;
  valor_objetivo: number | null;
  valor_actual: number;
  completado: boolean;
  orden: number;
  created_at: string;
  updated_at: string;
};

export type ProyectoTarea = {
  id: string;
  proyecto_id: string;
  titulo: string;
  descripcion: string | null;
  columna: TareaColumna;
  categoria: TareaCategoria;
  fecha_limite: string | null;
  orden: number;
  created_at: string;
  updated_at: string;
};
