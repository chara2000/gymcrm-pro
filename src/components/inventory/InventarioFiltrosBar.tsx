'use client'

import { Search, SlidersHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'

type InventarioFiltrosBarProps = {
  busqueda: string
  onBusqueda: (v: string) => void
  categorias: string[]
  categoriaActiva: string
  onCategoria: (v: string) => void
  onFiltrosAvanzados?: () => void
  filtrosActivos?: number
}

export function InventarioFiltrosBar({
  busqueda,
  onBusqueda,
  categorias,
  categoriaActiva,
  onCategoria,
  onFiltrosAvanzados,
  filtrosActivos = 0,
}: InventarioFiltrosBarProps) {
  return (
    <div className="rounded-[28px] border border-white/[0.06] bg-white/[0.02] backdrop-blur-xl p-4 md:p-5 space-y-4">
      <div className="relative w-full">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-white/25 pointer-events-none"
          size={18}
        />
        <input
          value={busqueda}
          onChange={(e) => onBusqueda(e.target.value)}
          placeholder="Buscar producto por nombre, SKU o categoría..."
          className="w-full h-12 md:h-13 pl-12 pr-4 rounded-2xl bg-black/30 border border-white/10 text-white text-xs font-bold tracking-wide placeholder:text-white/20 placeholder:uppercase focus:border-brand-terciario/40 focus:outline-none transition-colors"
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.06] w-full sm:w-auto overflow-x-auto no-scrollbar">
          {categorias.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoria(cat)}
              className={cn(
                'px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap shrink-0',
                categoriaActiva === cat
                  ? 'bg-brand-terciario text-black shadow-[0_4px_20px_rgba(45,212,191,0.25)]'
                  : 'text-white/35 hover:text-white hover:bg-white/5'
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {onFiltrosAvanzados && (
          <button
            type="button"
            onClick={onFiltrosAvanzados}
            className="h-11 px-5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:border-brand-terciario/25 text-[10px] font-black uppercase tracking-widest text-white/70 hover:text-white flex items-center justify-center gap-2 shrink-0 w-full sm:w-auto transition-all"
          >
            <SlidersHorizontal size={16} className="text-brand-terciario" />
            Filtros avanzados
            {filtrosActivos > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-md bg-brand-terciario text-black text-[8px] font-black flex items-center justify-center">
                {filtrosActivos}
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  )
}
