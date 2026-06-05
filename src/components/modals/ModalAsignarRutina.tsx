'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Search, UserCheck, ShieldAlert, Dumbbell, Sparkles } from 'lucide-react'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/useAuthStore'
import {
  asignarRutinaAMiembro,
  desasignarRutinaDeMiembro,
  getMiembrosConRutinaAsignada,
} from '@/modules/routines/services/routineAssignmentService'

interface ModalAsignarRutinaProps {
  abierto: boolean
  onCerrar: () => void
  rutina: any
  gimnasioId: string
  onExito?: () => void
  /** Si se define, solo muestra miembros de esta lista (p. ej. asignados al entrenador) */
  miembroIdsPermitidos?: string[]
}

export function ModalAsignarRutina({
  abierto,
  onCerrar,
  rutina,
  gimnasioId,
  onExito,
  miembroIdsPermitidos,
}: ModalAsignarRutinaProps) {
  const { perfil } = useAuthStore()
  const supabase = crearClienteSupabase()
  const [miembros, setMiembros] = useState<any[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [asignaciones, setAsignaciones] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (abierto && gimnasioId && rutina) {
      buscarMiembros()
      buscarAsignaciones()
    }
  }, [abierto, busqueda, gimnasioId, rutina, miembroIdsPermitidos])

  const buscarAsignaciones = async () => {
    try {
      const set = await getMiembrosConRutinaAsignada(rutina.id, rutina.nombre, gimnasioId)
      setAsignaciones(set)
    } catch (err) {
      console.error('Error buscando asignaciones:', err)
    }
  }

  const buscarMiembros = async () => {
    setCargando(true)
    try {
      let query = supabase
        .from('miembros')
        .select('id, codigo_miembro, perfiles!miembros_perfil_id_fkey(nombre_completo, email, url_avatar)')
        .eq('gimnasio_id', gimnasioId)
        .eq('estado', 'activo')
        .limit(20)

      if (miembroIdsPermitidos && miembroIdsPermitidos.length > 0) {
        query = query.in('id', miembroIdsPermitidos)
      }

      if (busqueda) {
        const filtro = busqueda.replace(/[,]/g, ' ').trim()
        if (filtro) {
          query = query.ilike('perfiles.nombre_completo', `%${filtro}%`)
        }
      }

      const { data, error } = await query
      if (error) throw error
      setMiembros(data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setCargando(false)
    }
  }

  const handleAsignar = async (miembroId: string, nombreMiembro: string) => {
    if (asignaciones.has(miembroId)) {
      toast.error('Este miembro ya tiene esta rutina asignada')
      return
    }

    setGuardando(true)
    try {
      await asignarRutinaAMiembro({
        plantilla: rutina,
        miembroId,
        gimnasioId,
        entrenadorPerfilId: perfil?.rol === 'entrenador' ? perfil.id : undefined,
      })

      toast.success(`Rutina "${rutina.nombre}" asignada a ${nombreMiembro}`)
      await buscarAsignaciones()
      onExito?.()
    } catch (error: any) {
      console.error(error)
      toast.error(error?.message || 'Error al asignar la rutina')
    } finally {
      setGuardando(false)
    }
  }

  const handleDesasignar = async (miembroId: string, nombreMiembro: string) => {
    setGuardando(true)
    try {
      await desasignarRutinaDeMiembro(miembroId, rutina.id, rutina.nombre)
      toast.success(`Rutina desasignada de ${nombreMiembro}`)
      await buscarAsignaciones()
      onExito?.()
    } catch (err: any) {
      console.error(err)
      toast.error('Error al desasignar la rutina')
    } finally {
      setGuardando(false)
    }
  }

  if (!abierto || !rutina) return null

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
          transition={{ type: 'spring', duration: 0.5 }}
          className="relative w-full max-w-xl bg-black/40 border border-white/10 p-10 rounded-[40px] shadow-[0_40px_80px_rgba(0,0,0,0.8)] overflow-hidden backdrop-blur-2xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-primario/5 blur-[100px] -z-10 animate-pulse" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-brand-terciario/5 blur-[100px] -z-10" />

          <div className="flex justify-between items-center mb-6 relative z-10">
            <div className="space-y-1">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={14} className="text-brand-primario animate-pulse" />
                <span className="text-[9px] font-black uppercase tracking-[0.3em] text-brand-primario">
                  Workout Assigner
                </span>
              </div>
              <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white leading-none">
                Asignar <span className="text-brand-primario">Rutina</span>
              </h2>
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/30">
                {miembroIdsPermitidos?.length
                  ? 'Solo tus miembros asignados'
                  : 'Seleccionar miembro destinatario'}
              </p>
            </div>
            <button
              onClick={onCerrar}
              className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
            >
              <X size={20} className="group-hover:rotate-90 transition-transform text-white" />
            </button>
          </div>

          <div className="p-5 bg-white/[0.02] border border-white/5 rounded-3xl mb-6 flex items-center gap-4 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-brand-primario/10 border border-brand-primario/25 text-brand-primario flex items-center justify-center shrink-0">
              <Dumbbell size={20} />
            </div>
            <div>
              <h4 className="text-sm font-black uppercase text-white tracking-widest leading-none">
                {rutina.nombre}
              </h4>
              <p className="text-[9px] text-white/40 uppercase font-mono mt-2">
                Objetivo: {rutina.objetivo} · {rutina.nivel || 'Intermedio'}
              </p>
            </div>
          </div>

          <div className="relative group mb-6 relative z-10">
            <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
              <Search className="text-brand-primario" size={16} />
            </div>
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-14 text-xs font-bold text-white placeholder:text-white/20 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none uppercase tracking-widest"
              placeholder="Buscar miembro por nombre o código..."
            />
          </div>

          <div className="max-h-[250px] overflow-y-auto pr-2 space-y-2.5 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent relative z-10">
            {cargando && miembros.length === 0 ? (
              Array(3)
                .fill(0)
                .map((_, i) => (
                  <div key={i} className="h-14 rounded-2xl bg-white/5 border border-white/5 animate-pulse" />
                ))
            ) : miembros.length > 0 ? (
              miembros.map((miembro) => {
                const perfil = Array.isArray(miembro.perfiles) ? miembro.perfiles[0] : miembro.perfiles
                const nombre = perfil?.nombre_completo || 'Sin nombre'
                const yaAsignado = asignaciones.has(miembro.id)
                return (
                  <div
                    key={miembro.id}
                    className={cn(
                      'p-4 bg-white/[0.02] border border-white/5 hover:border-white/15 hover:bg-white/[0.04] rounded-2xl flex items-center justify-between transition-all group/item',
                      yaAsignado && 'border-brand-primario/30 bg-brand-primario/5'
                    )}
                  >
                    <div>
                      <p className="text-xs font-black text-white transition-colors uppercase leading-none mb-1.5">
                        {nombre}
                      </p>
                      <p className="text-[9px] font-mono text-white/35 uppercase tracking-wider">
                        {miembro.codigo_miembro}
                      </p>
                    </div>
                    {yaAsignado ? (
                      <button
                        onClick={() => !guardando && handleDesasignar(miembro.id, nombre)}
                        className="w-8 h-8 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500/20 flex items-center justify-center transition-all border border-red-500/20"
                        title="Quitar asignación"
                      >
                        <X size={14} />
                      </button>
                    ) : (
                      <button
                        onClick={() => !guardando && handleAsignar(miembro.id, nombre)}
                        disabled={guardando}
                        className="w-8 h-8 rounded-xl bg-brand-primario/10 text-brand-primario hover:bg-brand-primario/20 flex items-center justify-center transition-all border border-brand-primario/20 disabled:opacity-40"
                        title="Asignar rutina"
                      >
                        <UserCheck size={14} />
                      </button>
                    )}
                  </div>
                )
              })
            ) : (
              <div className="text-center py-8 opacity-20">
                <ShieldAlert className="mx-auto mb-2 text-brand-primario animate-pulse" size={36} />
                <p className="text-xs font-bold uppercase tracking-widest">
                  {miembroIdsPermitidos?.length === 0
                    ? 'No tienes miembros asignados'
                    : 'No se encontraron miembros activos'}
                </p>
              </div>
            )}
          </div>

          <p className="text-[9px] text-white/25 uppercase tracking-widest text-center mt-4 relative z-10">
            Cada miembro solo puede tener una vez la misma rutina
          </p>

          <div className="flex gap-4 pt-6 mt-4 border-t border-white/5 relative z-10">
            <button
              type="button"
              onClick={onCerrar}
              className="w-full h-14 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-[10px] font-black uppercase tracking-widest text-white/50 transition-all active:scale-95"
            >
              Cancelar
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
