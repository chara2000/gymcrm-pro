'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import {
  DollarSign,
  FileText,
  ChevronRight,
  Wallet,
  Banknote,
  CreditCard,
  ArrowUpRight,
} from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn, formatearMoneda } from '@/lib/utils'

const FILAS_VISIBLES = 10
const ALTURA_FILA_PX = 56
const MAX_SCROLL_PX = FILAS_VISIBLES * ALTURA_FILA_PX
const MIN_ANCHO_TABLA = 1000

const COLGROUP = (
  <colgroup>
    <col style={{ width: '22%' }} />
    <col style={{ width: '12%' }} />
    <col style={{ width: '14%' }} />
    <col style={{ width: '11%' }} />
    <col style={{ width: '11%' }} />
    <col style={{ width: '10%' }} />
    <col style={{ width: '11%' }} />
    <col style={{ width: '9%' }} />
  </colgroup>
)

const TH =
  'py-3 px-4 text-[9px] font-black uppercase tracking-widest text-white/35 align-middle whitespace-nowrap'

const METODOS_ICONO: Record<string, typeof Banknote> = {
  efectivo: Banknote,
  tarjeta: CreditCard,
  transferencia: ArrowUpRight,
  nequi: Wallet,
  daviplata: Wallet,
  wompi: CreditCard,
}

const ESTADO_BADGE: Record<string, string> = {
  completado: 'bg-exito/10 text-exito border-exito/20',
  pendiente: 'bg-advertencia/10 text-advertencia border-advertencia/20',
  fallido: 'bg-peligro/10 text-peligro border-peligro/20',
  reembolsado: 'bg-info/10 text-info border-info/20',
}

type PagosTablaProps = {
  pagos: any[]
  total: number
  cargando: boolean
  onNuevoPago: () => void
  onVerRecibo: (pago: any) => void
}

export function PagosTabla({ pagos, total, cargando, onNuevoPago, onVerRecibo }: PagosTablaProps) {
  const hayMas = total > FILAS_VISIBLES

  return (
    <div className="rounded-[28px] overflow-hidden border border-white/[0.06] bg-white/[0.02] backdrop-blur-xl">
      <div
        className="h-1 w-full bg-gradient-to-r from-brand-primario/30 via-brand-primario to-brand-primario/30 shadow-[0_0_24px_rgba(0,230,118,0.25)]"
        aria-hidden
      />
      <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-white/[0.06] bg-white/[0.03]">
        <p className="text-[10px] font-black uppercase tracking-widest text-brand-primario">
          Transacciones de miembros
        </p>
        {!cargando && hayMas && (
          <p className="text-[9px] font-black uppercase tracking-widest text-white/35 shrink-0">
            Scroll para ver más
          </p>
        )}
      </div>

      <div
        className={cn(
          'overflow-auto overscroll-contain',
          'scrollbar-thin scrollbar-thumb-brand-primario/50 scrollbar-track-transparent hover:scrollbar-thumb-brand-primario/70'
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
              <th className={cn(TH, 'text-left pl-5 bg-[#0c0c0d]')}>Miembro</th>
              <th className={cn(TH, 'text-left bg-[#0c0c0d]')}>Factura</th>
              <th className={cn(TH, 'text-left bg-[#0c0c0d]')}>Plan</th>
              <th className={cn(TH, 'text-left bg-[#0c0c0d]')}>Método</th>
              <th className={cn(TH, 'text-right bg-[#0c0c0d]')}>Monto</th>
              <th className={cn(TH, 'text-center bg-[#0c0c0d]')}>Estado</th>
              <th className={cn(TH, 'text-left bg-[#0c0c0d]')}>Fecha</th>
              <th className={cn(TH, 'text-center pr-4 bg-[#0c0c0d]')}>Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {cargando ? (
              Array(FILAS_VISIBLES)
                .fill(0)
                .map((_, i) => (
                  <tr key={i} style={{ height: ALTURA_FILA_PX }}>
                    {Array(8)
                      .fill(0)
                      .map((_, j) => (
                        <td key={j} className="px-4 py-3 pl-5">
                          <div className="h-4 bg-white/5 rounded-lg animate-pulse w-3/4" />
                        </td>
                      ))}
                  </tr>
                ))
            ) : pagos.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-20 text-center">
                  <DollarSign size={36} className="mx-auto mb-3 text-white/15" />
                  <p className="text-xs font-black uppercase tracking-widest text-white/30">
                    Sin transacciones
                  </p>
                  <button
                    type="button"
                    onClick={onNuevoPago}
                    className="mt-4 h-10 px-5 rounded-xl bg-brand-primario/10 text-brand-primario text-[10px] font-black uppercase border border-brand-primario/25"
                  >
                    Registrar primer pago
                  </button>
                </td>
              </tr>
            ) : (
              pagos.map((pago, i) => {
                const MetodoIcono = METODOS_ICONO[pago.metodo] ?? Wallet
                const estadoClass =
                  ESTADO_BADGE[pago.estado] ?? 'bg-white/10 text-white/40 border-white/10'
                return (
                  <motion.tr
                    key={pago.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="group hover:bg-white/[0.03]"
                    style={{ height: ALTURA_FILA_PX }}
                  >
                    <td className="pl-5 pr-4 py-3 align-middle min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center font-black text-xs text-brand-primario shrink-0">
                          {pago.miembro?.perfiles?.nombre_completo?.[0] ?? '?'}
                        </div>
                        <div className="min-w-0">
                          <p
                            className="text-sm font-bold text-white truncate group-hover:text-brand-primario transition-colors"
                            title={pago.miembro?.perfiles?.nombre_completo}
                          >
                            {pago.miembro?.perfiles?.nombre_completo ?? '—'}
                          </p>
                          <p className="text-[9px] font-mono text-white/30 truncate">
                            {pago.miembro?.codigo_miembro}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-middle min-w-0">
                      <span className="block font-mono text-[10px] text-white/40 truncate">
                        {pago.numero_factura ?? '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-middle min-w-0">
                      <span className="block text-[10px] font-black uppercase text-brand-terciario truncate">
                        {pago.membresia?.planes?.nombre ?? '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-middle min-w-0">
                      <div className="flex items-center gap-2 text-[10px] font-black uppercase text-white/50 min-w-0">
                        <MetodoIcono size={14} className="shrink-0" />
                        <span className="truncate">{pago.metodo ?? '—'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-middle text-right">
                      <span className="text-sm font-mono font-black text-brand-terciario tabular-nums whitespace-nowrap">
                        {formatearMoneda(pago.monto)}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-middle text-center">
                      <span
                        className={cn(
                          'inline-flex px-2 py-1 rounded-full text-[8px] font-black uppercase border whitespace-nowrap',
                          estadoClass
                        )}
                      >
                        {pago.estado}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-middle">
                      <span className="text-[10px] text-white/40 font-mono whitespace-nowrap">
                        {format(new Date(pago.creado_en), 'dd MMM yyyy', { locale: es })}
                      </span>
                    </td>
                    <td className="px-4 pr-5 py-3 align-middle">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => onVerRecibo(pago)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 opacity-70 group-hover:opacity-100"
                          title="Recibo"
                        >
                          <FileText size={15} />
                        </button>
                        <Link href={`/pagos/${pago.id}`}>
                          <button
                            type="button"
                            className="p-2 rounded-lg bg-white/5 hover:bg-brand-primario hover:text-black opacity-70 group-hover:opacity-100"
                          >
                            <ChevronRight size={15} />
                          </button>
                        </Link>
                      </div>
                    </td>
                  </motion.tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {!cargando && hayMas && total > 0 && (
        <div className="px-5 py-2 border-t border-white/[0.04] bg-white/[0.02] text-[9px] font-black uppercase tracking-widest text-white/25 text-center">
          Desplázate para ver más transacciones · {total} en total
        </div>
      )}
    </div>
  )
}
