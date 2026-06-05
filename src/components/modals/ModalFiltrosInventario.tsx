'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Check } from 'lucide-react'
import { CATEGORIAS_PRODUCTO, type FiltrosInventario } from '@/modules/inventory/constants'

interface ModalFiltrosInventarioProps {
  abierto: boolean
  onCerrar: () => void
  onAplicar: (filtros: FiltrosInventario) => void
  filtrosIniciales?: FiltrosInventario
}

export function ModalFiltrosInventario({
  abierto,
  onCerrar,
  onAplicar,
  filtrosIniciales,
}: ModalFiltrosInventarioProps) {
  const [categoria, setCategoria] = useState('todas')
  const [stock, setStock] = useState<FiltrosInventario['stock']>('todos')

  useEffect(() => {
    if (abierto && filtrosIniciales) {
      setCategoria(filtrosIniciales.categoria)
      setStock(filtrosIniciales.stock)
    }
  }, [abierto, filtrosIniciales])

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
          className="relative w-full max-w-md bg-[#0A0A0B] border border-white/10 p-10 rounded-[40px] shadow-[0_30px_60px_rgba(0,0,0,0.6)] overflow-hidden"
        >
          {/* Decoración */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-terciario/5 blur-[100px] -z-10" />

          <div className="flex justify-between items-center mb-10">
            <div className="space-y-1">
              <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white">
                Filtrar <span className="text-brand-terciario">Stock</span>
              </h2>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Refinar inventario de activos</p>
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
              <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Categoría</label>
              <div className="flex flex-wrap gap-2">
                {['todas', ...CATEGORIAS_PRODUCTO].map((c) => (
                  <button
                    key={c}
                    onClick={() => setCategoria(c)}
                    className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      categoria === c 
                        ? 'bg-brand-terciario text-black shadow-[0_10px_20px_rgba(193,244,41,0.2)]' 
                        : 'bg-white/5 text-white/40 hover:bg-white/10 hover:text-white border border-white/5'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Disponibilidad</label>
              <div className="flex flex-wrap gap-2">
                {(['todos', 'en_stock', 'bajo_stock', 'agotado'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setStock(s)}
                    className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      stock === s 
                        ? 'bg-brand-terciario text-black shadow-[0_10px_20px_rgba(193,244,41,0.2)]' 
                        : 'bg-white/5 text-white/40 hover:bg-white/10 hover:text-white border border-white/5'
                    }`}
                  >
                    {s === 'todos'
                      ? 'Todos'
                      : s === 'en_stock'
                        ? 'En stock'
                        : s === 'bajo_stock'
                          ? 'Bajo stock'
                          : 'Agotado'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-4 pt-4">
              <button 
                onClick={() => {
                  setCategoria('todas')
                  setStock('todos')
                }}
                className="flex-1 h-16 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/40 hover:bg-white/5 transition-all"
              >
                Resetear
              </button>
              <button 
                onClick={() => {
                  onAplicar({ categoria, stock })
                  onCerrar()
                }}
                className="flex-[2] h-16 rounded-2xl bg-brand-terciario text-black text-[11px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all shadow-[0_20px_40px_rgba(193,244,41,0.2)] flex items-center justify-center gap-3"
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
