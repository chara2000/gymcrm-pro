import type { CategoriaGastoId } from '../constants';

export interface Expense {
  id: string;
  gimnasio_id: string;
  categoria: string;
  descripcion?: string | null;
  monto: number;
  fecha: string;
  registrado_por?: string | null;
  metodo_pago: string;
  creado_en: string;
  deleted_at?: string | null;
}

export interface CreateExpenseDTO {
  gimnasio_id: string;
  categoria: CategoriaGastoId | string;
  descripcion?: string | null;
  monto: number;
  fecha: string;
  metodo_pago: string;
  registrado_por?: string | null;
  created_by?: string | null;
}

export interface GastosMetricas {
  totalMes: number;
  totalHistorico: number;
  cantidadMes: number;
  topCategorias: [
    { categoria: string; monto: number },
    { categoria: string; monto: number },
    { categoria: string; monto: number },
  ];
}
