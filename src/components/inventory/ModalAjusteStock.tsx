'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ArrowDownRight, ArrowUpRight } from 'lucide-react'
import type { Producto } from '@/modules/inventory/services/inventoryService'
import { useAjustarStock } from '@/hooks/useInventory'
import { cn } from '@/lib/utils'

type Props = {
  abierto: boolean
  onCerrar: () => void
  producto: Producto | null
  gimnasioId: string
  usuarioId?: string
}

export function ModalAjusteStock({ abierto, onCerrar, producto, gimnasioId, usuarioId }: Props) {
  const [tipo, setTipo] = useState<'entrada' | 'salida'>('entrada')
  const [cantidad, setCantidad] = useState('')
  const [motivo, setMotivo] = useState('')
  const ajustar = useAjustarStock(gimnasioId, usuarioId)

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (!producto || !cantidad || !motivo.trim()) return
    try {
      await ajustar.mutateAsync({
        producto_id: producto.id,
        tipo,
        cantidad: parseInt(cantidad, 10),
        motivo: motivo.trim(),
      })
      setCantidad('')
      setMotivo('')
      onCerrar()
    } catch {
      /* toast en hook */
    }
  }

  return (
    <AnimatePresence>
      {abierto && producto && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 backdrop-blur-md"
            onClick={onCerrar}
          />
          <motion.div
            key="modal-ajuste-stock"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="relative w-full max-w-md bg-[#0A0A0B] border border-white/10 p-8 rounded-[32px] shadow-2xl"
          >
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-xl font-black italic uppercase text-white tracking-tighter">
                  Ajuste de stock
                </h2>
                <p className="text-[10px] font-bold uppercase text-white/40 mt-1">{producto.nombre}</p>
                <p className="text-[9px] text-brand-terciario mt-1">
                  Actual: {producto.stock_actual} uds
                </p>
              </div>
              <button type="button" onClick={onCerrar} className="p-2 rounded-xl bg-white/5">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={enviar} className="space-y-5">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setTipo('entrada')}
                  className={cn(
                    'flex items-center justify-center gap-2 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all',
                    tipo === 'entrada'
                      ? 'bg-exito/20 text-exito border border-exito/30'
                      : 'text-white/30'
                  )}
                >
                  <ArrowUpRight size={14} /> Entrada
                </button>
                <button
                  type="button"
                  onClick={() => setTipo('salida')}
                  className={cn(
                    'flex items-center justify-center gap-2 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all',
                    tipo === 'salida'
                      ? 'bg-peligro/20 text-peligro border border-peligro/30'
                      : 'text-white/30'
                  )}
                >
                  <ArrowDownRight size={14} /> Salida
                </button>
              </div>

              <div>
                <label className="text-[9px] font-black uppercase text-white/40 tracking-widest mb-2 block">
                  Cantidad
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  className="input-base w-full h-14 text-center font-black text-lg"
                />
              </div>

              <div>
                <label className="text-[9px] font-black uppercase text-white/40 tracking-widest mb-2 block">
                  Motivo
                </label>
                <textarea
                  required
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  placeholder="Ej: Reposición proveedor, merma, corrección..."
                  className="input-base w-full p-4 h-24 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={ajustar.isPending}
                className="w-full h-14 rounded-2xl bg-brand-terciario text-black text-[10px] font-black uppercase disabled:opacity-50"
              >
                {ajustar.isPending ? 'Procesando...' : 'Confirmar movimiento'}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
