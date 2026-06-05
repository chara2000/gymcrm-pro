'use client'

import { cn, formatearMoneda } from '@/lib/utils'
import { clasesBadgeStock } from '@/modules/inventory/stockBadge'
import { ProductoAccionesMenu } from '@/components/inventory/ProductoAccionesMenu'
import type { Producto } from '@/modules/inventory/services/inventoryService'

const FILAS_VISIBLES = 10
const ALTURA_FILA_PX = 56
const MAX_SCROLL_PX = FILAS_VISIBLES * ALTURA_FILA_PX

const COLGROUP = (
  <colgroup>
    <col style={{ width: '40%' }} />
    <col style={{ width: '28%' }} />
    <col style={{ width: '11%' }} />
    <col style={{ width: '14%' }} />
    <col style={{ width: '7%' }} />
  </colgroup>
)

const TH =
  'px-6 py-4 text-[9px] font-black uppercase tracking-widest text-white/35 align-middle'

type InventarioTablaProductosProps = {
  productos: Producto[]
  isLoading: boolean
  onNuevo: () => void
  onEditar: (p: Producto) => void
  onAjustar: (p: Producto) => void
  onEliminar: (p: Producto) => void
}

export function InventarioTablaProductos({
  productos,
  isLoading,
  onNuevo,
  onEditar,
  onAjustar,
  onEliminar,
}: InventarioTablaProductosProps) {
  const total = productos.length
  const hayMas = total > FILAS_VISIBLES

  return (
    <div className="rounded-[28px] overflow-hidden border border-white/[0.06] bg-white/[0.02] backdrop-blur-xl">
      <div
        className="h-1 w-full bg-gradient-to-r from-brand-terciario/30 via-brand-terciario to-brand-terciario/30 shadow-[0_0_24px_rgba(45,212,191,0.25)]"
        aria-hidden
      />

      <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-white/[0.06] bg-white/[0.03]">
        <p className="text-[10px] font-black uppercase tracking-widest text-brand-terciario">
          Catálogo de productos
        </p>
        {!isLoading && hayMas && (
          <p className="text-[9px] font-black uppercase tracking-widest text-white/35 shrink-0">
            Scroll para ver más
          </p>
        )}
      </div>

      <div className="overflow-x-auto border-b border-white/[0.06] bg-white/[0.04]">
        <table className="w-full table-fixed border-collapse min-w-[720px]">
          {COLGROUP}
          <thead>
            <tr>
              <th className={cn(TH, 'text-left')}>Producto</th>
              <th className={cn(TH, 'text-left')}>SKU / Categoría</th>
              <th className={cn(TH, 'text-center')}>Stock</th>
              <th className={cn(TH, 'text-right')}>Precio venta</th>
              <th className={cn(TH, 'text-center w-12')}>
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
        </table>
      </div>

      <div
        className={cn(
          'overflow-y-auto overflow-x-auto overscroll-contain',
          'scrollbar-thin scrollbar-thumb-brand-terciario/50 scrollbar-track-transparent hover:scrollbar-thumb-brand-terciario/70'
        )}
        style={{ maxHeight: MAX_SCROLL_PX }}
      >
        <table className="w-full table-fixed border-collapse min-w-[720px]">
          {COLGROUP}
          <tbody className="divide-y divide-white/[0.04]">
            {isLoading ? (
              Array(FILAS_VISIBLES)
                .fill(0)
                .map((_, i) => (
                  <tr key={i} style={{ height: ALTURA_FILA_PX }}>
                    {Array(5)
                      .fill(0)
                      .map((_, j) => (
                        <td key={j} className="px-6 py-4">
                          <div className="h-4 bg-white/5 rounded-lg animate-pulse w-3/4" />
                        </td>
                      ))}
                  </tr>
                ))
            ) : total === 0 ? (
              <tr>
                <td colSpan={5} className="py-20 text-center">
                  <p className="text-xs font-black uppercase tracking-widest text-white/30 mb-4">
                    No hay productos
                  </p>
                  <button
                    type="button"
                    onClick={onNuevo}
                    className="h-10 px-5 rounded-xl bg-brand-terciario/10 text-brand-terciario text-[10px] font-black uppercase border border-brand-terciario/25 hover:bg-brand-terciario/20 transition-colors"
                  >
                    Crear primer producto
                  </button>
                </td>
              </tr>
            ) : (
              productos.map((p) => (
                <tr
                  key={p.id}
                  className="group hover:bg-white/[0.03] transition-colors"
                  style={{ height: ALTURA_FILA_PX }}
                >
                  <td className="px-6 py-4 align-middle min-w-0">
                    <span
                      className="block truncate text-sm font-bold text-white leading-snug group-hover:text-brand-terciario transition-colors"
                      title={p.nombre}
                    >
                      {p.nombre}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle min-w-0">
                    <p
                      className="text-[10px] font-mono text-white/30 truncate leading-tight"
                      title={p.sku || undefined}
                    >
                      {p.sku || '—'}
                    </p>
                    <p className="text-[9px] font-black uppercase text-brand-terciario/80 truncate mt-0.5">
                      {p.categoria || 'Sin categoría'}
                    </p>
                  </td>
                  <td className="px-6 py-4 align-middle text-center">
                    <span
                      className={cn(
                        clasesBadgeStock(p.stock_actual, p.stock_minimo),
                        'inline-block whitespace-nowrap'
                      )}
                    >
                      {p.stock_actual} uds
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle text-right whitespace-nowrap">
                    <span className="text-sm font-black italic text-white tabular-nums">
                      {formatearMoneda(p.precio_venta)}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <div className="flex justify-center">
                      <ProductoAccionesMenu
                        producto={p}
                        onEditar={onEditar}
                        onAjustar={onAjustar}
                        onEliminar={onEliminar}
                      />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!isLoading && hayMas && total > 0 && (
        <div className="px-5 py-2 border-t border-white/[0.04] bg-white/[0.02] text-[9px] font-black uppercase tracking-widest text-white/25 text-center">
          Desplázate para ver más productos · {total} en total
        </div>
      )}
    </div>
  )
}
