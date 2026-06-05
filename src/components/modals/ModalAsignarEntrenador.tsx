'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Search, Dumbbell, UserCheck, ShieldAlert, Award, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { memberService } from '@/modules/memberships/services/memberService'
import { trainerService } from '@/modules/trainers/services/trainerService'
import { Trainer } from '@/modules/trainers/types'
import { cn } from '@/lib/utils'

interface Props {
  isOpen: boolean
  onClose: () => void
  miembroId: string
  gimnasioId: string
  entrenadorAsignadoId?: string | null
  onSuccess: () => void
}

export function ModalAsignarEntrenador({
  isOpen,
  onClose,
  miembroId,
  gimnasioId,
  entrenadorAsignadoId,
  onSuccess
}: Props) {
  const [trainers, setTrainers] = useState<Trainer[]>([])
  const [cargando, setCargando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [filtro, setFiltro] = useState('')

  useEffect(() => {
    if (isOpen && gimnasioId) {
      cargarEntrenadores()
    }
  }, [isOpen, gimnasioId])

  const cargarEntrenadores = async () => {
    try {
      setCargando(true)
      const data = await trainerService.getAllByGym(gimnasioId)
      setTrainers(data || [])
    } catch (error) {
      toast.error('Error al cargar entrenadores')
    } finally {
      setCargando(false)
    }
  }

  const handleAsignar = async (entrenadorPerfilId: string | null, nombreEntrenador: string | null) => {
    try {
      setGuardando(true)
      await memberService.asignarEntrenador(miembroId, entrenadorPerfilId)
      if (entrenadorPerfilId) {
        toast.success(`Entrenador ${nombreEntrenador} asignado con éxito ✓`)
      } else {
        toast.success('Entrenador desasignado con éxito ✓')
      }
      onSuccess()
      onClose()
    } catch (error: any) {
      toast.error(error?.message || 'Error al procesar la asignación')
    } finally {
      setGuardando(false)
    }
  }

  const trainersFiltrados = trainers.filter(t => 
    t.perfil?.nombre_completo.toLowerCase().includes(filtro.toLowerCase()) ||
    t.especialidad?.toLowerCase().includes(filtro.toLowerCase())
  )

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
          {/* Backdrop desenfocado */}
          <motion.div
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/95 backdrop-blur-xl"
          />
          
          {/* Cuerpo del Modal */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }} 
            animate={{ scale: 1, opacity: 1, y: 0 }} 
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: "spring", duration: 0.5 }}
            className="relative w-full max-w-xl bg-black/40 border border-white/10 p-10 rounded-[40px] shadow-[0_40px_80px_rgba(0,0,0,0.8)] overflow-hidden backdrop-blur-2xl"
          >
            {/* Luces Ambientales */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-brand-primario/5 blur-[100px] -z-10 animate-pulse" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-brand-terciario/5 blur-[100px] -z-10" />

            {/* Encabezado */}
            <div className="flex justify-between items-center mb-8 relative z-10">
              <div className="space-y-1">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles size={14} className="text-brand-primario animate-pulse" />
                  <span className="text-[9px] font-black uppercase tracking-[0.3em] text-brand-primario">Staff Management</span>
                </div>
                <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white leading-none">
                  Asignar <span className="text-brand-primario">Entrenador</span>
                </h2>
                <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/30">
                  Seguimiento Deportivo Personalizado
                </p>
              </div>
              <button 
                onClick={onClose} 
                className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
              >
                <X size={20} className="group-hover:rotate-90 transition-transform text-white" />
              </button>
            </div>

            {/* Filtro de Búsqueda */}
            <div className="relative group mb-6 relative z-10">
              <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                <Search className="text-brand-primario" size={16} />
              </div>
              <input
                type="text"
                value={filtro}
                onChange={e => setFiltro(e.target.value)}
                className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-14 text-xs font-bold text-white placeholder:text-white/20 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none uppercase tracking-widest"
                placeholder="Buscar por nombre o especialidad..."
              />
            </div>

            {/* Listado de Entrenadores */}
            <div className="max-h-[280px] overflow-y-auto pr-2 space-y-3 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent relative z-10">
              {cargando ? (
                Array(3).fill(0).map((_, i) => (
                  <div key={i} className="h-20 rounded-2xl bg-white/5 border border-white/5 animate-pulse" />
                ))
              ) : trainersFiltrados.length > 0 ? (
                trainersFiltrados.map((trainer) => {
                  const esAsignado = entrenadorAsignadoId === trainer.perfil_id
                  const iniciales = trainer.perfil?.nombre_completo
                    ?.split(' ')
                    .map((n) => n[0])
                    .join('')
                    .substring(0, 2)
                    .toUpperCase() || 'ST'

                  return (
                    <div
                      key={trainer.id}
                      onClick={() => !guardando && handleAsignar(trainer.perfil_id, trainer.perfil?.nombre_completo || '')}
                      className={cn(
                        "group/item p-4 rounded-3xl border transition-all duration-300 flex items-center justify-between cursor-pointer",
                        esAsignado
                          ? "bg-brand-primario/5 border-brand-primario/30 shadow-[0_0_20px_rgba(193,244,41,0.08)]"
                          : "bg-white/[0.02] border-white/5 hover:border-white/15 hover:bg-white/[0.04]"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        {/* Avatar Concentric Ring */}
                        <div className="relative">
                          <div className={cn(
                            "absolute -inset-0.5 rounded-full blur-[2px] transition-all duration-300 opacity-60",
                            esAsignado ? "bg-brand-primario" : "bg-white/10 group-hover/item:bg-brand-primario"
                          )} />
                          <div className="relative w-12 h-12 rounded-full bg-black/80 flex items-center justify-center overflow-hidden shrink-0">
                            {trainer.perfil?.url_avatar ? (
                              <img 
                                src={trainer.perfil.url_avatar} 
                                className="w-full h-full object-cover" 
                                alt={trainer.perfil.nombre_completo} 
                              />
                            ) : (
                              <span className="text-xs font-black italic text-brand-primario">{iniciales}</span>
                            )}
                          </div>
                        </div>

                        {/* Info de Entrenador */}
                        <div className="space-y-1">
                          <p className={cn(
                            "text-sm font-black transition-colors uppercase leading-none mb-1",
                            esAsignado ? "text-brand-primario" : "text-white group-hover/item:text-brand-primario"
                          )}>
                            {trainer.perfil?.nombre_completo}
                          </p>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-white/5 border border-white/10 rounded-md text-[8px] font-black uppercase tracking-wider text-white/50">
                              {trainer.especialidad || 'General'}
                            </span>
                            <span className="text-[9px] font-bold text-white/30 hidden md:inline truncate max-w-[150px]">
                              {trainer.perfil?.email}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Badge de Selección */}
                      <div className="flex items-center gap-3">
                        {esAsignado ? (
                          <div className="flex items-center gap-1.5 px-3 py-1 bg-brand-primario text-black text-[9px] font-black rounded-lg uppercase tracking-wider shadow-[0_4px_12px_rgba(193,244,41,0.2)]">
                            <UserCheck size={12} /> Asignado
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center opacity-0 group-hover/item:opacity-100 transition-all text-brand-primario">
                            <Dumbbell size={14} className="group-hover/item:rotate-12 transition-transform" />
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="text-center py-10 opacity-20">
                  <ShieldAlert size={40} className="mx-auto mb-3 text-brand-primario" />
                  <p className="text-xs font-bold uppercase tracking-widest">No se encontraron entrenadores</p>
                </div>
              )}
            </div>

            {/* Acciones */}
            <div className="flex flex-col sm:flex-row gap-4 pt-6 mt-6 border-t border-white/5 relative z-10">
              {entrenadorAsignadoId && (
                <button
                  type="button"
                  disabled={guardando}
                  onClick={() => handleAsignar(null, null)}
                  className="flex-1 h-14 rounded-2xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-500 text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
                >
                  Remover Entrenador
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-14 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-[10px] font-black uppercase tracking-widest text-white/50 transition-all active:scale-95"
              >
                Cancelar
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
