'use client'

import { motion } from 'framer-motion'
import {
  Calendar,
  DollarSign,
  FileText,
  Trash2,
  TrendingDown,
  Banknote,
  CreditCard,
  ArrowUpRight,
} from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn, formatearMoneda } from '@/lib/utils'
import { etiquetaCategoria } from '@/modules/expenses/constants'
import type { Expense } from '@/modules/expenses/types'

const FILAS_VISIBLES = 10
const ALTURA_FILA_PX = 56
const MAX_SCROLL_PX = FILAS_VISIBLES * ALTURA_FILA_PX
const MIN_ANCHO_TABLA = 880

const COLGROUP = (
  <colgroup>
    <col style={{ width: '14%' }} />
    <col style={{ width: '14%' }} />
    <col style={{ width: '30%' }} />
    <col style={{ width: '16%' }} />
    <col style={{ width: '14%' }} />
    <col style={{ width: '12%' }} />
  </colgroup>
)

const TH =
  'py-3 px-4 text-[9px] font-black uppercase tracking-widest text-white/35 align-middle whitespace-nowrap'

const METODOS_ICONO: Record<string, typeof Banknote> = {
  efectivo: Banknote,
  tarjeta: CreditCard,
  transferencia: ArrowUpRight,
}

type GastosTablaProps = {
  gastos: Expense[]
  total: number
  isLoading: boolean
  onNuevo: () => void
  onVerDetalle: (g: Expense) => void
  onEliminar: (g: Expense) => void
}

export function GastosTabla({
  gastos,
  total,
  isLoading,
  onNuevo,
  onVerDetalle,
  onEliminar,
}: GastosTablaProps) {
  const hayMas = total > FILAS_VISIBLES

  return (
    <div className="rounded-[28px] overflow-hidden border border-white/[0.06] bg-white/[0.02] backdrop-blur-xl">
      <div
        className="h-1 w-full bg-gradient-to-r from-peligro/30 via-peligro to-peligro/30 shadow-[0_0_24px_rgba(255,61,87,0.25)]"
        aria-hidden
      />

      <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-white/[0.06] bg-white/[0.03]">
        <p className="text-[10px] font-black uppercase tracking-widest text-peligro">
          Historial de egresos
        </p>
        {!isLoading && hayMas && (
          <p className="text-[9px] font-black uppercase tracking-widest text-white/35 shrink-0">
            Scroll para ver más
          </p>
        )}
      </div>

      <div
        className={cn(
          'overflow-auto overscroll-contain',
          'scrollbar-thin scrollbar-thumb-peligro/50 scrollbar-track-transparent hover:scrollbar-thumb-peligro/70'
        )}
        style={{ maxHeight: MAX_SCROLL_PX + 48 }}
      >
        <table
          className="w-full table-fixed border-collapse"
          style={{ minWidth: MIN_ANCHO_TABLA }}
        >
          {COLGROUP}
          <thead className="sticky top-0 z-10">
            <tr className="bg-[#0c0c0d] border-b border-white/[0.06] shadow-[0_1px_0_rgba(255,255,255,0.06)]">
              <th className={cn(TH, 'text-left pl-5 bg-[#0c0c0d]')}>Fecha</th>
              <th className={cn(TH, 'text-left bg-[#0c0c0d]')}>Categoría</th>
              <th className={cn(TH, 'text-left bg-[#0c0c0d]')}>Concepto</th>
              <th className={cn(TH, 'text-left bg-[#0c0c0d]')}>Método</th>
              <th className={cn(TH, 'text-right bg-[#0c0c0d]')}>Monto</th>
              <th className={cn(TH, 'text-center pr-4 bg-[#0c0c0d]')}>Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {isLoading ? (
              Array(FILAS_VISIBLES)
                .fill(0)
                .map((_, i) => (
                  <tr key={i} style={{ height: ALTURA_FILA_PX }}>
                    {Array(6)
                      .fill(0)
                      .map((_, j) => (
                        <td key={j} className="px-4 py-3 pl-5 first:pl-5">
                          <div className="h-4 bg-white/5 rounded-lg animate-pulse w-3/4" />
                        </td>
                      ))}
                  </tr>
                ))
            ) : gastos.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-20 text-center">
                  <TrendingDown size={36} className="mx-auto mb-3 text-white/15" />
                  <p className="text-xs font-black uppercase tracking-widest text-white/30">
                    Sin egresos registrados
                  </p>
                  <button
                    type="button"
                    onClick={onNuevo}
                    className="mt-4 h-10 px-5 rounded-xl bg-peligro/10 text-peligro text-[10px] font-black uppercase border border-peligro/25 hover:bg-peligro/20 transition-colors"
                  >
                    Registrar primer gasto
                  </button>
                </td>
              </tr>
            ) : (
              gastos.map((gasto, i) => {
                const MetodoIcono = METODOS_ICONO[gasto.metodo_pago] ?? DollarSign
                const fechaRef = gasto.fecha || gasto.creado_en
                return (
                  <motion.tr
                    key={gasto.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="group hover:bg-white/[0.03]"
                    style={{ height: ALTURA_FILA_PX }}
                  >
                    <td className="pl-5 pr-4 py-3 align-middle">
                      <div className="flex items-center gap-2 min-w-0">
                        <Calendar size={14} className="text-white/25 shrink-0" />
                        <span className="text-[10px] font-mono text-white/50 truncate">
                          {format(new Date(`${fechaRef}T12:00:00`), 'dd MMM yyyy', { locale: es })}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-middle">
                      <span className="inline-flex max-w-full px-2 py-1 rounded-full text-[8px] font-black uppercase border bg-peligro/10 text-peligro border-peligro/20 truncate">
                        {etiquetaCategoria(gasto.categoria)}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-middle min-w-0">
                      <p
                        className="text-sm font-bold text-white truncate group-hover:text-peligro/90 transition-colors"
                        title={gasto.descripcion || undefined}
                      >
                        {gasto.descripcion || 'Sin descripción'}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-middle min-w-0">
                      <div className="flex items-center gap-2 text-[10px] font-black uppercase text-white/50 min-w-0">
                        <MetodoIcono size={14} className="shrink-0" />
                        <span className="truncate">{gasto.metodo_pago ?? '—'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-middle text-right">
                      <span className="text-sm font-black italic text-peligro tabular-nums whitespace-nowrap">
                        −{formatearMoneda(gasto.monto)}
                      </span>
                    </td>
                    <td className="px-4 pr-5 py-3 align-middle">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => onVerDetalle(gasto)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 opacity-70 group-hover:opacity-100"
                          title="Ver detalle"
                        >
                          <FileText size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEliminar(gasto)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-peligro/20 hover:text-peligro opacity-70 group-hover:opacity-100 transition-colors"
                          title="Eliminar"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {!isLoading && hayMas && total > 0 && (
        <div className="px-5 py-2 border-t border-white/[0.04] bg-white/[0.02] text-[9px] font-black uppercase tracking-widest text-white/25 text-center">
          Desplázate para ver más egresos · {total} en total
        </div>
      )}
    </div>
  )
}
