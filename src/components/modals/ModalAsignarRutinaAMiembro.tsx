'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Search, UserCheck, ShieldAlert, Dumbbell, Sparkles, Check, MessageSquare } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/useAuthStore'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import {
  asignarRutinaAMiembro,
  getPlantillasAsignadasAMiembro,
  listarPlantillasGym,
  mensajeErrorSupabase,
} from '@/modules/routines/services/routineAssignmentService'

interface ModalAsignarRutinaAMiembroProps {
  abierto: boolean
  onCerrar: () => void
  miembroId: string
  miembroNombre: string
  gimnasioId: string
  onExito?: () => void
}

export function ModalAsignarRutinaAMiembro({
  abierto,
  onCerrar,
  miembroId,
  miembroNombre,
  gimnasioId,
  onExito,
}: ModalAsignarRutinaAMiembroProps) {
  const { perfil } = useAuthStore()
  const supabase = crearClienteSupabase()
  const [plantillas, setPlantillas] = useState<any[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [yaAsignadas, setYaAsignadas] = useState<Set<string>>(new Set())
  const [miembroData, setMiembroData] = useState<any>(null)
  const [mostrarAlertaVencido, setMostrarAlertaVencido] = useState(false)

  const cargarDatosMiembro = useCallback(async () => {
    if (!miembroId) return
    try {
      const { data } = await supabase
        .from('miembros')
        .select('estado, fin_membresia, telefono, perfiles!miembros_perfil_id_fkey(nombre_completo)')
        .eq('id', miembroId)
        .maybeSingle()

      if (data) {
        const perf = Array.isArray(data.perfiles) ? data.perfiles[0] : data.perfiles
        setMiembroData({
          estado: data.estado,
          fin_membresia: data.fin_membresia,
          telefono: data.telefono,
          nombre_completo: perf?.nombre_completo || miembroNombre
        })
      }
    } catch (err) {
      console.error(err)
    }
  }, [miembroId, miembroNombre, supabase])

  const cargarAsignadas = useCallback(async () => {
    if (!miembroId) {
      setYaAsignadas(new Set())
      return
    }
    const set = await getPlantillasAsignadasAMiembro(miembroId, gimnasioId)
    setYaAsignadas(set)
  }, [miembroId, gimnasioId])

  const cargarPlantillas = useCallback(async () => {
    if (!gimnasioId) {
      setPlantillas([])
      toast.error('No se encontró el gimnasio del miembro')
      return
    }
    setCargando(true)
    try {
      const data = await listarPlantillasGym(gimnasioId, busqueda)
      setPlantillas(data)
    } catch (err) {
      setPlantillas([])
      toast.error(mensajeErrorSupabase(err, 'No se pudieron cargar las plantillas'))
    } finally {
      setCargando(false)
    }
  }, [gimnasioId, busqueda])

  useEffect(() => {
    if (abierto && gimnasioId && miembroId) {
      cargarPlantillas()
      cargarAsignadas()
      cargarDatosMiembro()
    } else {
      setMostrarAlertaVencido(false)
      setMiembroData(null)
    }
  }, [abierto, gimnasioId, miembroId, cargarPlantillas, cargarAsignadas, cargarDatosMiembro])

  const plantillaYaAsignada = (p: { id: string; nombre: string }) =>
    yaAsignadas.has(p.id) || yaAsignadas.has(`nombre:${p.nombre}`)

  const handleAsignar = async (plantilla: any) => {
    const esVencido = miembroData?.fin_membresia 
      ? new Date(miembroData.fin_membresia) < new Date()
      : true
    const esInactivo = miembroData?.estado === 'inactivo' || miembroData?.estado === 'suspendido'

    if (esVencido || esInactivo) {
      setMostrarAlertaVencido(true)
      return
    }

    if (plantillaYaAsignada(plantilla)) {
      toast.error('Este miembro ya tiene esta rutina asignada')
      return
    }

    setGuardando(true)
    try {
      await asignarRutinaAMiembro({
        plantilla,
        miembroId,
        gimnasioId,
        entrenadorPerfilId: perfil?.rol === 'entrenador' ? perfil.id : undefined,
      })
      toast.success(`"${plantilla.nombre}" asignada a ${miembroNombre}`)
      await cargarAsignadas()
      onExito?.()
    } catch (err: unknown) {
      toast.error(mensajeErrorSupabase(err, 'Error al asignar la rutina'))
    } finally {
      setGuardando(false)
    }
  }

  if (!abierto) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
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
          className="relative w-full max-w-xl bg-black/40 border border-white/10 p-10 rounded-[40px] shadow-[0_40px_80px_rgba(0,0,0,0.8)] overflow-hidden backdrop-blur-2xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-primario/5 blur-[100px] -z-10" />

          <div className="flex justify-between items-center mb-6 relative z-10">
            <div className="space-y-1">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={14} className="text-brand-primario" />
                <span className="text-[9px] font-black uppercase tracking-[0.3em] text-brand-primario">
                  Asignar a miembro
                </span>
              </div>
              <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white leading-none">
                Elegir <span className="text-brand-primario">Rutina</span>
              </h2>
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/30">
                Para: {miembroNombre}
              </p>
            </div>
            <button
              onClick={onCerrar}
              className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 flex items-center justify-center"
            >
              <X size={20} className="text-white" />
            </button>
          </div>

          <div className="relative mb-6 z-10">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-brand-primario" size={16} />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-14 pr-6 h-14 text-xs font-bold text-white placeholder:text-white/20 outline-none uppercase tracking-widest focus:border-brand-primario/30"
              placeholder="Buscar plantilla..."
            />
          </div>

          <div className="max-h-[280px] overflow-y-auto pr-2 space-y-2.5 relative z-10">
            {cargando && plantillas.length === 0 ? (
              Array(3)
                .fill(0)
                .map((_, i) => (
                  <div key={i} className="h-16 rounded-2xl bg-white/5 animate-pulse" />
                ))
            ) : plantillas.length > 0 ? (
              plantillas.map((plantilla) => {
                const asignada = plantillaYaAsignada(plantilla)
                return (
                  <div
                    key={plantilla.id}
                    className={cn(
                      'p-4 rounded-2xl border flex items-center justify-between gap-3 transition-all',
                      asignada
                        ? 'border-brand-primario/30 bg-brand-primario/5 opacity-80'
                        : 'border-white/5 bg-white/[0.02] hover:border-white/15'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center text-brand-primario shrink-0">
                        <Dumbbell size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-white uppercase truncate">{plantilla.nombre}</p>
                        <p className="text-[9px] text-white/40 uppercase mt-0.5">
                          {plantilla.nivel || 'Intermedio'} · {plantilla.duracion_estimada || 45} min
                        </p>
                      </div>
                    </div>
                    {asignada ? (
                      <span className="flex items-center gap-1 text-[9px] font-black uppercase text-brand-primario shrink-0">
                        <Check size={14} /> Asignada
                      </span>
                    ) : (
                      <button
                        disabled={guardando}
                        onClick={() => handleAsignar(plantilla)}
                        className="w-9 h-9 rounded-xl bg-brand-primario/10 border border-brand-primario/20 text-brand-primario hover:bg-brand-primario/20 flex items-center justify-center shrink-0 disabled:opacity-40"
                        title="Asignar rutina"
                      >
                        <UserCheck size={15} />
                      </button>
                    )}
                  </div>
                )
              })
            ) : (
              <div className="text-center py-8 opacity-30">
                <ShieldAlert className="mx-auto mb-2 text-brand-primario" size={36} />
                <p className="text-xs font-bold uppercase tracking-widest">Sin plantillas disponibles</p>
                <p className="text-[9px] text-white/30 mt-2 max-w-xs mx-auto">
                  Crea plantillas en Entrenamiento o revisa permisos RLS en Supabase
                </p>
              </div>
            )}
          </div>

          <p className="text-[9px] text-white/25 uppercase tracking-widest text-center mt-4 relative z-10">
            No se puede asignar la misma rutina dos veces al mismo miembro
          </p>

          <AnimatePresence>
            {mostrarAlertaVencido && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/95 backdrop-blur-xl z-[160] flex flex-col items-center justify-center p-6 text-center"
              >
                <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-6 text-red-500 shadow-[0_0_30px_rgba(239,68,68,0.2)]">
                  <ShieldAlert size={32} />
                </div>
                <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2">
                  Membresía <span className="text-red-500">Vencida</span>
                </h3>
                <p className="text-xs text-white/50 max-w-sm mb-8 leading-relaxed">
                  El miembro <strong className="text-white">{miembroNombre}</strong> tiene su plan vencido o inactivo (Fecha fin: {miembroData?.fin_membresia || 'Sin registro'}). Por motivos de seguridad operativa no se le puede asignar esta rutina.
                </p>
                <div className="flex flex-col gap-3 w-full max-w-xs">
                  <button
                    type="button"
                    onClick={() => {
                      const telefono = miembroData?.telefono?.replace(/[^0-9]/g, '') || ''
                      const msg = encodeURIComponent(`Hola ${miembroNombre}, te escribimos de Zenith Gym. Detectamos que tu membresía se encuentra vencida (${miembroData?.fin_membresia || 'Sin registro'}), por lo cual no hemos podido asignarte la rutina de entrenamiento. Por favor contáctanos para reactivar tu acceso. ¡Gracias!`)
                      window.open(`https://wa.me/${telefono ? telefono : ''}?text=${msg}`, '_blank')
                    }}
                    className="btn-zenith h-14 bg-brand-primario text-black text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-2"
                  >
                    <MessageSquare size={16} /> Enviar Recordatorio
                  </button>
                  <button
                    type="button"
                    onClick={() => setMostrarAlertaVencido(false)}
                    className="btn-zenith-outline h-14 border-white/10 text-white/60 hover:text-white text-[10px] font-black uppercase tracking-widest"
                  >
                    Regresar
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
