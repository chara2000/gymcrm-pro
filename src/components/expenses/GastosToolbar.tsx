'use client'

import { Search, SlidersHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CATEGORIAS_GASTO } from '@/modules/expenses/constants'

const CATEGORIAS_FILTRO = [{ id: 'todos', label: 'Todos' }, ...CATEGORIAS_GASTO]

type GastosToolbarProps = {
  busqueda: string
  onBusqueda: (v: string) => void
  categoria: string
  onCategoria: (v: string) => void
  onFiltrosAvanzados: () => void
  filtrosActivos?: number
}

export function GastosToolbar({
  busqueda,
  onBusqueda,
  categoria,
  onCategoria,
  onFiltrosAvanzados,
  filtrosActivos = 0,
}: GastosToolbarProps) {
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
          placeholder="Buscar por concepto, categoría o método..."
          className="w-full h-12 md:h-13 pl-12 pr-4 rounded-2xl bg-black/30 border border-white/10 text-white text-xs font-bold tracking-wide placeholder:text-white/20 placeholder:uppercase focus:border-peligro/40 focus:outline-none transition-colors"
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.06] w-full sm:w-auto max-h-32 overflow-y-auto scrollbar-thin scrollbar-thumb-peligro/30">
          {CATEGORIAS_FILTRO.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onCategoria(c.id)}
              className={cn(
                'px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap',
                categoria === c.id
                  ? 'bg-peligro text-white shadow-[0_4px_20px_rgba(255,61,87,0.25)]'
                  : 'text-white/35 hover:text-white hover:bg-white/5'
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onFiltrosAvanzados}
          className="h-11 px-5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:border-peligro/25 text-[10px] font-black uppercase tracking-widest text-white/70 hover:text-white flex items-center justify-center gap-2 shrink-0 w-full sm:w-auto transition-all"
        >
          <SlidersHorizontal size={16} className="text-peligro" />
          Filtros avanzados
          {filtrosActivos > 0 && (
            <span className="min-w-[18px] h-[18px] px-1 rounded-md bg-peligro text-white text-[8px] font-black flex items-center justify-center">
              {filtrosActivos}
            </span>
          )}
        </button>
      </div>
    </div>
  )
}
