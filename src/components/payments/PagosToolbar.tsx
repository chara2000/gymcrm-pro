'use client'

import { Search, Filter, SlidersHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'

const ESTADOS = [
  { id: 'todos', label: 'Todos' },
  { id: 'completado', label: 'Completado' },
  { id: 'pendiente', label: 'Pendiente' },
  { id: 'reembolsado', label: 'Reembolsado' },
] as const

type PagosToolbarProps = {
  busqueda: string
  onBusqueda: (v: string) => void
  estado: string
  onEstado: (v: string) => void
  onFiltrosAvanzados: () => void
  filtrosActivos?: number
}

export function PagosToolbar({
  busqueda,
  onBusqueda,
  estado,
  onEstado,
  onFiltrosAvanzados,
  filtrosActivos = 0,
}: PagosToolbarProps) {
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
          placeholder="Buscar por miembro, referencia o factura..."
          className="w-full h-12 md:h-13 pl-12 pr-4 rounded-2xl bg-black/30 border border-white/10 text-white text-xs font-bold tracking-wide placeholder:text-white/20 placeholder:uppercase focus:border-brand-primario/40 focus:outline-none transition-colors"
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.06] w-full sm:w-auto">
          {ESTADOS.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => onEstado(e.id)}
              className={cn(
                'px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap',
                estado === e.id
                  ? 'bg-brand-primario text-black shadow-[0_4px_20px_rgba(193,244,41,0.25)]'
                  : 'text-white/35 hover:text-white hover:bg-white/5'
              )}
            >
              {e.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onFiltrosAvanzados}
          className="h-11 px-5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:border-brand-primario/25 text-[10px] font-black uppercase tracking-widest text-white/70 hover:text-white flex items-center justify-center gap-2 shrink-0 w-full sm:w-auto transition-all"
        >
          <SlidersHorizontal size={16} className="text-brand-terciario" />
          Filtros avanzados
          {filtrosActivos > 0 && (
            <span className="min-w-[18px] h-[18px] px-1 rounded-md bg-brand-primario text-black text-[8px] font-black flex items-center justify-center">
              {filtrosActivos}
            </span>
          )}
        </button>
      </div>
    </div>
  )
}
