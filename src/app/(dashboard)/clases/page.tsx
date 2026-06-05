'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Calendar as CalendarIcon, 
  Users, 
  Search, 
  Plus, 
  ChevronRight,
  Target,
  Flame,
  Filter,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { ModalNuevaClase } from '@/components/modals/ModalNuevaClase'
import { ModalReservarClase } from '@/components/modals/ModalReservarClase'
import { ModalConfirmacionEliminar } from '@/components/modals/ModalConfirmacionEliminar'
import { ModalDetalleClase } from '@/components/modals/ModalDetalleClase'
import { ModalEditarClase } from '@/components/modals/ModalEditarClase'
import SesionClaseCard from '@/components/clases/SesionClaseCard'
import { useAuthStore } from '@/store/useAuthStore'
import { toast } from 'sonner'
import { LayoutGrid, List as ListIcon } from 'lucide-react'

export default function PaginaClases() {
  const supabase = crearClienteSupabase()
  const { perfil } = useAuthStore()
  const [sesiones, setSesiones] = useState<any[]>([])
  const [cargando, setCargando] = useState(true)
  const [modalAbierto, setModalAbierto] = useState(false)
  const [modalReservarAbierto, setModalReservarAbierto] = useState(false)
  const [sesionSeleccionada, setSesionSeleccionada] = useState<any>(null)
  const [sesionAEliminar, setSesionAEliminar] = useState<any>(null)
  const [sesionDetalle, setSesionDetalle] = useState<any>(null)
  const [sesionAEditar, setSesionAEditar] = useState<any>(null)
  const [fechaSeleccionada, setFechaSeleccionada] = useState(() => {
    const localNow = new Date(Date.now() - 5 * 60 * 60 * 1000)
    return localNow.toISOString().split('T')[0]
  })
  const [busqueda, setBusqueda] = useState('')
  const [vista, setVista] = useState<'grid' | 'list' | 'calendar'>('grid')
  const [sesionesMensuales, setSesionesMensuales] = useState<any[]>([])

  const cargarClases = useCallback(async () => {
    if (!perfil?.gimnasio_id) return
    setCargando(true)
    try {
      const { data, error } = await supabase
        .from('sesiones_clase')
        .select(`
          *,
          horario:horarios_clase (
            *,
            tipo:tipos_clase (*),
            entrenador:perfiles (id, nombre_completo)
          )
        `)
        .eq('gimnasio_id', perfil.gimnasio_id)
        .eq('fecha', fechaSeleccionada)
        .order('horario(hora_inicio)', { ascending: true })

      if (error) throw error
      setSesiones(data || [])
    } catch (err) {
      console.error(err)
      toast.error('Error al cargar clases')
    } finally {
      setCargando(false)
    }
  }, [supabase, fechaSeleccionada, perfil?.gimnasio_id])

  const cargarClasesMensuales = useCallback(async () => {
    if (vista !== 'calendar' || !perfil?.gimnasio_id) return
    try {
      const year = parseInt(fechaSeleccionada.split('-')[0])
      const month = parseInt(fechaSeleccionada.split('-')[1])
      const firstDay = new Date(year, month - 1, 1).toISOString().split('T')[0]
      const lastDay = new Date(year, month, 0).toISOString().split('T')[0]

      const { data, error } = await supabase
        .from('sesiones_clase')
        .select(`*, horario:horarios_clase (*, tipo:tipos_clase (*), entrenador:perfiles (id, nombre_completo))`)
        .eq('gimnasio_id', perfil.gimnasio_id)
        .gte('fecha', firstDay)
        .lte('fecha', lastDay)

      if (!error && data) {
        setSesionesMensuales(data)
      }
    } catch (err) {
      console.error(err)
    }
  }, [supabase, fechaSeleccionada, vista, perfil?.gimnasio_id])

  useEffect(() => {
    cargarClases()
  }, [cargarClases])

  useEffect(() => {
    cargarClasesMensuales()
  }, [cargarClasesMensuales])

  const reservarCupo = (sesion: any) => {
    setSesionSeleccionada(sesion)
    setModalReservarAbierto(true)
  }

  const eliminarSesion = async () => {
    if (!sesionAEliminar) return
    try {
      // 1. Eliminar reservas asociadas
      const { error: errorReservas } = await supabase
        .from('reservas_clase')
        .delete()
        .eq('sesion_id', sesionAEliminar.id)
      
      if (errorReservas) throw errorReservas

      // 2. Eliminar sesión
      const { error: errorSesion } = await supabase
        .from('sesiones_clase')
        .delete()
        .eq('id', sesionAEliminar.id)
      
      if (errorSesion) throw errorSesion

      toast.success('Sesión de clase eliminada correctamente')
      cargarClases()
    } catch (err) {
      console.error(err)
      toast.error('Error al eliminar la sesión de clase')
    }
  }

  const finalizarClase = async (sesion: any) => {
    try {
      const { error } = await supabase
        .from('sesiones_clase')
        .update({ estado: 'completada' }) // O el estado que manejes, e.g., 'completada'
        .eq('id', sesion.id)

      if (error) throw error
      
      toast.success('Clase finalizada con éxito')
      cargarClases()
      cargarClasesMensuales()
    } catch (err) {
      console.error(err)
      toast.error('Error al finalizar la clase')
    }
  }

  const sesionesFiltradas = sesiones.filter(s => 
    s.horario?.tipo?.nombre?.toLowerCase().includes(busqueda.toLowerCase())
  )

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <motion.h1 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-4xl font-black italic uppercase tracking-tighter"
            style={{ color: 'var(--texto-primario)' }}
          >
            Horario de <span style={{ color: 'var(--brand-primario)' }}>Clases</span>
          </motion.h1>
          <p className="text-sm opacity-60 font-medium" style={{ color: 'var(--texto-secundario)' }}>
            Gestión y reservas de sesiones grupales
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={() => setModalAbierto(true)} className="btn-premium px-6 py-3 h-12">
            <Plus size={18} />
            Programar Clase
          </button>
        </div>
      </div>

      <ModalNuevaClase 
        abierto={modalAbierto}
        onCerrar={() => setModalAbierto(false)}
        onExito={cargarClases}
      />

      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40">
            <Search size={18} />
          </div>
          <input 
            type="text" 
            placeholder="Buscar clase..."
            className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-12 pr-4 h-12 text-sm font-medium text-white placeholder:text-white/30 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto">
          <input 
            type="date" 
            className="input-zenith w-full md:w-48 h-12"
            value={fechaSeleccionada}
            onChange={e => setFechaSeleccionada(e.target.value)}
          />
          
          <div className="flex items-center h-12 bg-white/[0.03] p-1 rounded-2xl border border-white/10">
            <button 
              onClick={() => setVista('grid')} 
              className={cn("p-2 rounded-xl transition-all h-full aspect-square flex items-center justify-center", vista === 'grid' ? "bg-white/10 text-white shadow-sm" : "text-white/40 hover:text-white/60")}
            >
              <LayoutGrid size={18} />
            </button>
            <button 
              onClick={() => setVista('list')} 
              className={cn("p-2 rounded-xl transition-all h-full aspect-square flex items-center justify-center", vista === 'list' ? "bg-white/10 text-white shadow-sm" : "text-white/40 hover:text-white/60")}
            >
              <ListIcon size={18} />
            </button>
            <button 
              onClick={() => setVista('calendar')} 
              className={cn("p-2 rounded-xl transition-all h-full aspect-square flex items-center justify-center", vista === 'calendar' ? "bg-white/10 text-white shadow-sm" : "text-white/40 hover:text-white/60")}
            >
              <CalendarIcon size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="relative">
        {vista === 'calendar' ? (
          <div className="bg-[#0a0a0a] border border-white/5 rounded-3xl p-6 overflow-x-auto">
            <div className="min-w-[800px]">
              <div className="grid grid-cols-7 gap-4 mb-4">
                {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(d => (
                  <div key={d} className="text-center text-[10px] font-black uppercase tracking-widest text-white/40">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-4">
                {(() => {
                  const year = parseInt(fechaSeleccionada.split('-')[0])
                  const month = parseInt(fechaSeleccionada.split('-')[1])
                  const firstDate = new Date(year, month - 1, 1)
                  const lastDate = new Date(year, month, 0)
                  const daysInMonth = lastDate.getDate()
                  const startingDay = firstDate.getDay() === 0 ? 6 : firstDate.getDay() - 1 // 0 = Lunes, 6 = Domingo
                  
                  const cells = []
                  for (let i = 0; i < startingDay; i++) {
                    cells.push(<div key={`empty-${i}`} className="min-h-[120px] rounded-2xl bg-white/[0.02] border border-white/[0.02]" />)
                  }
                  
                  for (let d = 1; d <= daysInMonth; d++) {
                    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
                    const classesOnDay = sesionesMensuales.filter(s => s.fecha === dateStr).sort((a,b) => a.horario?.hora_inicio.localeCompare(b.horario?.hora_inicio))
                    const isSelected = dateStr === fechaSeleccionada
                    const isToday = dateStr === new Date().toISOString().split('T')[0]
                    
                    cells.push(
                      <div 
                        key={d} 
                        onClick={() => setFechaSeleccionada(dateStr)}
                        className={cn(
                          "min-h-[120px] rounded-2xl p-3 border transition-all cursor-pointer flex flex-col gap-2",
                          isSelected ? "bg-brand-primario/5 border-brand-primario/30" : isToday ? "bg-white/5 border-white/20" : "bg-white/[0.03] border-white/[0.05] hover:border-white/20"
                        )}
                      >
                        <div className="flex justify-between items-center">
                          <span className={cn("text-sm font-bold", isSelected ? "text-brand-primario" : "text-white/60")}>{d}</span>
                          {classesOnDay.length > 0 && (
                            <span className="text-[9px] font-black uppercase tracking-widest bg-white/10 px-2 py-0.5 rounded text-white/70">{classesOnDay.length} clases</span>
                          )}
                        </div>
                        <div className="flex-1 space-y-1.5 overflow-y-auto no-scrollbar">
                          {classesOnDay.map(s => (
                            <div 
                              key={s.id} 
                              onClick={(e) => {
                                e.stopPropagation();
                                setSesionDetalle(s);
                              }}
                              className="text-xs p-2 rounded-lg bg-black/50 border border-white/5 flex items-center gap-2 hover:bg-white/10 transition-colors"
                              title={s.horario?.tipo?.nombre}
                            >
                              <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: s.horario?.tipo?.color || '#333' }} />
                              <span className="truncate font-medium text-white/80">{s.horario?.hora_inicio?.slice(0,5)} - {s.horario?.hora_fin?.slice(0,5)} {s.horario?.tipo?.nombre}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  }
                  return cells
                })()}
              </div>
            </div>
          </div>
        ) : (
          <div className={cn(
            "grid gap-6",
            vista === 'grid' ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"
          )}>
            <AnimatePresence mode="popLayout">
              {cargando ? (
                Array(3).fill(0).map((_, i) => (
                  <div key={i} className="tarjeta-glass h-64 animate-pulse" />
                ))
              ) : sesionesFiltradas.length === 0 ? (
                <div className="col-span-full py-20 text-center border-2 border-dashed border-white/5 rounded-[2rem] flex flex-col items-center">
                  <CalendarIcon size={48} className="text-white/20 mb-4" />
                  <p className="text-lg font-bold uppercase tracking-widest text-white/40">No hay clases programadas</p>
                  <p className="text-xs text-white/30 mt-2">Para el día {fechaSeleccionada}</p>
                </div>
              ) : sesionesFiltradas.map((sesion) => (
                <motion.div
                  key={sesion.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="h-full"
                >
                  <SesionClaseCard
                    sesion={sesion}
                    onClick={() => setSesionDetalle(sesion)}
                    onEliminar={(e) => {
                      e.stopPropagation()
                      setSesionAEliminar(sesion)
                    }}
                    onReservar={(e) => {
                      e.stopPropagation()
                      reservarCupo(sesion)
                    }}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {perfil?.gimnasio_id && (
        <ModalReservarClase
          abierto={modalReservarAbierto}
          onCerrar={() => {
            setModalReservarAbierto(false)
            setSesionSeleccionada(null)
          }}
          sesion={sesionSeleccionada}
          gimnasioId={perfil.gimnasio_id}
          onExito={cargarClases}
        />
      )}

      <ModalDetalleClase 
        abierto={!!sesionDetalle}
        onCerrar={() => setSesionDetalle(null)}
        sesion={sesionDetalle}
        onReservar={(s) => reservarCupo(s)}
        onEditar={(s) => setSesionAEditar(s)}
        onFinalizar={(s) => finalizarClase(s)}
      />

      <ModalEditarClase
        abierto={!!sesionAEditar}
        onCerrar={() => setSesionAEditar(null)}
        sesion={sesionAEditar}
        onExito={() => {
          cargarClases()
          cargarClasesMensuales()
        }}
      />

      <ModalConfirmacionEliminar
        isOpen={!!sesionAEliminar}
        onClose={() => setSesionAEliminar(null)}
        onConfirm={eliminarSesion}
        titulo="Eliminar Clase"
        mensaje={`¿Estás seguro de que deseas eliminar la sesión de ${sesionAEliminar?.horario?.tipo?.nombre || ''} programada para el día ${sesionAEliminar?.fecha || ''}?`}
        consejos={[
          "Se cancelarán todas las reservas asociadas a esta sesión de clase.",
          "Esta acción es permanente y los miembros serán notificados o eliminados de la lista de asistencia de esta clase.",
          "El aforo y estadísticas diarias se recalcularán automáticamente."
        ]}
        botonConfirmarText="Eliminar Sesión"
      />
    </div>
  )
}
