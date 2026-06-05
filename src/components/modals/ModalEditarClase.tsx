'use client'

import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Calendar, Clock, Users, MapPin, Zap, Save } from 'lucide-react'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { toast } from 'sonner'

interface ModalEditarClaseProps {
  abierto: boolean
  onCerrar: () => void
  sesion: any
  onExito?: () => void
}

export function ModalEditarClase({ abierto, onCerrar, sesion, onExito }: ModalEditarClaseProps) {
  const supabase = useMemo(() => crearClienteSupabase(), [])
  const [enviando, setEnviando] = useState(false)
  const [tipos, setTipos] = useState<any[]>([])
  const [entrenadores, setEntrenadores] = useState<any[]>([])
  const [datos, setDatos] = useState({
    tipo_clase_id: '',
    entrenador_id: '',
    fecha: new Date().toISOString().split('T')[0],
    hora_inicio: '08:00',
    hora_fin: '09:00',
    capacidad_maxima: '20',
    sala: 'Sala Principal'
  })

  useEffect(() => {
    if (abierto) {
      supabase.from('tipos_clase').select('*').eq('esta_activo', true).then((res: any) => {
        setTipos(res.data || [])
      })
      if (sesion) {
        setDatos({
          tipo_clase_id: sesion.horario?.tipo_clase_id || '',
          entrenador_id: sesion.horario?.entrenador_id || '',
          fecha: sesion.fecha || new Date().toISOString().split('T')[0],
          hora_inicio: sesion.horario?.hora_inicio?.substring(0, 5) || '08:00',
          hora_fin: sesion.horario?.hora_fin?.substring(0, 5) || '09:00',
          capacidad_maxima: String(sesion.horario?.capacidad_maxima || 20),
          sala: sesion.horario?.sala || 'Sala Principal'
        })
      }
      
      const gymId = sesion?.horario?.gimnasio_id || sesion?.gimnasio_id
      if (gymId) {
        supabase.from('perfiles').select('id, nombre_completo, trainers!inner(id)').eq('rol', 'entrenador').eq('gimnasio_id', gymId).then((res: any) => {
          setEntrenadores(res.data || [])
        })
      }
    }
  }, [abierto, sesion])

  const manejarEnvio = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!datos.tipo_clase_id) {
      toast.error('Por favor, selecciona un tipo de clase')
      return
    }
    setEnviando(true)
    try {
      const { error: errH } = await supabase
        .from('horarios_clase')
        .update({
          tipo_clase_id: datos.tipo_clase_id,
          entrenador_id: datos.entrenador_id || null,
          sala: datos.sala,
          hora_inicio: datos.hora_inicio,
          hora_fin: datos.hora_fin,
          capacidad_maxima: parseInt(datos.capacidad_maxima)
        })
        .eq('id', sesion?.horario?.id || sesion?.horario_id)

      if (errH) throw errH

      const { error: errS } = await supabase
        .from('sesiones_clase')
        .update({
          fecha: datos.fecha
        })
        .eq('id', sesion?.id)

      if (errS) throw errS
      toast.success('¡Clase actualizada con éxito!')
      onExito?.()
      onCerrar()
    } catch (error) {
      console.error(error)
      toast.error('Error al programar la sesión')
    } finally {
      setEnviando(false)
    }
  }

  if (!abierto) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/95 backdrop-blur-xl"
          onClick={onCerrar}
        />
        
        <motion.div 
          initial={{ scale: 0.95, opacity: 0, y: 20 }} 
          animate={{ scale: 1, opacity: 1, y: 0 }} 
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          transition={{ type: "spring", duration: 0.5 }}
          className="relative w-full max-w-lg bg-black/40 border border-white/10 p-6 md:p-10 rounded-[40px] shadow-[0_30px_100px_rgba(0,0,0,0.8)] overflow-hidden backdrop-blur-2xl"
        >
          {/* LUCES GRADIENTES DE FONDO */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-brand-terciario/10 rounded-full blur-[120px] -z-10 animate-pulse" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-brand-primario/5 rounded-full blur-[100px] -z-10" />

          {/* CABECERA */}
          <div className="flex justify-between items-center mb-8">
            <div className="space-y-1.5">
              <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white leading-none">
                Editar <span className="text-brand-terciario">Clase</span>
              </h2>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30">
                Modificar detalles de la sesión
              </p>
            </div>
            <button 
              onClick={onCerrar} 
              className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
            >
              <X size={20} className="group-hover:rotate-90 transition-transform text-white" />
            </button>
          </div>

          <form onSubmit={manejarEnvio} className="space-y-6">
            <div className="space-y-5">
              {/* TIPO DE CLASE */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* TIPO DE CLASE */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-white/50 tracking-[0.2em] ml-1">Tipo de Clase</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl bg-brand-terciario/10 flex items-center justify-center border border-brand-terciario/20 group-focus-within:bg-brand-terciario/30 group-focus-within:scale-105 transition-all duration-300">
                      <Zap className="text-brand-terciario drop-shadow-[0_0_10px_rgba(193,244,41,0.5)]" size={18} />
                    </div>
                    <select 
                      className="w-full bg-[#0A0A0B]/80 border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-terciario/50 focus:ring-4 focus:ring-brand-terciario/10 focus:bg-[#0A0A0B] transition-all outline-none appearance-none cursor-pointer uppercase tracking-wider hover:border-white/20"
                      value={datos.tipo_clase_id}
                      onChange={e => setDatos({...datos, tipo_clase_id: e.target.value})}
                    >
                      {tipos.map(t => (
                        <option key={t.id} value={t.id} className="bg-[#0A0A0B] text-white uppercase font-bold text-xs">{t.nombre}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* ENTRENADOR */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-white/50 tracking-[0.2em] ml-1">Entrenador</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl bg-brand-terciario/10 flex items-center justify-center border border-brand-terciario/20 group-focus-within:bg-brand-terciario/30 group-focus-within:scale-105 transition-all duration-300">
                      <Users className="text-brand-terciario drop-shadow-[0_0_10px_rgba(193,244,41,0.5)]" size={18} />
                    </div>
                    <select 
                      className="w-full bg-[#0A0A0B]/80 border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-terciario/50 focus:ring-4 focus:ring-brand-terciario/10 focus:bg-[#0A0A0B] transition-all outline-none appearance-none cursor-pointer uppercase tracking-wider hover:border-white/20"
                      value={datos.entrenador_id}
                      onChange={e => setDatos({...datos, entrenador_id: e.target.value})}
                    >
                      <option value="" className="bg-[#0A0A0B] text-white/40 uppercase font-bold text-xs">Sin asignar</option>
                      {entrenadores.map(ent => (
                        <option key={ent.id} value={ent.id} className="bg-[#0A0A0B] text-white uppercase font-bold text-xs">{ent.nombre_completo}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* FILA: FECHA, HORA INICIO Y HORA FIN */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-white/50 tracking-[0.2em] ml-1">Fecha</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl bg-brand-terciario/10 flex items-center justify-center border border-brand-terciario/20 group-focus-within:bg-brand-terciario/30 group-focus-within:scale-105 transition-all duration-300">
                      <Calendar className="text-brand-terciario drop-shadow-[0_0_10px_rgba(193,244,41,0.5)]" size={18} />
                    </div>
                    <input 
                      type="date" 
                      className="w-full bg-[#0A0A0B]/80 border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-terciario/50 focus:ring-4 focus:ring-brand-terciario/10 focus:bg-[#0A0A0B] transition-all outline-none hover:border-white/20"
                      value={datos.fecha}
                      onChange={e => setDatos({...datos, fecha: e.target.value})}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-white/50 tracking-[0.2em] ml-1">Inicio</label>
                    <div className="relative group">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-brand-terciario/10 flex items-center justify-center border border-brand-terciario/20 group-focus-within:bg-brand-terciario/30 transition-all">
                        <Clock className="text-brand-terciario" size={14} />
                      </div>
                      <input 
                        type="time" 
                        className="w-full bg-[#0A0A0B]/80 border border-white/10 rounded-2xl pl-12 pr-4 h-16 text-sm font-bold text-white focus:border-brand-terciario/50 focus:ring-4 focus:ring-brand-terciario/10 focus:bg-[#0A0A0B] transition-all outline-none hover:border-white/20"
                        value={datos.hora_inicio}
                        onChange={e => setDatos({...datos, hora_inicio: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-white/50 tracking-[0.2em] ml-1">Fin</label>
                    <div className="relative group">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-brand-terciario/10 flex items-center justify-center border border-brand-terciario/20 group-focus-within:bg-brand-terciario/30 transition-all">
                        <Clock className="text-brand-terciario" size={14} />
                      </div>
                      <input 
                        type="time" 
                        className="w-full bg-[#0A0A0B]/80 border border-white/10 rounded-2xl pl-12 pr-4 h-16 text-sm font-bold text-white focus:border-brand-terciario/50 focus:ring-4 focus:ring-brand-terciario/10 focus:bg-[#0A0A0B] transition-all outline-none hover:border-white/20"
                        value={datos.hora_fin || ''}
                        onChange={e => setDatos({...datos, hora_fin: e.target.value})}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* FILA: CAPACIDAD Y UBICACIÓN */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-white/50 tracking-[0.2em] ml-1">Cupos</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl bg-brand-terciario/10 flex items-center justify-center border border-brand-terciario/20 group-focus-within:bg-brand-terciario/30 group-focus-within:scale-105 transition-all duration-300">
                      <Users className="text-brand-terciario drop-shadow-[0_0_10px_rgba(193,244,41,0.5)]" size={18} />
                    </div>
                    <input 
                      type="number" 
                      className="w-full bg-[#0A0A0B]/80 border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-terciario/50 focus:ring-4 focus:ring-brand-terciario/10 focus:bg-[#0A0A0B] transition-all outline-none hover:border-white/20"
                      value={datos.capacidad_maxima}
                      onChange={e => setDatos({...datos, capacidad_maxima: e.target.value})}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-white/50 tracking-[0.2em] ml-1">Sala / Zona</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl bg-brand-terciario/10 flex items-center justify-center border border-brand-terciario/20 group-focus-within:bg-brand-terciario/30 group-focus-within:scale-105 transition-all duration-300">
                      <MapPin className="text-brand-terciario drop-shadow-[0_0_10px_rgba(193,244,41,0.5)]" size={18} />
                    </div>
                    <input 
                      type="text" 
                      className="w-full bg-[#0A0A0B]/80 border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-terciario/50 focus:ring-4 focus:ring-brand-terciario/10 focus:bg-[#0A0A0B] transition-all outline-none hover:border-white/20 placeholder-white/20"
                      placeholder="Ej: Sala Principal"
                      value={datos.sala}
                      onChange={e => setDatos({...datos, sala: e.target.value})}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* BOTONES DE ACCIÓN */}
            <div className="flex gap-4 pt-6 mt-4 border-t border-white/5">
              <button 
                type="button" 
                onClick={onCerrar} 
                className="flex-1 h-16 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/40 hover:bg-white/5 transition-all active:scale-95"
              >
                Cancelar
              </button>
              <button 
                type="submit" 
                disabled={enviando} 
                className="flex-[2] h-16 rounded-2xl bg-brand-terciario text-black text-[11px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all shadow-[0_20px_40px_rgba(193,244,41,0.2)] disabled:opacity-50 flex items-center justify-center gap-3 active:scale-95 hover:shadow-[0_15px_30px_rgba(193,244,41,0.35)]"
              >
                {enviando ? (
                  <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                ) : (
                  <>
                    <Save size={18} /> Guardar Cambios
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
