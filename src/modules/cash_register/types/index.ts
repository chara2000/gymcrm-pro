export type CashRegisterStatus = 'abierta' | 'cerrada';
export type MovementType = 'ingreso' | 'egreso';
export type PaymentMethod = 'efectivo' | 'tarjeta' | 'transferencia' | 'nequi' | 'daviplata' | 'qr';

export interface CashRegisterSession {
  id: string;
  gimnasio_id: string;
  abierta_por: string;
  monto_apertura: number;
  monto_cierre?: number;
  estado: CashRegisterStatus;
  fecha_apertura: string;
  fecha_cierre?: string;
  creado_en: string;
  actualizado_en: string;
  deleted_at?: string;
}

export interface CashMovement {
  id: string;
  caja_id: string;
  tipo: MovementType;
  monto: number;
  concepto: string;
  metodo_pago: PaymentMethod;
  referencia_id?: string; // ID de Pago, Gasto, etc.
  creado_en: string;
}

export interface OpenCashRegisterDTO {
  gimnasio_id: string;
  abierta_por: string;
  monto_apertura: number;
}

export interface CloseCashRegisterDTO {
  monto_cierre: number;
}
