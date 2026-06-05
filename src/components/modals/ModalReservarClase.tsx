'use client'

/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/immutability */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Search, UserCheck, ShieldAlert, Calendar, Clock, Users, UserMinus, Plus, CheckCircle2, XCircle, AlertCircle } from 'lucide-react'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { ModalConfirmacionEliminar } from './ModalConfirmacionEliminar'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface ModalReservarClaseProps {
  abierto: boolean
  onCerrar: () => void
  sesion: any
  gimnasioId: string
  onExito?: () => void
}

type EstadoReserva = 'confirmada' | 'lista_espera' | 'cancelada' | 'asistio' | 'no_asistio' | 'reservada_entrenador'

export function ModalReservarClase({ abierto, onCerrar, sesion, gimnasioId, onExito }: ModalReservarClaseProps) {
  const supabase = crearClienteSupabase()
  const [seccion, setSeccion] = useState<'reservar' | 'registrados'>('reservar')
  const [miembros, setMiembros] = useState<any[]>([])
  const [registrados, setRegistrados] = useState<any[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(false)
  const [cargandoRegistrados, setCargandoRegistrados] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [marcandoPresente, setMarcandoPresente] = useState<string | null>(null)
  const [reservaAEliminar, setReservaAEliminar] = useState<{ id: string; nombre: string } | null>(null)
  
  // Estados para cambiar entrenador
  const [editandoEntrenador, setEditandoEntrenador] = useState(false)
  const [entrenadores, setEntrenadores] = useState<any[]>([])
  const [cargandoEntrenadores, setCargandoEntrenadores] = useState(false)

  // Cargar miembros disponibles para reservar
  useEffect(() => {
    if (abierto && gimnasioId && seccion === 'reservar') {
      buscarMiembros()
    }
  }, [abierto, busqueda, gimnasioId, seccion])

  // Cargar miembros registrados en la sesión
  useEffect(() => {
    if (abierto && sesion?.id) {
      cargarRegistrados()
    }
  }, [abierto, sesion?.id])

  const buscarMiembros = async () => {
    setCargando(true)
    try {
      const { data, error } = await supabase
        .from('miembros')
        .select('id, codigo_miembro, perfiles:perfiles!miembros_perfil_id_fkey(nombre_completo, email, url_avatar)')
        .eq('gimnasio_id', gimnasioId)
        .eq('estado', 'activo')
        .order('creado_en', { ascending: false })
        .limit(80)

      if (error) throw error

      const termino = busqueda.trim().toLowerCase()
      const filtrados = termino
        ? (data || []).filter((miembro: any) => {
            const perfil = Array.isArray(miembro.perfiles) ? miembro.perfiles[0] : miembro.perfiles
            const nombre = perfil?.nombre_completo?.toLowerCase() || ''
            const codigo = miembro.codigo_miembro?.toLowerCase() || ''
            const email = perfil?.email?.toLowerCase() || ''
            return nombre.includes(termino) || codigo.includes(termino) || email.includes(termino)
          })
        : data || []

      setMiembros(filtrados.slice(0, 20))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al cargar miembros activos')
      setMiembros([])
    } finally {
      setCargando(false)
    }
  }

  const cargarRegistrados = async () => {
    if (!sesion?.id) return
    setCargandoRegistrados(true)
    try {
      const { data, error } = await supabase
        .from('reservas_clase')
        .select(`
          id,
          miembro_id,
          estado,
          hizo_checkin,
          checkin_en,
          miembros (
            codigo_miembro,
            perfiles!miembros_perfil_id_fkey (
              nombre_completo,
              email,
              url_avatar
            )
          )
        `)
        .eq('sesion_id', sesion.id)
        .in('estado', ['confirmada', 'asistio', 'no_asistio', 'lista_espera', 'reservada_entrenador'])

      if (error) throw error
      setRegistrados(data || [])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al cargar reservas')
    } finally {
      setCargandoRegistrados(false)
    }
  }

  const cargarEntrenadores = async () => {
    setCargandoEntrenadores(true)
    try {
      const { data, error } = await supabase
        .from('trainers')
        .select('id, perfil_id, perfil:perfiles(nombre_completo)')
        .is('deleted_at', null)
        .eq('gimnasio_id', gimnasioId)
        
      if (error) throw error
      setEntrenadores(data || [])
    } catch {
      toast.error('Error al cargar entrenadores')
    } finally {
      setCargandoEntrenadores(false)
    }
  }

  const handleCambiarEntrenador = async (entrenadorId: string) => {
    if (!sesion?.horario?.id) return
    setGuardando(true)
    try {
      const { error } = await supabase
        .from('horarios_clase')
        .update({ entrenador_id: entrenadorId })
        .eq('id', sesion.horario.id)

      if (error) throw error
      
      setEditandoEntrenador(false)
      toast.success('Entrenador actualizado con éxito')
      onExito?.()
    } catch {
      toast.error('Error al actualizar el entrenador')
    } finally {
      setGuardando(false)
    }
  }

  const handleReservar = async (miembroId: string, nombreMiembro: string) => {
    if (!sesion?.id) return
    setGuardando(true)
    try {
      // 1. Verificar si ya tiene una reserva para esta sesión
      const { data: existente } = await supabase
        .from('reservas_clase')
        .select('id')
        .eq('sesion_id', sesion.id)
        .eq('miembro_id', miembroId)
        .maybeSingle()

      if (existente) {
        toast.error('Este miembro ya tiene una reserva para esta clase')
        setGuardando(false)
        return
      }

      // 2. Insertar reserva
      const { error: errInsert } = await supabase
        .from('reservas_clase')
        .insert([{
          sesion_id: sesion.id,
          miembro_id: miembroId,
          gimnasio_id: gimnasioId,
          estado: 'reservada_entrenador'
        }])

      if (errInsert) throw errInsert

      // 3. Crear notificación
      const { data: miembroData } = await supabase
        .from('miembros')
        .select('perfil_id')
        .eq('id', miembroId)
        .maybeSingle()

      if (miembroData?.perfil_id) {
        const nombreClase = sesion.horario?.tipo?.nombre || 'Clase'
        await supabase.from('notificaciones').insert({
          usuario_id: miembroData.perfil_id,
          titulo: 'Clase asignada',
          cuerpo: `Tu entrenador te ha asignado a la clase de ${nombreClase} el día ${sesion.fecha}.`,
          tipo: 'sistema',
          leida: false,
        })
      }

      toast.success(`Cupo reservado con éxito para ${nombreMiembro}`)
      cargarRegistrados()
      onExito?.()
    } catch (error: any) {
      toast.error(error?.message || 'Error al realizar la reserva')
    } finally {
      setGuardando(false)
    }
  }

  const handleMarcarPresente = async (reservaId: string, miembroId: string, nombreMiembro: string) => {
    setMarcandoPresente(reservaId)
    try {
      const { error } = await supabase
        .from('reservas_clase')
        .update({ estado: 'asistio' })
        .eq('id', reservaId)

      if (error) throw error

      toast.success(`✓ ${nombreMiembro} marcado como PRESENTE`)
      
      cargarRegistrados()
      onExito?.()
    } catch (error: any) {
      toast.error(error?.message || 'Error al marcar asistencia')
    } finally {
      setMarcandoPresente(null)
    }
  }

  const handleMarcarNoAsistio = async (reservaId: string, nombreMiembro: string) => {
    setMarcandoPresente(reservaId)
    try {
      const { error } = await supabase
        .from('reservas_clase')
        .update({ estado: 'no_asistio' })
        .eq('id', reservaId)

      if (error) throw error
      toast.success(`${nombreMiembro} marcado como ausente`)
      cargarRegistrados()
      onExito?.()
    } catch (error: any) {
      toast.error(error?.message || 'Error al marcar ausencia')
    } finally {
      setMarcandoPresente(null)
    }
  }

  const handleRemoverClick = (reservaId: string, miembroNombre: string) => {
    setReservaAEliminar({ id: reservaId, nombre: miembroNombre })
  }

  const handleRemoverConfirmado = async () => {
    if (!reservaAEliminar || !sesion?.id) return
    setGuardando(true)
    try {
      // 1. Eliminar la reserva
      const { error: errDel } = await supabase
        .from('reservas_clase')
        .delete()
        .eq('id', reservaAEliminar.id)

      if (errDel) throw errDel

      toast.success(`${reservaAEliminar.nombre} ha sido removido de la clase`)
      cargarRegistrados()
      onExito?.()
    } catch (error: any) {
      toast.error(error?.message || 'Error al remover miembro')
    } finally {
      setGuardando(false)
      setReservaAEliminar(null)
    }
  }

  // Badge de estado para reservas
  const EstadoBadge = ({ estado }: { estado: EstadoReserva }) => {
    const config = {
      confirmada: { label: 'Miembro confirmado / Estará presente', className: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25', icon: <CheckCircle2 size={10} /> },
      reservada_entrenador: { label: 'Reservada por entrenador', className: 'bg-blue-500/10 text-blue-400 border-blue-500/25', icon: <AlertCircle size={10} /> },
      asistio: { label: 'Presente', className: 'bg-green-500/10 text-green-400 border-green-500/25', icon: <CheckCircle2 size={10} /> },
      no_asistio: { label: 'Ausente', className: 'bg-red-500/10 text-red-400 border-red-500/25', icon: <XCircle size={10} /> },
      lista_espera: { label: 'Lista Espera', className: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25', icon: <Clock size={10} /> },
      cancelada: { label: 'Cancelada', className: 'bg-white/5 text-white/30 border-white/10', icon: <XCircle size={10} /> },
    }
    const c = config[estado] || config.confirmada
    return (
      <span className={cn('flex items-center gap-1 text-[8px] font-black uppercase tracking-wider px-2.5 py-1.5 rounded-md border', c.className)}>
        {c.icon} {c.label}
      </span>
    )
  }

  // Conteos por estado
  const presentes = registrados.filter(r => r.estado === 'asistio').length
  const confirmados = registrados.filter(r => r.estado === 'confirmada').length
  const ausentes = registrados.filter(r => r.estado === 'no_asistio').length
  const reservadasEntrenador = registrados.filter(r => r.estado === 'reservada_entrenador').length

  return (
    <>
      <AnimatePresence>
        {abierto && sesion && (
          <div key="modal-reservar-clase-container" className="fixed inset-0 z-[100] flex items-center justify-center p-4">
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
              className="relative w-full max-w-lg bg-black/40 border border-white/10 p-8 md:p-10 rounded-[40px] shadow-[0_30px_100px_rgba(0,0,0,0.8)] overflow-hidden backdrop-blur-2xl"
            >
          {/* LUCES GRADIENTES DE FONDO */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-brand-primario/10 rounded-full blur-[120px] -z-10 animate-pulse" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-red-500/5 rounded-full blur-[100px] -z-10" />

          {/* CABECERA */}
          <div className="flex justify-between items-center mb-8">
            <div className="space-y-1.5">
              <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white leading-none">
                Gestión de <span className="text-[var(--brand-primario)]">Clase</span>
              </h2>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30">
                Reservas y Control de Asistencia
              </p>
            </div>
            <button 
              onClick={onCerrar} 
              className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
            >
              <X size={20} className="group-hover:rotate-90 transition-transform text-white" />
            </button>
          </div>

            {/* DETALLES DE LA SESIÓN (HUD TICKET) */}
          <div className="relative p-6 bg-white/[0.02] border border-white/10 rounded-3xl mb-8 overflow-hidden backdrop-blur-md">
            <div className="absolute top-0 right-0 w-24 h-24 bg-brand-primario/5 rounded-full blur-2xl -z-10" />
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-brand-primario/80 bg-brand-primario/10 px-3 py-1 rounded-full border border-brand-primario/20">
                  {sesion.horario?.tipo?.nombre}
                </span>
                <span className="text-[10px] font-mono font-bold text-white/40 uppercase">
                  ID: {sesion.id.slice(0, 8)}
                </span>
              </div>
              
              <div className="h-px bg-white/5" />

              <div className="grid grid-cols-3 gap-4 text-left">
                <div>
                  <p className="text-[8px] font-black uppercase tracking-wider text-white/30 mb-1 flex items-center gap-1"><Calendar size={10} /> Fecha</p>
                  <p className="text-xs font-bold text-white/90">{sesion.fecha}</p>
                </div>
                <div>
                  <p className="text-[8px] font-black uppercase tracking-wider text-white/30 mb-1 flex items-center gap-1"><Clock size={10} /> Horario</p>
                  <p className="text-xs font-bold text-white/90">
                    {sesion.horario?.hora_inicio?.slice(0, 5)}
                    {sesion.horario?.hora_fin ? ` — ${sesion.horario.hora_fin.slice(0, 5)}` : ''} HS
                  </p>
                </div>
                <div>
                  <p className="text-[8px] font-black uppercase tracking-wider text-white/30 mb-1 flex items-center gap-1"><Users size={10} /> Aforo</p>
                  <p className="text-xs font-bold text-white/90">
                    <span className="text-brand-primario">{sesion.asistentes_count || 0}</span>
                    <span className="text-white/20"> / {sesion.horario?.capacidad_maxima}</span>
                  </p>
                </div>
              </div>

              {/* Marcadores de estado rápidos */}
              {registrados.length > 0 && (
                <div className="flex items-center gap-3 pt-1">
                  <div className="flex items-center gap-1.5 text-[9px] font-black">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-white/40">{presentes} presentes</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[9px] font-black">
                    <div className="w-2 h-2 rounded-full bg-yellow-500" />
                    <span className="text-white/40">{confirmados} confirmados</span>
                  </div>
                  {reservadasEntrenador > 0 && (
                    <div className="flex items-center gap-1.5 text-[9px] font-black">
                      <div className="w-2 h-2 rounded-full bg-blue-500" />
                      <span className="text-white/40">{reservadasEntrenador} asignadas</span>
                    </div>
                  )}
                  {ausentes > 0 && (
                    <div className="flex items-center gap-1.5 text-[9px] font-black">
                      <div className="w-2 h-2 rounded-full bg-red-500" />
                      <span className="text-white/40">{ausentes} ausentes</span>
                    </div>
                  )}
                </div>
              )}
              
              {/* Asignación de Entrenador */}
              <div className="pt-2">
                <p className="text-[8px] font-black uppercase tracking-wider text-white/30 mb-1 flex items-center gap-1"><UserCheck size={10} /> Entrenador Asignado</p>
                <div className="flex items-center gap-2">
                  {(() => {
                    const entrenadorData = sesion.horario?.entrenador
                    const nombreEntrenador = Array.isArray(entrenadorData) ? entrenadorData[0]?.nombre_completo : (entrenadorData?.nombre_completo || entrenadorData?.nombre)

                    return editandoEntrenador ? (
                    <div className="w-full flex items-center gap-2">
                      <select 
                        className="flex-1 bg-white/[0.05] border border-white/20 rounded-xl px-3 py-1.5 text-xs font-bold text-white focus:border-brand-primario/50 outline-none uppercase"
                        disabled={cargandoEntrenadores || guardando}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val) {
                            handleCambiarEntrenador(val)
                          }
                        }}
                        defaultValue=""
                      >
                        <option value="" disabled className="text-black">Seleccione...</option>
                        {entrenadores.map(e => (
                          <option key={e.id} value={e.perfil_id} className="text-black">{e.perfil?.nombre_completo}</option>
                        ))}
                      </select>
                      <button 
                        onClick={() => setEditandoEntrenador(false)}
                        className="text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white transition-colors p-1"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-xs font-bold text-white">
                        {nombreEntrenador || 'Sin asignar'}
                      </span>
                      <button 
                        onClick={() => {
                          setEditandoEntrenador(true)
                          if (entrenadores.length === 0) cargarEntrenadores()
                        }}
                        className="ml-auto text-[10px] font-black uppercase tracking-widest text-brand-primario hover:text-brand-primario/80 transition-colors"
                      >
                        Cambiar
                      </button>
                    </>
                  );
                  })()}
                </div>
              </div>
            </div>
          </div>

          {/* NAVEGACIÓN POR PESTAÑAS CON DESLIZADOR ANIMADO */}
          <div className="relative grid grid-cols-2 gap-2 p-1.5 bg-white/5 rounded-2xl border border-white/5 mb-8">
            <button
              onClick={() => setSeccion('reservar')}
              className="relative py-3.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 outline-none select-none"
            >
              {seccion === 'reservar' && (
                <motion.div 
                  layoutId="activeTabSlider" 
                  className="absolute inset-0 bg-brand-primario rounded-xl shadow-[0_10px_25px_rgba(var(--brand-primario-rgb),0.3)]" 
                  transition={{ type: "spring", stiffness: 350, damping: 28 }}
                />
              )}
              <span className={cn(
                "relative z-10 font-black transition-colors duration-300 flex items-center gap-2",
                seccion === 'reservar' ? "text-black" : "text-white/50 hover:text-white/80"
              )}>
                <Plus size={14} /> Reservar Cupo
              </span>
            </button>
            <button
              onClick={() => setSeccion('registrados')}
              className="relative py-3.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 outline-none select-none"
            >
              {seccion === 'registrados' && (
                <motion.div 
                  layoutId="activeTabSlider" 
                  className="absolute inset-0 bg-brand-primario rounded-xl shadow-[0_10px_25px_rgba(var(--brand-primario-rgb),0.3)]" 
                  transition={{ type: "spring", stiffness: 350, damping: 28 }}
                />
              )}
              <span className={cn(
                "relative z-10 font-black transition-colors duration-300 flex items-center gap-2",
                seccion === 'registrados' ? "text-black" : "text-white/50 hover:text-white/80"
              )}>
                <Users size={14} /> Inscritos ({registrados.length})
              </span>
            </button>
          </div>

          {/* CONTENIDO DE PESTAÑAS */}
          <div className="min-h-[260px] flex flex-col justify-between">
            {seccion === 'reservar' ? (
              <div className="space-y-5">
                {/* BUSCADOR */}
                <div className="relative group">
                  <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                    <Search className="text-brand-primario" size={16} />
                  </div>
                  <input
                    type="text"
                    value={busqueda}
                    onChange={e => setBusqueda(e.target.value)}
                    className="w-full bg-white/[0.02] border border-white/10 rounded-2xl pl-16 pr-6 h-14 text-xs font-bold text-white placeholder:text-white/20 focus:border-brand-primario/30 focus:bg-white/[0.04] transition-all outline-none uppercase tracking-widest"
                    placeholder="Buscar miembro por nombre o código..."
                  />
                </div>

                {/* LISTADO DE MIEMBROS PARA RESERVAR */}
                <div className="max-h-[220px] overflow-y-auto pr-2 space-y-2.5 scrollbar-thin scrollbar-thumb-white/10">
                  {cargando && miembros.length === 0 ? (
                    Array(3).fill(0).map((_, i) => (
                      <div key={i} className="h-16 rounded-2xl bg-white/5 border border-white/5 animate-pulse" />
                    ))
                  ) : miembros.length > 0 ? (
                    miembros.map((miembro) => {
                      const perfil = Array.isArray(miembro.perfiles) ? miembro.perfiles[0] : miembro.perfiles
                      const nombre = perfil?.nombre_completo || 'Sin nombre'
                      const estaInscrito = registrados.some(r => r.miembro_id === miembro.id)
                      const iniciales = nombre.split(' ').map((n: string) => n[0]).slice(0, 2).join('')

                      return (
                        <motion.div
                          key={miembro.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          onClick={() => !guardando && !estaInscrito && handleReservar(miembro.id, nombre)}
                          className={cn(
                            "p-3 rounded-2xl flex items-center justify-between border transition-all duration-350 group",
                            estaInscrito 
                              ? "bg-white/[0.01] border-white/5 opacity-40 cursor-not-allowed" 
                              : "bg-white/[0.02] border-white/10 hover:border-brand-primario/30 hover:bg-brand-primario/[0.02] cursor-pointer active:scale-[0.98]"
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs border uppercase shadow-sm",
                              estaInscrito
                                ? "bg-white/5 text-white/20 border-white/5"
                                : "bg-brand-primario/10 text-brand-primario border-brand-primario/20 group-hover:bg-brand-primario group-hover:text-black transition-all"
                            )}>
                              {iniciales}
                            </div>
                            <div className="text-left">
                              <p className="text-xs font-bold text-white uppercase group-hover:text-brand-primario transition-colors">
                                {nombre}
                              </p>
                              <p className="text-[9px] font-mono text-white/40 tracking-wider">
                                {miembro.codigo_miembro}
                              </p>
                            </div>
                          </div>
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center transition-all">
                            {estaInscrito ? (
                              <span className="text-[8px] font-black uppercase tracking-wider text-brand-primario/60 bg-brand-primario/10 px-2.5 py-1.5 rounded-md border border-brand-primario/25">Inscrito</span>
                            ) : (
                              <div className="w-8 h-8 rounded-lg bg-white/5 text-white/40 flex items-center justify-center opacity-0 group-hover:opacity-100 group-hover:bg-brand-primario group-hover:text-black transition-all">
                                <Plus size={14} />
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )
                    })
                  ) : (
                    <div className="text-center py-10 opacity-30 text-xs flex flex-col items-center justify-center">
                      <ShieldAlert className="mb-3 text-white/40" size={36} />
                      No se encontraron miembros activos
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* LISTADO DE INSCRITOS CON ESTADOS */}
                <div className="max-h-[320px] overflow-y-auto pr-2 space-y-2.5 scrollbar-thin scrollbar-thumb-white/10">
                  {cargandoRegistrados ? (
                    Array(2).fill(0).map((_, i) => (
                      <div key={i} className="h-20 rounded-2xl bg-white/5 border border-white/5 animate-pulse" />
                    ))
                  ) : registrados.length > 0 ? (
                    registrados.map((reserva) => {
                      const miembro = reserva.miembros
                      const perfil = miembro?.perfiles
                      const nombre = perfil?.nombre_completo || 'Sin nombre'
                      const iniciales = nombre.split(' ').map((n: string) => n[0]).slice(0, 2).join('')
                      const esPresente = reserva.estado === 'asistio'
                      const esAusente = reserva.estado === 'no_asistio'
                      const esMarcando = marcandoPresente === reserva.id

                      return (
                        <motion.div
                          key={reserva.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={cn(
                            "p-3 rounded-2xl flex items-center justify-between border transition-all",
                            esPresente ? "bg-green-500/[0.03] border-green-500/20" : esAusente ? "bg-red-500/[0.03] border-red-500/15" : "bg-white/[0.02] border-white/10 hover:bg-white/[0.04]"
                          )}
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className={cn(
                              "w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs border uppercase shadow-sm shrink-0",
                              esPresente ? "bg-green-500/15 text-green-400 border-green-500/25" : esAusente ? "bg-red-500/10 text-red-400 border-red-500/20" : "bg-brand-primario/10 text-brand-primario border-brand-primario/25"
                            )}>
                              {iniciales}
                            </div>
                            <div className="text-left min-w-0">
                              <p className="text-xs font-bold text-white uppercase truncate">{nombre}</p>
                              <p className="text-[9px] font-mono text-white/40 tracking-wider">{miembro?.codigo_miembro}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 ml-2 shrink-0">
                            <EstadoBadge estado={reserva.estado as EstadoReserva} />
                            
                            {/* Botones de acción: solo si no está ya marcado */}
                            {!esPresente && !esAusente && (
                              <div className="flex gap-1.5">
                                <button
                                  onClick={() => !esMarcando && handleMarcarPresente(reserva.id, reserva.miembro_id, nombre)}
                                  disabled={esMarcando}
                                  title="Marcar Presente"
                                  className="w-8 h-8 rounded-lg bg-green-500/10 hover:bg-green-500/25 border border-green-500/20 text-green-400 flex items-center justify-center transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                                >
                                  {esMarcando ? <div className="w-3 h-3 border-2 border-green-400/40 border-t-green-400 rounded-full animate-spin" /> : <CheckCircle2 size={13} />}
                                </button>
                                <button
                                  onClick={() => !esMarcando && handleMarcarNoAsistio(reserva.id, nombre)}
                                  disabled={esMarcando}
                                  title="Marcar Ausente"
                                  className="w-8 h-8 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 flex items-center justify-center transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                                >
                                  <XCircle size={13} />
                                </button>
                              </div>
                            )}
                            
                            {/* Botón para revertir si ya está marcado */}
                            {(esPresente || esAusente) && (
                              <button
                                onClick={() => !guardando && handleRemoverClick(reserva.id, nombre)}
                                disabled={guardando}
                                title="Remover de la clase"
                                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/30 hover:text-white flex items-center justify-center transition-all"
                              >
                                <UserMinus size={13} />
                              </button>
                            )}
                            
                            {/* Remover si está confirmado */}
                            {!esPresente && !esAusente && (
                              <button
                                onClick={() => !guardando && handleRemoverClick(reserva.id, nombre)}
                                disabled={guardando}
                                title="Remover de la clase"
                                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-red-500/15 border border-white/10 hover:border-red-500/20 text-white/20 hover:text-red-400 flex items-center justify-center transition-all"
                              >
                                <UserMinus size={13} />
                              </button>
                            )}
                          </div>
                        </motion.div>
                      )
                    })
                  ) : (
                    <div className="text-center py-12 opacity-30 text-xs flex flex-col items-center justify-center">
                      <Users className="mb-3 text-white/40 animate-pulse" size={38} />
                      Aún no hay miembros inscritos en esta clase
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* BOTÓN CERRAR */}
            <div className="flex gap-4 pt-6 mt-6 border-t border-white/5">
              <button
                type="button"
                onClick={onCerrar}
                className="w-full h-14 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/15 text-[10px] font-black uppercase tracking-widest text-white/50 transition-all active:scale-95"
              >
                Cerrar Panel
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>

      <ModalConfirmacionEliminar
        isOpen={!!reservaAEliminar}
        onClose={() => setReservaAEliminar(null)}
        onConfirm={handleRemoverConfirmado}
        titulo="Remover Miembro"
        mensaje={`¿Estás seguro de que deseas remover a ${reservaAEliminar?.nombre || ''} de esta clase?`}
        consejos={[
          "Se liberará un cupo de forma inmediata en esta sesión.",
          "El miembro ya no figurará en la lista de reservas ni en el listado de asistencia para esta fecha."
        ]}
        botonConfirmarText="Remover Miembro"
      />
    </>
  )
}
