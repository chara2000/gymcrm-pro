'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Dumbbell, Target, Clock, Flame, Zap, Hash, RotateCcw } from 'lucide-react'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { cn } from '@/lib/utils'

interface ModalDetalleRutinaProps {
  abierto: boolean
  onCerrar: () => void
  rutina: any
}

export function ModalDetalleRutina({ abierto, onCerrar, rutina }: ModalDetalleRutinaProps) {
  const [ejercicios, setEjercicios] = useState<any[]>([])
  const [cargando, setCargando] = useState(true)
  const supabase = crearClienteSupabase()

  useEffect(() => {
    if (abierto && rutina?.id) {
      fetchEjercicios()
    }
  }, [abierto, rutina?.id])

  const fetchEjercicios = async () => {
    setCargando(true)
    const { data, error } = await supabase
      .from('rutina_ejercicios')
      .select('*')
      .eq('plan_id', rutina.id)
      .order('orden', { ascending: true })

    if (!error && data) setEjercicios(data)
    setCargando(false)
  }

  if (!abierto || !rutina) return null

  return (
    <AnimatePresence>
      {abierto && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onCerrar}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', duration: 0.5 }}
            className="relative w-full max-w-2xl bg-[#0b0b0b]/90 border border-white/10 rounded-[40px] shadow-[0_40px_80px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col max-h-[90vh] backdrop-blur-xl"
          >
            {/* Ambient Lights */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-brand-primario/5 blur-[120px] -z-10 animate-pulse" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-brand-terciario/5 rounded-full blur-[100px] -z-10" />

            {/* Header */}
            <div className="p-8 lg:p-10 border-b border-white/5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center text-brand-primario">
                    <Dumbbell size={26} />
                  </div>
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-[0.4em] text-brand-primario mb-1">Plan de Entrenamiento</p>
                    <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white leading-none">
                      {rutina.nombre}
                    </h3>
                  </div>
                </div>
                <button
                  onClick={onCerrar}
                  className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
                >
                  <X size={20} className="group-hover:rotate-90 transition-transform text-white" />
                </button>
              </div>

              {/* Meta badges */}
              <div className="flex flex-wrap gap-3 mt-6">
                {rutina.objetivo && (
                  <span className="flex items-center gap-1.5 bg-brand-primario/10 text-brand-primario border border-brand-primario/20 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-xl">
                    <Target size={12} /> {rutina.objetivo}
                  </span>
                )}
                {rutina.nivel && (
                  <span className="flex items-center gap-1.5 bg-white/5 text-white/60 border border-white/10 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-xl">
                    <Flame size={12} /> {rutina.nivel}
                  </span>
                )}
                {rutina.duracion_estimada && (
                  <span className="flex items-center gap-1.5 bg-white/5 text-white/60 border border-white/10 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-xl">
                    <Clock size={12} /> {rutina.duracion_estimada} min
                  </span>
                )}
              </div>

              {rutina.descripcion && (
                <p className="text-xs text-white/40 mt-4 leading-relaxed">{rutina.descripcion}</p>
              )}
            </div>

            {/* Exercises List */}
            <div className="flex-1 overflow-y-auto p-8 lg:p-10 scrollbar-thin scrollbar-thumb-white/10">
              <div className="flex items-center gap-2 mb-6">
                <Zap size={14} className="text-brand-primario animate-pulse" />
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40">
                  Ejercicios del Plan
                </p>
                <span className="ml-auto text-[9px] font-mono text-white/20 bg-white/5 px-2.5 py-1 rounded-lg border border-white/5">
                  {ejercicios.length} ejercicios
                </span>
              </div>

              {cargando ? (
                <div className="py-12 text-center">
                  <div className="w-10 h-10 mx-auto mb-4 rounded-full border-2 border-white/10 border-t-brand-primario animate-spin" />
                  <p className="text-xs font-black uppercase tracking-[0.3em] text-white/30">Cargando ejercicios...</p>
                </div>
              ) : ejercicios.length === 0 ? (
                <div className="py-16 flex flex-col items-center justify-center bg-white/[0.02] border border-white/5 border-dashed rounded-3xl">
                  <Dumbbell size={32} className="text-white/15 mb-3" />
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-white/30">Sin ejercicios registrados</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {ejercicios.map((ej, idx) => (
                    <motion.div
                      key={ej.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.06 }}
                      className="flex items-center gap-4 p-4 bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 hover:border-white/15 rounded-2xl transition-all group"
                    >
                      {/* Index */}
                      <div className="w-9 h-9 rounded-xl bg-brand-primario/5 border border-brand-primario/10 flex items-center justify-center shrink-0">
                        <span className="text-[10px] font-black text-brand-primario font-mono">{String(idx + 1).padStart(2, '0')}</span>
                      </div>

                      {/* Exercise Name */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-black uppercase tracking-tight text-white truncate group-hover:text-brand-primario transition-colors">
                          {ej.ejercicio_nombre || 'Ejercicio'}
                        </p>
                      </div>

                      {/* Stats */}
                      <div className="flex items-center gap-3 shrink-0">
                        {ej.series && (
                          <div className="text-center">
                            <p className="text-[8px] font-black uppercase text-white/25 tracking-wider">Sets</p>
                            <p className="text-xs font-black text-white/80">{ej.series}</p>
                          </div>
                        )}
                        {ej.repeticiones && (
                          <div className="text-center">
                            <p className="text-[8px] font-black uppercase text-white/25 tracking-wider">Reps</p>
                            <p className="text-xs font-black text-white/80">{ej.repeticiones}</p>
                          </div>
                        )}
                        {ej.peso && (
                          <div className="text-center">
                            <p className="text-[8px] font-black uppercase text-white/25 tracking-wider">Peso</p>
                            <p className="text-xs font-black text-brand-primario">{ej.peso}</p>
                          </div>
                        )}
                        {ej.descanso && (
                          <div className="text-center">
                            <p className="text-[8px] font-black uppercase text-white/25 tracking-wider">Desc</p>
                            <p className="text-xs font-black text-white/50">{ej.descanso}</p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-8 lg:p-10 border-t border-white/5 bg-black/20">
              <button
                onClick={onCerrar}
                className="w-full h-16 rounded-[2rem] border border-white/10 text-[11px] font-black uppercase tracking-widest text-white/50 hover:bg-white/5 hover:text-white transition-all active:scale-[0.98]"
              >
                Cerrar
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
