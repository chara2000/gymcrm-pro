export const CATEGORIAS_GASTO = [
  { id: 'servicios', label: 'Servicios' },
  { id: 'nomina', label: 'Nómina' },
  { id: 'mantenimiento', label: 'Mantenimiento' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'insumos', label: 'Insumos' },
  { id: 'otros', label: 'Otros' },
] as const

export type CategoriaGastoId = (typeof CATEGORIAS_GASTO)[number]['id']

const SLUG_A_LABEL: Record<string, string> = Object.fromEntries(
  CATEGORIAS_GASTO.map((c) => [c.id, c.label])
)

/** Normaliza valores legacy en BD (ej. "Nómina", "Servicios") al slug interno. */
export function slugCategoria(valor: string | null | undefined): string {
  if (!valor) return 'otros'
  const n = valor
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
  if (n.includes('servicio')) return 'servicios'
  if (n.includes('nomina') || n.includes('nómina')) return 'nomina'
  if (n.includes('manten')) return 'mantenimiento'
  if (n.includes('market')) return 'marketing'
  if (n.includes('insumo')) return 'insumos'
  if (n === 'otro' || n === 'otros') return 'otros'
  return CATEGORIAS_GASTO.some((c) => c.id === n) ? n : 'otros'
}

export function etiquetaCategoria(valor: string | null | undefined): string {
  return SLUG_A_LABEL[slugCategoria(valor)] ?? valor ?? 'Otros'
}

export const METODOS_PAGO_GASTO = [
  { id: 'efectivo', label: 'Efectivo' },
  { id: 'transferencia', label: 'Transferencia' },
  { id: 'tarjeta', label: 'Tarjeta' },
] as const
