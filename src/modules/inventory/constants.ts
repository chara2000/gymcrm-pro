export const CATEGORIAS_PRODUCTO = [
  'Bebidas',
  'Nutrición',
  'Suplementos',
  'Ropa',
  'Accesorios',
] as const

export type CategoriaProducto = (typeof CATEGORIAS_PRODUCTO)[number]

export type FiltroStock = 'todos' | 'en_stock' | 'bajo_stock' | 'agotado'

export type FiltrosInventario = {
  categoria: string
  stock: FiltroStock
  busqueda?: string
}
