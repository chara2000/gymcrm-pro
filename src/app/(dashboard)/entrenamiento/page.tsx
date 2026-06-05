'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { 
  Dumbbell, 
  Plus, 
  Search, 
  Flame, 
  Zap, 
  TrendingUp,
  LayoutGrid,
  List as ListIcon,
  ShieldCheck,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { toast } from 'sonner'
import { ModalConstructorPlantilla } from '@/components/modals/ModalConstructorPlantilla'
import { ModalAsignarRutina } from '@/components/modals/ModalAsignarRutina'
import { ModalConfirmacionEliminar } from '@/components/modals/ModalConfirmacionEliminar'
import { useAuthStore } from '@/store/useAuthStore'
import GlassCard from '@/components/shared/GlassCard'
import { SEO } from '@/components/shared/SEO'
import RutinaPlantillaCard from '@/components/training/RutinaPlantillaCard'

export default function PaginaEntrenamiento() {
  const [vista, setVista] = useState<'grid' | 'list'>('grid')
  const [rutinas, setRutinas] = useState<any[]>([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [modalPlantillaAbierto, setModalPlantillaAbierto] = useState(false)
  const [modalAsignarAbierto, setModalAsignarAbierto] = useState(false)
  const [rutinaSeleccionada, setRutinaSeleccionada] = useState<any>(null)
  const [rutinaAEliminar, setRutinaAEliminar] = useState<any>(null)
  const [ejerciciosCount, setEjerciciosCount] = useState(0)
  const [asignacionesCount, setAsignacionesCount] = useState(0)
  const supabase = crearClienteSupabase()
  const { perfil, esEntrenador } = useAuthStore()
  const [miembrosEntrenadorIds, setMiembrosEntrenadorIds] = useState<string[] | undefined>(undefined)

  useEffect(() => {
    async function cargarMisMiembros() {
      if (!esEntrenador() || !perfil?.id || !perfil?.gimnasio_id) {
        setMiembrosEntrenadorIds(undefined)
        return
      }
      const { data } = await supabase
        .from('miembros')
        .select('id')
        .eq('gimnasio_id', perfil.gimnasio_id)
        .eq('entrenador_asignado', perfil.id)
        .eq('estado', 'activo')
      setMiembrosEntrenadorIds((data || []).map((m: { id: string }) => m.id))
    }
    cargarMisMiembros()
  }, [perfil?.id, perfil?.gimnasio_id, esEntrenador, supabase])

  const cargarRutinas = useCallback(async () => {
    setCargando(true)
    const { data } = await supabase
      .from('planes_entrenamiento')
      .select('*')
      .eq('es_plantilla', true)
      .ilike('nombre', `%${busqueda}%`)
      .order('creado_en', { ascending: false })
    
    setRutinas(data || [])
    setCargando(false)
  }, [busqueda, supabase])

  // Cargar stats dinámicos
  useEffect(() => {
    const cargarStats = async () => {
      const { count: ejCount } = await supabase
        .from('ejercicios')
        .select('*', { count: 'exact', head: true })

      setEjerciciosCount(ejCount || 0)

      const inicioMes = new Date()
      inicioMes.setDate(1)
      inicioMes.setHours(0, 0, 0, 0)

      const { count: asigCount } = await supabase
        .from('planes_entrenamiento')
        .select('*', { count: 'exact', head: true })
        .eq('es_plantilla', false)
        .gte('creado_en', inicioMes.toISOString())

      setAsignacionesCount(asigCount || 0)
    }
    cargarStats()
  }, [supabase])

  const eliminarRutina = async () => {
    if (!rutinaAEliminar) return
    try {
      const { error } = await supabase
        .from('planes_entrenamiento')
        .delete()
        .eq('id', rutinaAEliminar.id)
      if (error) throw error
      toast.success('Plantilla eliminada exitosamente')
      cargarRutinas()
    } catch (err) {
      console.error(err)
      toast.error('Error al eliminar plantilla')
    }
  }

  const duplicarRutina = async (rutina: any) => {
    try {
      // 1. Crear nuevo plan copia
      const { data: nuevoPlan, error: errPlan } = await supabase
        .from('planes_entrenamiento')
        .insert([{
          nombre: `${rutina.nombre} (Copia)`,
          objetivo: rutina.objetivo,
          descripcion: rutina.descripcion,
          nivel: rutina.nivel || 'intermedio',
          es_plantilla: true,
          gimnasio_id: rutina.gimnasio_id
        }])
        .select()
        .single()
      
      if (errPlan) throw errPlan

      // 2. Obtener ejercicios del plan original
      const { data: ejerciciosOrig, error: errEjFetch } = await supabase
        .from('rutina_ejercicios')
        .select('*')
        .eq('plan_id', rutina.id)

      if (errEjFetch) throw errEjFetch

      // 3. Insertar ejercicios en el nuevo plan
      if (ejerciciosOrig && ejerciciosOrig.length > 0) {
        const nuevosEjercicios = ejerciciosOrig.map((ej: any) => ({
          plan_id: nuevoPlan.id,
          ejercicio_nombre: ej.ejercicio_nombre,
          series: ej.series,
          repeticiones: ej.repeticiones,
          peso: ej.peso,
          descanso: ej.descanso,
          orden: ej.orden
        }))

        const { error: errEjInsert } = await supabase
          .from('rutina_ejercicios')
          .insert(nuevosEjercicios)

        if (errEjInsert) throw errEjInsert
      }

      toast.success('Plantilla duplicada exitosamente')
      cargarRutinas()
    } catch (error) {
      console.error(error)
      toast.error('Error al duplicar plantilla')
    }
  }

  useEffect(() => {
    const timer = setTimeout(cargarRutinas, 300)
    return () => clearTimeout(timer)
  }, [cargarRutinas, busqueda])

  return (
    <div className="space-y-12 max-w-[1600px] mx-auto pb-32 px-4 relative">
      <SEO title="Librería de Rutinas — Zenith Pro" description="Constructor y biblioteca de rutinas de entrenamiento de alto rendimiento" />

      {/* Luces Ambientales */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none -z-10 overflow-hidden">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-brand-primario/5 blur-[150px] rounded-full animate-pulse" />
        <div className="absolute bottom-[10%] left-[-5%] w-[30%] h-[30%] bg-blue-500/5 blur-[120px] rounded-full" />
      </div>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10 relative z-10">
        <motion.div 
          initial={{ opacity: 0, x: -30 }} 
          animate={{ opacity: 1, x: 0 }}
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-14 h-14 rounded-3xl bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20 shadow-[0_0_30px_rgba(193,244,41,0.15)]">
              <Dumbbell size={28} className="text-brand-primario" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/45">Athlete Development</p>
              <h2 className="text-xs font-bold text-brand-primario/60 uppercase tracking-widest leading-none">Workout Planner</h2>
            </div>
          </div>
          <h1 className="text-7xl lg:text-9xl font-black italic uppercase tracking-tighter leading-[0.8] text-white">
            WORKOUT <span className="text-brand-primario">PLANS</span>
          </h1>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }} 
          animate={{ opacity: 1, scale: 1 }}
          className="flex gap-4"
        >
          <button 
            onClick={() => setModalPlantillaAbierto(true)}
            className="btn-zenith px-10 h-14 bg-brand-primario text-black flex items-center gap-2"
          >
            <Plus size={20} /> NUEVA PLANTILLA
          </button>
        </motion.div>
      </div>

      {/* Stats Premium */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
        {[
          { label: 'Plantillas Activas', valor: String(rutinas.length), icon: Dumbbell, color: 'text-brand-primario', trend: 'Biblioteca' },
          { label: 'Ejercicios en Librería', valor: String(ejerciciosCount), icon: Zap, color: 'text-info', trend: 'Ecosistema' },
          { label: 'Asignaciones del Mes', valor: `+${asignacionesCount}`, icon: TrendingUp, color: 'text-exito', trend: 'Uso Activo' },
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <GlassCard className="p-10 border-white/5 hover:border-white/15 transition-all group relative overflow-hidden bg-black/25">
              <div className="absolute top-0 right-0 p-6 opacity-[0.02] group-hover:opacity-10 transition-opacity">
                <stat.icon size={80} />
              </div>
              <div className="flex justify-between items-start mb-8">
                <div className={cn("w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center", stat.color)}>
                  <stat.icon size={24} />
                </div>
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/5">
                   <span className="text-[9px] font-black uppercase opacity-40">{stat.trend}</span>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase opacity-30 tracking-[0.2em] mb-2">{stat.label}</p>
                <p className="text-5xl font-black italic tracking-tighter text-white">{stat.valor}</p>
              </div>
            </GlassCard>
          </motion.div>
        ))}
      </div>

      {/* Controles y Buscador */}
      <div className="flex flex-col md:flex-row gap-6 items-center justify-between relative z-10">
        <div className="relative w-full md:w-96 group">
          <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
            <Search className="text-brand-primario" size={16} />
          </div>
          <input 
            type="text" 
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="BUSCAR RUTINAS POR NOMBRE U OBJETIVO..."
            className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-14 text-xs font-bold text-white placeholder:text-white/20 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none uppercase tracking-widest"
          />
        </div>

        <div className="flex items-center gap-2 bg-white/5 p-1.5 rounded-2xl border border-white/5">
          <button 
            onClick={() => setVista('grid')} 
            className={cn("p-3 rounded-xl transition-all", vista === 'grid' ? "bg-white/10 text-white" : "text-white/30 hover:text-white/50")}
            title="Vista Grid"
          >
            <LayoutGrid size={18} />
          </button>
          <button 
            onClick={() => setVista('list')} 
            className={cn("p-3 rounded-xl transition-all", vista === 'list' ? "bg-white/10 text-white" : "text-white/30 hover:text-white/50")}
            title="Vista Lista"
          >
            <ListIcon size={18} />
          </button>
        </div>
      </div>

      {/* Grid de Rutinas */}
      <div className={cn(
        "grid gap-8 relative z-10",
        vista === 'grid' ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"
      )}>
        {cargando ? (
          <div className="col-span-full flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-brand-primario/20 border-t-brand-primario rounded-full animate-spin" />
          </div>
        ) : rutinas.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-24 opacity-30 border-2 border-dashed border-white/5 rounded-[40px]">
            <Dumbbell size={56} className="mb-4 text-brand-primario" />
            <p className="text-lg font-black uppercase tracking-widest">No se encontraron rutinas</p>
          </div>
        ) : (
          rutinas.map((rutina) => (
            <motion.div
              key={rutina.id}
              layout
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="h-full"
            >
              <RutinaPlantillaCard
                rutina={rutina}
                onAsignar={() => {
                  setRutinaSeleccionada(rutina)
                  setModalAsignarAbierto(true)
                }}
                onDuplicar={() => duplicarRutina(rutina)}
                onEliminar={() => setRutinaAEliminar(rutina)}
              />
            </motion.div>
          ))
        )}

        {/* Card Nueva */}
        {!cargando && (
          <button 
            onClick={() => setModalPlantillaAbierto(true)}
            className="border-2 border-dashed border-white/5 hover:border-brand-primario/30 rounded-[32px] p-8 flex flex-col items-center justify-center gap-4 bg-white/[0.01] hover:bg-brand-primario/[0.02] transition-all group min-h-[300px] cursor-pointer"
          >
            <div className="w-16 h-16 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:scale-110 group-hover:bg-brand-primario group-hover:text-black transition-all shadow-lg">
              <Plus size={32} />
            </div>
            <div className="text-center">
              <p className="font-black text-lg uppercase tracking-tight text-white group-hover:text-brand-primario transition-colors">Nueva Plantilla</p>
              <p className="text-xs font-medium text-white/40 uppercase tracking-widest mt-1">Crea una rutina personalizada</p>
            </div>
          </button>
        )}
      </div>

      <ModalConstructorPlantilla 
        abierto={modalPlantillaAbierto} 
        onCerrar={() => setModalPlantillaAbierto(false)}
        onExito={cargarRutinas}
      />

      {perfil?.gimnasio_id && (
        <ModalAsignarRutina
          abierto={modalAsignarAbierto}
          onCerrar={() => {
            setModalAsignarAbierto(false)
            setRutinaSeleccionada(null)
          }}
          rutina={rutinaSeleccionada}
          gimnasioId={perfil.gimnasio_id}
          onExito={cargarRutinas}
          miembroIdsPermitidos={esEntrenador() ? miembrosEntrenadorIds : undefined}
        />
      )}

      <ModalConfirmacionEliminar
        isOpen={!!rutinaAEliminar}
        onClose={() => setRutinaAEliminar(null)}
        onConfirm={eliminarRutina}
        titulo="Eliminar Rutina"
        mensaje={`¿Estás seguro de que deseas eliminar la plantilla de rutina "${rutinaAEliminar?.nombre || ''}"?`}
        consejos={[
          "Se eliminará la plantilla del listado general de rutinas.",
          "Los miembros que tengan esta rutina asignada conservarán su copia personal intacta.",
          "Todos los ejercicios configurados en esta plantilla serán desasociados de la misma."
        ]}
        botonConfirmarText="Eliminar Plantilla"
      />
    </div>
  )
}
