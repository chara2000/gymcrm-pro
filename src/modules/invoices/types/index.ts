export interface Invoice {
  id: string;
  gimnasio_id: string;
  pago_id: string;
  numero_factura: string;
  cliente_nombre: string;
  cliente_documento: string;
  monto_subtotal: number;
  monto_impuestos: number;
  monto_total: number;
  estado: 'emitida' | 'anulada';
  pdf_url?: string;
  creado_en: string;
  pagado_en?: string;
  metodo?: string;
  plan_nombre?: string;
  miembro_id?: string;
  referencia?: string;
  /** Registro persistido en tabla facturas vs derivado solo de pagos */
  origen: 'factura' | 'pago';
  deleted_at?: string;
}

export interface FacturasMetricas {
  totalEmitidas: number;
  totalAnuladas: number;
  montoMes: number;
  montoTotal: number;
  pendientesSync: number;
}

export interface CreateInvoiceDTO {
  gimnasio_id: string;
  pago_id: string;
  numero_factura: string;
  cliente_nombre: string;
  cliente_documento: string;
  monto_total: number;
  estado: 'emitida' | 'anulada';
  pdf_url?: string;
}
