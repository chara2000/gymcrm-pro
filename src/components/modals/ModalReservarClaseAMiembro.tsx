'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Search, ShieldAlert, Calendar, Clock, Users, Sparkles, Check, UserCheck, MessageSquare } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { crearClienteSupabase } from '@/lib/supabase/cliente'

interface ModalReservarClaseAMiembroProps {
  abierto: boolean
  onCerrar: () => void
  miembroId: string
  miembroNombre: string
  gimnasioId: string
  onExito?: () => void
}

type SesionClase = {
  id: string
  fecha: string
  estado?: string
  asistentes_count?: number
  horario?: {
    hora_inicio?: string
    capacidad_maxima?: number
    tipo?: { nombre?: string } | { nombre?: string }[]
    entrenador?: { nombre_completo?: string } | { nombre_completo?: string }[]
  }
}

function nombreEntrenador(horario: SesionClase['horario']) {
  const e = horario?.entrenador
  if (!e) return null
  const p = Array.isArray(e) ? e[0] : e
  return p?.nombre_completo || null
}

function nombreTipo(horario: SesionClase['horario']) {
  const t = horario?.tipo
  if (!t) return 'Clase'
  const tipo = Array.isArray(t) ? t[0] : t
  return tipo?.nombre || 'Clase'
}

export function ModalReservarClaseAMiembro({
  abierto,
  onCerrar,
  miembroId,
  miembroNombre,
  gimnasioId,
  onExito,
}: ModalReservarClaseAMiembroProps) {
  const supabase = crearClienteSupabase()
  const [sesiones, setSesiones] = useState<SesionClase[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [yaReservadas, setYaReservadas] = useState<Set<string>>(new Set())
  const [miembroData, setMiembroData] = useState<any>(null)
  const [mostrarAlertaVencido, setMostrarAlertaVencido] = useState(false)

  const hoy = new Date().toISOString().split('T')[0]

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

  const cargarReservadas = useCallback(async () => {
    if (!miembroId) {
      setYaReservadas(new Set())
      return
    }
    const { data } = await supabase
      .from('reservas_clase')
      .select('sesion_id')
      .eq('miembro_id', miembroId)
      .in('estado', ['confirmada', 'reservada_entrenador'])

    const ids = new Set<string>()
    ;(data || []).forEach((r: { sesion_id: string | null }) => {
      if (r.sesion_id) ids.add(r.sesion_id)
    })
    setYaReservadas(ids)
  }, [miembroId, supabase])

  const cargarSesiones = useCallback(async () => {
    if (!gimnasioId) {
      setSesiones([])
      toast.error('No se encontró el gimnasio del miembro')
      return
    }
    setCargando(true)
    try {
      let query = supabase
        .from('sesiones_clase')
        .select(`
          id, fecha, estado, asistentes_count,
          horario:horarios_clase (
            hora_inicio, capacidad_maxima,
            tipo:tipos_clase (nombre),
            entrenador:perfiles (nombre_completo)
          )
        `)
        .eq('gimnasio_id', gimnasioId)
        .gte('fecha', hoy)
        .neq('estado', 'cancelada')
        .order('fecha', { ascending: true })
        .limit(40)

      const termino = busqueda.trim()

      const { data, error } = await query
      if (error) throw error

      let lista = (data || []) as SesionClase[]
      if (termino) {
        const t = termino.toLowerCase()
        lista = lista.filter((s) => nombreTipo(s.horario).toLowerCase().includes(t))
      }
      setSesiones(lista)
    } catch (err: unknown) {
      setSesiones([])
      const msg = err instanceof Error ? err.message : 'No se pudieron cargar las clases'
      toast.error(msg)
    } finally {
      setCargando(false)
    }
  }, [gimnasioId, busqueda, hoy, supabase])

  useEffect(() => {
    if (abierto && gimnasioId && miembroId) {
      cargarSesiones()
      cargarReservadas()
      cargarDatosMiembro()
    } else {
      setMostrarAlertaVencido(false)
      setMiembroData(null)
    }
  }, [abierto, gimnasioId, miembroId, cargarSesiones, cargarReservadas, cargarDatosMiembro])

  const sesionLlena = (s: SesionClase) => {
    const max = s.horario?.capacidad_maxima ?? 0
    const count = s.asistentes_count ?? 0
    return max > 0 && count >= max
  }

  const handleReservar = async (sesion: SesionClase) => {
    const esVencido = miembroData?.fin_membresia 
      ? new Date(miembroData.fin_membresia) < new Date()
      : true
    const esInactivo = miembroData?.estado === 'inactivo' || miembroData?.estado === 'suspendido'

    if (esVencido || esInactivo) {
      setMostrarAlertaVencido(true)
      return
    }

    if (yaReservadas.has(sesion.id)) {
      toast.error('Este miembro ya tiene reserva para esta clase')
      return
    }
    if (sesionLlena(sesion)) {
      toast.error('La clase está llena')
      return
    }

    setGuardando(true)
    try {
      const { data: existente } = await supabase
        .from('reservas_clase')
        .select('id')
        .eq('sesion_id', sesion.id)
        .eq('miembro_id', miembroId)
        .in('estado', ['confirmada', 'reservada_entrenador', 'lista_espera'])
        .maybeSingle()

      if (existente) {
        toast.error('Este miembro ya tiene una reserva para esta clase')
        await cargarReservadas()
        setGuardando(false)
        return
      }

      const { error: errInsert } = await supabase.from('reservas_clase').insert([
        {
          sesion_id: sesion.id,
          miembro_id: miembroId,
          gimnasio_id: gimnasioId,
          estado: 'reservada_entrenador',
        },
      ])

      if (errInsert) throw errInsert

      const nuevoConteo = (sesion.asistentes_count || 0) + 1
      await supabase
        .from('sesiones_clase')
        .update({ asistentes_count: nuevoConteo })
        .eq('id', sesion.id)

      // Crear notificación
      const { data: mData } = await supabase
        .from('miembros')
        .select('perfil_id')
        .eq('id', miembroId)
        .maybeSingle()

      if (mData?.perfil_id) {
        const nombreClase = nombreTipo(sesion.horario)
        await supabase.from('notificaciones').insert({
          usuario_id: mData.perfil_id,
          titulo: 'Clase asignada',
          cuerpo: `Tu entrenador te ha asignado a la clase de ${nombreClase} el día ${sesion.fecha}.`,
          tipo: 'sistema',
          leida: false,
        })
      }

      toast.success(`Reserva asignada para ${miembroNombre}`)
      await cargarReservadas()
      onExito?.()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al reservar la clase'
      toast.error(msg)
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
                  Reservar para miembro
                </span>
              </div>
              <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white leading-none">
                Elegir <span className="text-brand-primario">Clase</span>
              </h2>
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/30">
                Para: {miembroNombre}
              </p>
            </div>
            <button
              type="button"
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
              placeholder="Buscar por tipo de clase..."
            />
          </div>

          <div className="max-h-[280px] overflow-y-auto pr-2 space-y-2.5 relative z-10">
            {cargando && sesiones.length === 0 ? (
              Array(3)
                .fill(0)
                .map((_, i) => (
                  <div key={i} className="h-16 rounded-2xl bg-white/5 animate-pulse" />
                ))
            ) : sesiones.length > 0 ? (
              sesiones.map((sesion) => {
                const reservada = yaReservadas.has(sesion.id)
                const llena = sesionLlena(sesion)
                const bloqueada = reservada || llena
                return (
                  <div
                    key={sesion.id}
                    className={cn(
                      'p-4 rounded-2xl border flex items-center justify-between gap-3 transition-all',
                      bloqueada
                        ? 'border-brand-primario/30 bg-brand-primario/5 opacity-80'
                        : 'border-white/5 bg-white/[0.02] hover:border-white/15'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center text-brand-primario shrink-0">
                        <Calendar size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-white uppercase truncate">
                          {nombreTipo(sesion.horario)}
                        </p>
                        <p className="text-[9px] text-white/40 uppercase mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={10} /> {sesion.fecha}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock size={10} /> {sesion.horario?.hora_inicio?.slice(0, 5) || '--:--'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users size={10} /> {sesion.asistentes_count ?? 0}/
                            {sesion.horario?.capacidad_maxima ?? '—'}
                          </span>
                        </p>
                        {nombreEntrenador(sesion.horario) && (
                          <p className="text-[8px] text-white/25 uppercase mt-0.5 truncate">
                            {nombreEntrenador(sesion.horario)}
                          </p>
                        )}
                      </div>
                    </div>
                    {reservada ? (
                      <span className="flex items-center gap-1 text-[9px] font-black uppercase text-brand-primario shrink-0">
                        <Check size={14} /> Reservada
                      </span>
                    ) : llena ? (
                      <span className="text-[9px] font-black uppercase text-white/30 shrink-0">Llena</span>
                    ) : (
                      <button
                        type="button"
                        disabled={guardando}
                        onClick={() => handleReservar(sesion)}
                        className="w-9 h-9 rounded-xl bg-brand-primario/10 border border-brand-primario/20 text-brand-primario hover:bg-brand-primario/20 flex items-center justify-center shrink-0 disabled:opacity-40"
                        title="Reservar clase"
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
                <p className="text-xs font-bold uppercase tracking-widest">Sin clases disponibles</p>
                <p className="text-[9px] text-white/30 mt-2 max-w-xs mx-auto">
                  Crea sesiones en el módulo Clases o revisa fechas futuras
                </p>
              </div>
            )}
          </div>

          <p className="text-[9px] text-white/25 uppercase tracking-widest text-center mt-4 relative z-10">
            Solo se reserva para este miembro · no se duplica la misma sesión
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
                  El miembro <strong className="text-white">{miembroNombre}</strong> tiene su plan vencido o inactivo (Fecha fin: {miembroData?.fin_membresia || 'Sin registro'}). Por motivos de seguridad operativa no se le puede asignar a esta clase.
                </p>
                <div className="flex flex-col gap-3 w-full max-w-xs">
                  <button
                    type="button"
                    onClick={() => {
                      const telefono = miembroData?.telefono?.replace(/[^0-9]/g, '') || ''
                      const msg = encodeURIComponent(`Hola ${miembroNombre}, te escribimos de Zenith Gym. Detectamos que tu membresía se encuentra vencida (${miembroData?.fin_membresia || 'Sin registro'}), por lo cual no hemos podido asignarte a la clase solicitada. Por favor contáctanos para reactivar tu acceso. ¡Gracias!`)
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
