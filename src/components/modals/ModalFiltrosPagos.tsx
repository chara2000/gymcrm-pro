'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Filter, Check } from 'lucide-react'

export type FiltrosPagosForm = {
  estado: string
  metodo: string
  fechaDesde: string
  fechaHasta: string
}

interface ModalFiltrosPagosProps {
  abierto: boolean
  onCerrar: () => void
  onAplicar: (filtros: FiltrosPagosForm) => void
  valoresIniciales?: FiltrosPagosForm
}

export function ModalFiltrosPagos({ abierto, onCerrar, onAplicar, valoresIniciales }: ModalFiltrosPagosProps) {
  const [estado, setEstado] = useState('todos')
  const [metodo, setMetodo] = useState('todos')
  const [fechaDesde, setFechaDesde] = useState('')
  const [fechaHasta, setFechaHasta] = useState('')

  useEffect(() => {
    if (abierto && valoresIniciales) {
      setEstado(valoresIniciales.estado)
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
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/90 backdrop-blur-md"
          onClick={onCerrar}
        />
        
        <motion.div 
          initial={{ scale: 0.9, opacity: 0, y: 30 }} 
          animate={{ scale: 1, opacity: 1, y: 0 }} 
          exit={{ scale: 0.9, opacity: 0, y: 30 }}
          className="relative w-full max-w-md bg-[#0A0A0B] border border-white/10 p-6 md:p-10 rounded-[40px] shadow-[0_30px_60px_rgba(0,0,0,0.6)] overflow-hidden"
        >
          {/* Decoración */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-secundario/5 blur-[100px] -z-10" />

          <div className="flex justify-between items-center mb-10">
            <div className="space-y-1">
              <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white">
                Filtrar <span className="text-brand-secundario">Pagos</span>
              </h2>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Auditoría financiera avanzada</p>
            </div>
            <button 
              onClick={onCerrar} 
              className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
            >
              <X size={20} className="group-hover:rotate-90 transition-transform" />
            </button>
          </div>

          <div className="space-y-8">
            <div className="space-y-4">
              <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Estado de Transacción</label>
              <div className="flex flex-wrap gap-2">
                {['todos', 'completado', 'pendiente', 'fallido'].map(e => (
                  <button
                    key={e}
                    onClick={() => setEstado(e)}
                    className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      estado === e 
                        ? 'bg-brand-secundario text-black shadow-[0_10px_20px_rgba(255,166,0,0.2)]' 
                        : 'bg-white/5 text-white/40 hover:bg-white/10 border border-white/5'
                    }`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Método</label>
              <div className="flex flex-wrap gap-2">
                {['todos', 'efectivo', 'tarjeta', 'transferencia', 'nequi', 'daviplata'].map(m => (
                  <button
                    key={m}
                    onClick={() => setMetodo(m)}
                    className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      metodo === m 
                        ? 'bg-brand-secundario text-black shadow-[0_10px_20px_rgba(255,166,0,0.2)]' 
                        : 'bg-white/5 text-white/40 hover:bg-white/10 border border-white/5'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Rango Desde</label>
                <input 
                  type="date" 
                  className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-6 h-14 text-xs font-bold text-white focus:border-brand-secundario/30 focus:bg-white/[0.05] transition-all outline-none"
                  value={fechaDesde}
                  onChange={e => setFechaDesde(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Rango Hasta</label>
                <input 
                  type="date" 
                  className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-6 h-14 text-xs font-bold text-white focus:border-brand-secundario/30 focus:bg-white/[0.05] transition-all outline-none"
                  value={fechaHasta}
                  onChange={e => setFechaHasta(e.target.value)}
                />
              </div>
            </div>

            <div className="flex gap-4 pt-4">
              <button 
                onClick={() => {
                  setEstado('todos')
                  setMetodo('todos')
                  setFechaDesde('')
                  setFechaHasta('')
                }}
                className="flex-1 h-16 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/40 hover:bg-white/5 transition-all"
              >
                Resetear
              </button>
              <button 
                onClick={() => {
                  onAplicar({ estado, metodo, fechaDesde, fechaHasta })
                  onCerrar()
                }}
                className="flex-[2] h-16 rounded-2xl bg-brand-secundario text-black text-[11px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all shadow-[0_20px_40px_rgba(255,166,0,0.2)] flex items-center justify-center gap-3"
              >
                <Check size={18} /> Aplicar Filtros
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
