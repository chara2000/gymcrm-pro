export interface Product {
  id: string;
  gimnasio_id: string;
  nombre: string;
  descripcion?: string;
  sku?: string;
  categoria: string;
  precio_venta: number;
  precio_costo?: number;
  stock_actual: number;
  stock_minimo: number;
  unidad_medida: string;
  imagen_url?: string;
  creado_en: string;
  actualizado_en: string;
  deleted_at?: string;
}

export interface InventoryMovement {
  id: string;
  producto_id: string;
  tipo: 'entrada' | 'salida' | 'ajuste';
  cantidad: number;
  motivo?: string;
  registrado_por: string;
  creado_en: string;
}

export type CreateProductDTO = Omit<Product, 'id' | 'creado_en' | 'actualizado_en' | 'deleted_at'>;
