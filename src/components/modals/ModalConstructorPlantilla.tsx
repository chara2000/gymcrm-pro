'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Save, Target, Plus, GripVertical, Trash2, Dumbbell, Clock, Flame, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { useAuthStore } from '@/store/useAuthStore'
import { cn } from '@/lib/utils'

interface ModalConstructorPlantillaProps {
  abierto: boolean
  onCerrar: () => void
  onExito?: () => void
}

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
}

export function ModalConstructorPlantilla({ abierto, onCerrar, onExito }: ModalConstructorPlantillaProps) {
  const [nombre, setNombre] = useState('')
  const [objetivo, setObjetivo] = useState('Hipertrofia')
  const [nivel, setNivel] = useState('Intermedio')
  const [duracion, setDuracion] = useState(45)
  const [ejercicios, setEjercicios] = useState([
    { id: '1', nombre: 'Press de Banca', series: 4, repeticiones: '10-12', peso: '60kg', descanso_segundos: 90 }
  ])
  const supabase = crearClienteSupabase()
  const { perfil } = useAuthStore()
  const [enviando, setEnviando] = useState(false)

  const manejarEnvio = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nombre) {
      toast.error('El nombre de la plantilla es obligatorio')
      return
    }
    if (ejercicios.length === 0) {
      toast.error('Debes añadir al menos un ejercicio')
      return
    }

    setEnviando(true)

    try {
      // 1. Guardar el plan
      const { data: plan, error: errPlan } = await supabase
        .from('planes_entrenamiento')
        .insert([{
          nombre: nombre.toUpperCase(),
          objetivo,
          descripcion: `Objetivo: ${objetivo} | Nivel: ${nivel}`,
          nivel,
          // duracion_estimada: duracion,
          es_plantilla: true,
          gimnasio_id: perfil?.gimnasio_id
        }])
        .select()
        .single()

      if (errPlan) throw errPlan

      // 2. Guardar los ejercicios
      const ejerciciosInsert = ejercicios.map((ej, index) => ({
        plan_id: plan.id,
        ejercicio_nombre: ej.nombre.toUpperCase(),
        series: ej.series,
        repeticiones: ej.repeticiones,
        peso: ej.peso,
        descanso: `${ej.descanso_segundos}s`,
        orden: index
      }))

      const { error: errEj } = await supabase
        .from('rutina_ejercicios')
        .insert(ejerciciosInsert)

      if (errEj) throw errEj
      
      toast.success('¡Plantilla de rutina creada con éxito!')
      onExito?.()
      onCerrar()
      setNombre('')
      setDuracion(45)
      setObjetivo('Hipertrofia')
      setNivel('Intermedio')
      setEjercicios([{ id: '1', nombre: 'Press de Banca', series: 4, repeticiones: '10-12', peso: '60kg', descanso_segundos: 90 }])
    } catch (error: any) {
      console.error(error)
      toast.error('Error al guardar la plantilla: ' + error.message)
    } finally {
      setEnviando(false)
    }
  }

  const agregarEjercicio = () => {
    setEjercicios([...ejercicios, { id: Math.random().toString(), nombre: '', series: 3, repeticiones: '10', peso: '20kg', descanso_segundos: 60 }])
  }

  const actualizarEjercicio = (id: string, campo: string, valor: any) => {
    setEjercicios(ejercicios.map(e => e.id === id ? { ...e, [campo]: valor } : e))
  }

  return (
    <AnimatePresence>
      {abierto && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/95 backdrop-blur-xl"
            onClick={onCerrar}
          />
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", duration: 0.5 }}
            className="relative w-full max-w-3xl bg-black/40 border border-white/10 rounded-[40px] shadow-[0_40px_80px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col max-h-[90vh] backdrop-blur-2xl"
          >
            {/* Luces Ambientales */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-brand-primario/5 blur-[120px] -z-10 animate-pulse" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-brand-terciario/5 rounded-full blur-[100px] -z-10" />

            {/* Cabecera */}
            <div className="p-8 lg:p-10 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center text-brand-primario">
                  <Target size={24} />
                </div>
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.4em] text-brand-primario">Routine Engine</p>
                  <h3 className="text-3xl font-black italic uppercase tracking-tighter text-white leading-none mt-1">
                    Constructor de <span className="text-brand-primario">Plantilla</span>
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

            {/* Formulario */}
            <form onSubmit={manejarEnvio} className="flex-1 overflow-y-auto p-8 lg:p-10 space-y-8 scrollbar-thin scrollbar-thumb-white/10">
              <motion.div initial="hidden" animate="visible" className="space-y-8">
                
                {/* Campos Generales */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Nombre de la Plantilla</label>
                    <div className="relative group">
                      <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                        <Dumbbell className="text-brand-primario" size={16} />
                      </div>
                      <input 
                        required
                        type="text" 
                        placeholder="EJ. PUSH DAY - NIVEL AVANZADO..."
                        className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none uppercase"
                        value={nombre}
                        onChange={e => setNombre(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2 col-span-2">
                      <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Objetivo</label>
                      <select 
                        className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-6 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none appearance-none cursor-pointer"
                        value={objetivo}
                        onChange={e => setObjetivo(e.target.value)}
                      >
                        <option value="Hipertrofia">Hipertrofia</option>
                        <option value="Fuerza">Fuerza Maxima</option>
                        <option value="Resistencia">Resistencia</option>
                        <option value="Potencia">Potencia</option>
                        <option value="Definición">Definición</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Minutos</label>
                      <input 
                        type="number"
                        min="1"
                        className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-4 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none text-center"
                        value={duracion}
                        onChange={e => setDuracion(parseInt(e.target.value) || 0)}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Nivel / Dificultad</label>
                    <select 
                      className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-6 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none appearance-none cursor-pointer"
                      value={nivel}
                      onChange={e => setNivel(e.target.value)}
                    >
                      <option value="Principiante">Principiante</option>
                      <option value="Intermedio">Intermedio</option>
                      <option value="Avanzado">Avanzado</option>
                      <option value="Elite">Elite</option>
                    </select>
                  </div>
                </div>

                {/* Sección Ejercicios */}
                <div className="space-y-4 pt-4 border-t border-white/5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Flame size={16} className="text-brand-primario animate-pulse" />
                      <label className="text-[10px] font-black uppercase text-white/40 tracking-[0.2em]">Ejercicios de la Rutina</label>
                    </div>
                    <button 
                      type="button" 
                      onClick={agregarEjercicio} 
                      className="text-xs font-black text-brand-primario flex items-center gap-1.5 hover:text-white transition-colors uppercase tracking-widest bg-brand-primario/10 border border-brand-primario/25 px-4 py-2 rounded-xl"
                    >
                      <Plus size={14} /> Añadir Ejercicio
                    </button>
                  </div>
                  
                  <div className="space-y-4">
                    {ejercicios.map((ej, index) => (
                      <div key={ej.id} className="flex flex-col md:flex-row items-center gap-4 bg-white/[0.02] p-5 rounded-3xl border border-white/5 hover:border-white/15 hover:bg-white/[0.04] transition-all relative group">
                        <div className="flex items-center gap-3 w-full md:w-auto">
                          <GripVertical size={16} className="opacity-20 cursor-grab shrink-0" />
                          <span className="text-[10px] font-mono font-black opacity-30 w-5 shrink-0 bg-white/5 h-6 w-6 rounded-md flex items-center justify-center">{index + 1}</span>
                          
                          {/* Nombre Ejercicio */}
                          <input 
                            type="text" 
                            required
                            placeholder="Nombre del Ejercicio..."
                            className="bg-transparent border-none text-sm font-black text-white outline-none placeholder:text-white/20 w-full md:w-48 uppercase"
                            value={ej.nombre}
                            onChange={e => actualizarEjercicio(ej.id, 'nombre', e.target.value)}
                          />
                        </div>

                        {/* Parámetros */}
                        <div className="grid grid-cols-4 gap-3 w-full md:flex-1">
                          
                          {/* Series */}
                          <div className="space-y-1">
                            <label className="text-[8px] font-black uppercase text-white/30 tracking-wider block text-center">Series</label>
                            <input 
                              type="number" 
                              required
                              min="1"
                              className="w-full bg-white/5 rounded-xl px-3 py-2 text-xs font-bold text-center text-white outline-none border border-white/5 focus:border-brand-primario/30"
                              placeholder="Sets"
                              value={ej.series}
                              onChange={e => actualizarEjercicio(ej.id, 'series', parseInt(e.target.value) || 0)}
                            />
                          </div>

                          {/* Repeticiones */}
                          <div className="space-y-1">
                            <label className="text-[8px] font-black uppercase text-white/30 tracking-wider block text-center">Reps</label>
                            <input 
                              type="text" 
                              required
                              className="w-full bg-white/5 rounded-xl px-3 py-2 text-xs font-bold text-center text-white outline-none border border-white/5 focus:border-brand-primario/30"
                              placeholder="Reps"
                              value={ej.repeticiones}
                              onChange={e => actualizarEjercicio(ej.id, 'repeticiones', e.target.value)}
                            />
                          </div>

                          {/* Peso */}
                          <div className="space-y-1">
                            <label className="text-[8px] font-black uppercase text-white/30 tracking-wider block text-center">Peso</label>
                            <input 
                              type="text" 
                              required
                              className="w-full bg-white/5 rounded-xl px-2 py-2 text-xs font-bold text-center text-white outline-none border border-white/5 focus:border-brand-primario/30"
                              placeholder="Peso"
                              value={ej.peso}
                              onChange={e => actualizarEjercicio(ej.id, 'peso', e.target.value)}
                            />
                          </div>

                          {/* Descanso */}
                          <div className="space-y-1">
                            <label className="text-[8px] font-black uppercase text-white/30 tracking-wider block text-center">Desc (s)</label>
                            <input 
                              type="number" 
                              required
                              min="0"
                              className="w-full bg-white/5 rounded-xl px-2 py-2 text-xs font-bold text-center text-white outline-none border border-white/5 focus:border-brand-primario/30"
                              placeholder="Seg"
                              value={ej.descanso_segundos}
                              onChange={e => actualizarEjercicio(ej.id, 'descanso_segundos', parseInt(e.target.value) || 0)}
                            />
                          </div>
                        </div>

                        {/* Botón Eliminar Ejercicio */}
                        <button 
                          type="button" 
                          onClick={() => setEjercicios(ejercicios.filter(e => e.id !== ej.id))} 
                          className="w-10 h-10 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 flex items-center justify-center transition-all md:ml-2 border border-red-500/15 shrink-0 align-middle self-end md:self-center"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

              </motion.div>
            </form>

            {/* Botones de acción */}
            <div className="p-8 lg:p-10 border-t border-white/5 flex flex-col sm:flex-row gap-6 bg-black/20">
              <button 
                type="button" 
                onClick={onCerrar}
                className="flex-1 h-20 rounded-[2rem] border border-white/5 text-[11px] font-black uppercase tracking-widest text-white/30 hover:bg-white/5 hover:text-white transition-all active:scale-95"
              >
                Cancelar
              </button>
              <button 
                type="button"
                onClick={manejarEnvio}
                disabled={enviando || ejercicios.length === 0}
                className="flex-[2] h-20 rounded-[2rem] bg-brand-primario text-black text-[11px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all flex items-center justify-center gap-4 shadow-[0_20px_40px_rgba(193,244,41,0.3)] disabled:opacity-50 disabled:cursor-not-allowed group/btn active:scale-95"
              >
                {enviando ? (
                  <span className="flex items-center gap-3">
                    <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                    GUARDANDO...
                  </span>
                ) : (
                  <>
                    <Save size={20} className="group-hover/btn:translate-x-1 group-hover/btn:-translate-y-1 transition-transform" />
                    GUARDAR PLANTILLA
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
