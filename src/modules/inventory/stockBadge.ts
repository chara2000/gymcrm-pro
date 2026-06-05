import { cn } from '@/lib/utils'

/** Badge de unidades en stock (tabla inventario y tarjetas POS). */
export function clasesBadgeStock(stockActual: number, stockMinimo: number, absolute = false) {
  const agotado = stockActual <= 0
  const bajo = stockActual > 0 && stockActual <= stockMinimo

  return cn(
    'px-2.5 py-1 rounded-lg text-[9px] font-black uppercase',
    absolute && 'absolute top-2 right-2',
    agotado
      ? 'bg-red-500/15 text-red-400 border border-red-500/25'
      : bajo
        ? 'bg-amber-500/15 text-amber-300 border border-amber-500/25'
        : 'bg-brand-terciario/10 text-brand-terciario border border-brand-terciario/20'
  )
}
