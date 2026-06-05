import { motion, AnimatePresence } from 'framer-motion'
import { 
  X, Clock, MapPin, Users, Zap, Target, 
  Flame, Dumbbell, UserCheck, Calendar as CalendarIcon
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface ModalDetalleClaseProps {
  abierto: boolean
  onCerrar: () => void
  sesion: any
  onReservar?: (sesion: any) => void
  onEditar?: (sesion: any) => void
  onFinalizar?: (sesion: any) => void
}

export function ModalDetalleClase({ abierto, onCerrar, sesion, onReservar, onEditar, onFinalizar }: ModalDetalleClaseProps) {
  if (!sesion) return null

  const isFull = sesion.asistentes_count >= (sesion.horario?.capacidad_maxima || 1)
  const isPast = new Date(`${sesion.fecha}T${sesion.horario?.hora_inicio}`) < new Date()
  
  const entrenadorData = sesion.horario?.entrenador
  const nombreEntrenador = Array.isArray(entrenadorData) ? entrenadorData[0]?.nombre_completo : (entrenadorData?.nombre_completo || entrenadorData?.nombre)

  return (
    <AnimatePresence>
      {abierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCerrar}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-lg bg-[#0a0a0a] border border-white/10 rounded-[2rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Header / Banner */}
            <div className="relative h-40 flex-shrink-0 bg-black flex items-end p-6">
              <div 
                className="absolute inset-0 opacity-40 mix-blend-overlay"
                style={{ backgroundColor: sesion.horario?.tipo?.color || '#C1F429' }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/80 to-transparent" />
              
              <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
                {onEditar && (
                  <button 
                    onClick={() => {
                      onCerrar();
                      onEditar(sesion);
                    }}
                    className="h-8 px-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors flex items-center gap-2 text-xs font-bold text-white uppercase tracking-widest border border-white/10"
                  >
                    Editar
                  </button>
                )}
                <button 
                  onClick={onCerrar}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors border border-white/10 text-white"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="relative z-10 w-full flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-white/10 border border-white/10 mb-2 inline-block text-white">
                    {sesion.horario?.tipo?.intensidad || 'Media'}
                  </span>
                  <h2 className="text-3xl font-black uppercase italic tracking-tighter leading-none">
                    {sesion.horario?.tipo?.nombre || 'Clase'}
                  </h2>
                </div>
                <div 
                  className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg"
                  style={{ backgroundColor: sesion.horario?.tipo?.color || '#C1F429', color: '#000' }}
                >
                  <Zap size={28} />
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 md:p-8 flex-1 overflow-y-auto space-y-8 no-scrollbar">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white/5 rounded-2xl p-4 border border-white/5 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/50">
                    <CalendarIcon size={18} />
                  </div>
                  <div>
                    <p className="text-[9px] uppercase font-bold tracking-widest text-white/40">Fecha</p>
                    <p className="text-sm font-black">{sesion.fecha}</p>
                  </div>
                </div>
                <div className="bg-white/5 rounded-2xl p-4 border border-white/5 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/50">
                    <Clock size={18} />
                  </div>
                  <div>
                    <p className="text-[9px] uppercase font-bold tracking-widest text-white/40">Horario</p>
                    <p className="text-sm font-black">{sesion.horario?.hora_inicio?.slice(0,5)} - {sesion.horario?.hora_fin?.slice(0,5)}</p>
                  </div>
                </div>
                <div className="bg-white/5 rounded-2xl p-4 border border-white/5 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/50">
                    <MapPin size={18} />
                  </div>
                  <div>
                    <p className="text-[9px] uppercase font-bold tracking-widest text-white/40">Sala</p>
                    <p className="text-sm font-black truncate max-w-[100px]">{sesion.horario?.sala || 'Principal'}</p>
                  </div>
                </div>
                <div className="bg-white/5 rounded-2xl p-4 border border-white/5 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/50">
                    <Dumbbell size={18} />
                  </div>
                  <div>
                    <p className="text-[9px] uppercase font-bold tracking-widest text-white/40">Entrenador</p>
                    <p className="text-sm font-black truncate max-w-[100px]">{nombreEntrenador || 'Por asignar'}</p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-black uppercase tracking-widest text-white/40 mb-3 flex items-center gap-2">
                  <Users size={14} /> Capacidad de la clase
                </h3>
                <div className="bg-white/5 rounded-2xl p-5 border border-white/5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-black italic">
                      {sesion.asistentes_count || 0} <span className="text-sm text-white/30 not-italic">/ {sesion.horario?.capacidad_maxima}</span>
                    </span>
                    {isFull ? (
                      <span className="px-3 py-1 rounded-full bg-red-500/10 text-red-500 border border-red-500/20 text-[10px] font-black uppercase tracking-widest">
                        Agotado
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-green-500/10 text-green-500 border border-green-500/20 text-[10px] font-black uppercase tracking-widest">
                        Disponible
                      </span>
                    )}
                  </div>
                  <div className="h-2 w-full bg-black rounded-full overflow-hidden border border-white/10">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${((sesion.asistentes_count || 0) / (sesion.horario?.capacidad_maxima || 1)) * 100}%` }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: sesion.horario?.tipo?.color || '#C1F429' }}
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-black uppercase tracking-widest text-white/40 mb-3 flex items-center gap-2">
                  <Flame size={14} /> Descripción
                </h3>
                <p className="text-sm text-white/60 leading-relaxed bg-white/5 p-4 rounded-2xl border border-white/5">
                  {sesion.horario?.tipo?.descripcion || 'No hay descripción disponible para esta clase. Prepárate para sudar y dar lo mejor de ti.'}
                </p>
              </div>

            </div>

            {/* Footer */}
            <div className="p-6 border-t border-white/10 bg-white/[0.02]">
              <button
                onClick={() => {
                  if (isPast) {
                    onCerrar()
                    if (onFinalizar) onFinalizar(sesion)
                  } else {
                    onCerrar()
                    if (onReservar) onReservar(sesion)
                  }
                }}
                disabled={isFull && !isPast}
                className={cn(
                  "w-full h-14 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 transition-all",
                  isPast
                    ? "bg-white/10 text-white hover:bg-white/20 shadow-[0_10px_20px_rgba(255,255,255,0.05)] border border-white/10"
                    : isFull
                      ? "bg-white/5 text-white/30 cursor-not-allowed"
                      : "bg-brand-primario text-black hover:scale-[0.98] shadow-[0_10px_20px_rgba(193,244,41,0.15)]"
                )}
              >
                {isPast ? 'Finalizar Clase' : isFull ? 'Sin Cupos' : <><UserCheck size={18} /> Reservar Cupo</>}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
