'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Check } from 'lucide-react'
import { METODOS_PAGO_GASTO } from '@/modules/expenses/constants'

export type FiltrosGastosForm = {
  categoria: string
  metodo: string
  fechaDesde: string
  fechaHasta: string
}

interface ModalFiltrosGastosProps {
  abierto: boolean
  onCerrar: () => void
  onAplicar: (filtros: FiltrosGastosForm) => void
  valoresIniciales?: FiltrosGastosForm
}

export function ModalFiltrosGastos({
  abierto,
  onCerrar,
  onAplicar,
  valoresIniciales,
}: ModalFiltrosGastosProps) {
  const [metodo, setMetodo] = useState('todos')
  const [fechaDesde, setFechaDesde] = useState('')
  const [fechaHasta, setFechaHasta] = useState('')

  useEffect(() => {
    if (abierto && valoresIniciales) {
      setMetodo(valoresIniciales.metodo)
      setFechaDesde(valoresIniciales.fechaDesde)
      setFechaHasta(valoresIniciales.fechaHasta)
    }
  }, [abierto, valoresIniciales])

  if (!abierto) return null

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
          initial={{ scale: 0.9, opacity: 0, y: 30 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 30 }}
          className="relative w-full max-w-md bg-[#0A0A0B] border border-white/10 p-6 md:p-10 rounded-[40px] shadow-[0_30px_60px_rgba(0,0,0,0.6)] overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-peligro/5 blur-[100px] -z-10" />

          <div className="flex justify-between items-center mb-10">
            <div className="space-y-1">
              <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white">
                Filtrar <span className="text-peligro">Egresos</span>
              </h2>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">
                Rango de fechas y método de pago
              </p>
            </div>
            <button
              type="button"
              onClick={onCerrar}
              className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 flex items-center justify-center"
            >
              <X size={20} />
            </button>
          </div>

          <div className="space-y-8">
            <div className="space-y-4">
              <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">
                Método de pago
              </label>
              <div className="flex flex-wrap gap-2">
                {[{ id: 'todos', label: 'Todos' }, ...METODOS_PAGO_GASTO].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMetodo(m.id)}
                    className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      metodo === m.id
                        ? 'bg-peligro text-white'
                        : 'bg-white/5 text-white/40 hover:bg-white/10'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] mb-2 block ml-1">
                  Desde
                </label>
                <input
                  type="date"
                  value={fechaDesde}
                  onChange={(e) => setFechaDesde(e.target.value)}
                  className="input-base h-12 w-full text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] mb-2 block ml-1">
                  Hasta
                </label>
                <input
                  type="date"
                  value={fechaHasta}
                  onChange={(e) => setFechaHasta(e.target.value)}
                  className="input-base h-12 w-full text-xs font-bold"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onAplicar({
                  categoria: valoresIniciales?.categoria ?? 'todos',
                  metodo,
                  fechaDesde,
                  fechaHasta,
                })
                onCerrar()
              }}
              className="w-full h-14 rounded-2xl bg-peligro text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-peligro/90 transition-all"
            >
              <Check size={16} /> Aplicar filtros
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
