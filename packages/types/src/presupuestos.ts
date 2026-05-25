// Tipos para el módulo de presupuestos y control de tesorería forward.

export type PresupuestoEstado = 'borrador' | 'activo' | 'cerrado';
export type PresupuestoTipo   = 'obra' | 'explotacion' | 'capex' | 'corporativo' | 'tesoreria';
export type PagoEstado        = 'pendiente' | 'pagado' | 'cancelado';
export type PagoTipoFlujo     = 'gasto' | 'ingreso';

export type Presupuesto = {
  id: string;
  nombre: string;
  tipo: PresupuestoTipo;
  proyecto_nombre: string | null;
  sociedad_id_ref: string | null;
  estado: PresupuestoEstado;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  notas: string | null;
  created_at: string;
  updated_at: string;
  // Calculados en cliente (agregados de partidas y pagos)
  importe_total?: number;
  importe_pagado?: number;
};

export type PresupuestoCapitulo = {
  id: string;
  presupuesto_id: string;
  nombre: string;
  orden: number;
  created_at: string;
  // Join
  partidas?: PresupuestoPartida[];
};

export type PresupuestoPartida = {
  id: string;
  presupuesto_id: string;
  capitulo_id: string;
  codigo: string | null;
  descripcion: string;
  importe_presupuestado: number;
  proveedor_esperado: string | null;
  notas: string | null;
  created_at: string;
  updated_at: string;
  // Join
  pagos?: PresupuestoPago[];
};

export type PresupuestoPago = {
  id: string;
  presupuesto_id: string;
  partida_id: string;
  descripcion: string | null;
  importe: number;
  fecha_prevista: string;
  estado: PagoEstado;
  tipo_flujo: PagoTipoFlujo;
  factura_recibida_id: string | null;
  notas: string | null;
  created_at: string;
  // Join
  partida_descripcion?: string;
  presupuesto_nombre?: string;
  proyecto_nombre?: string;
  sociedad_id_ref?: string | null;
};
