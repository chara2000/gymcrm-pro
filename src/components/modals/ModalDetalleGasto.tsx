'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { X, Calendar, Tag, DollarSign, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { formatearMoneda } from '@/lib/utils'
import { etiquetaCategoria } from '@/modules/expenses/constants'
import type { Expense } from '@/modules/expenses/types'

interface ModalDetalleGastoProps {
  abierto: boolean
  gasto: Expense | null
  onCerrar: () => void
  onEliminar?: (g: Expense) => void
}

export function ModalDetalleGasto({ abierto, gasto, onCerrar, onEliminar }: ModalDetalleGastoProps) {
  if (!abierto || !gasto) return null

  const fechaRef = gasto.fecha || gasto.creado_en

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/90 backdrop-blur-md"
          onClick={onCerrar}
        />

        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="relative w-full max-w-md bg-[#0A0A0B] border border-white/10 p-10 rounded-[40px] shadow-2xl"
        >
          <div className="flex justify-between items-start mb-8">
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-peligro mb-1">
                Detalle de egreso
              </p>
              <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white">
                {etiquetaCategoria(gasto.categoria)}
              </h2>
            </div>
            <button
              type="button"
              onClick={onCerrar}
              className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center hover:bg-white/10"
            >
              <X size={18} />
            </button>
          </div>

          <p className="text-3xl font-black italic text-peligro mb-8">−{formatearMoneda(gasto.monto)}</p>

          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-3 text-white/60">
              <Calendar size={16} className="text-peligro shrink-0" />
              <span className="text-[10px] font-bold uppercase tracking-widest">
                {format(new Date(`${fechaRef}T12:00:00`), "dd 'de' MMMM yyyy", { locale: es })}
              </span>
            </div>
            <div className="flex items-center gap-3 text-white/60">
              <Tag size={16} className="text-peligro shrink-0" />
              <span className="text-[10px] font-bold uppercase tracking-widest">{gasto.metodo_pago}</span>
            </div>
            <div className="flex items-start gap-3 text-white/60">
              <DollarSign size={16} className="text-peligro shrink-0 mt-0.5" />
              <p className="text-xs font-bold leading-relaxed">{gasto.descripcion || 'Sin descripción'}</p>
            </div>
          </div>

          <div className="flex gap-3 mt-10">
            <button
              type="button"
              onClick={onCerrar}
              className="flex-1 h-12 rounded-2xl bg-white/5 text-[10px] font-black uppercase tracking-widest text-white hover:bg-white/10"
            >
              Cerrar
            </button>
            {onEliminar && (
              <button
                type="button"
                onClick={() => {
                  onEliminar(gasto)
                  onCerrar()
                }}
                className="flex-1 h-12 rounded-2xl bg-peligro/10 text-peligro border border-peligro/25 text-[10px] font-black uppercase tracking-widest hover:bg-peligro hover:text-white flex items-center justify-center gap-2"
              >
                <Trash2 size={14} /> Eliminar
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
