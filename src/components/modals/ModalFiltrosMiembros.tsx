import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Filter, Target, Zap, CreditCard, Activity, CheckCircle2, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ModalFiltrosMiembrosProps {
  isOpen: boolean
  onClose: () => void
  onApply: (filtros: any) => void
  filtros: any
}

const OPCIONES_TIER = [
  { value: 'todos', label: 'Todos los Niveles' },
  { value: 'bronce', label: '🥉 Bronce' },
  { value: 'plata', label: '🥈 Plata' },
  { value: 'oro', label: '🥇 Oro' },
  { value: 'elite', label: '💎 Elite' },
]

const OPCIONES_PAGO = [
  { value: 'todos', label: 'Cualquier Estado' },
  { value: 'al_dia', label: '✅ Al Día' },
  { value: 'por_vencer', label: '⚠️ Por Vencer (7d)' },
  { value: 'mora', label: '🔴 En Mora' },
]

const OPCIONES_ACTIVIDAD = [
  { value: 'todos', label: 'Cualquier Frecuencia' },
  { value: 'alta', label: '🔥 Alta (3+ veces/sem)' },
  { value: 'media', label: '⚡ Media (1-2 veces/sem)' },
  { value: 'baja', label: '💤 Baja (Inactivo 7d+)' },
]

const OPCIONES_OBJETIVO = [
  { value: 'todos', label: 'Cualquier Objetivo' },
  { value: 'hipertrofia', label: '💪 Hipertrofia' },
  { value: 'perdida_peso', label: '🏃 Pérdida de Peso' },
  { value: 'salud', label: '❤️ Salud General' },
  { value: 'rendimiento', label: '🏆 Rendimiento' },
]

function ChipGroup({ label, icon, opciones, valor, onChange }: {
  label: string
  icon: React.ReactNode
  opciones: { value: string; label: string }[]
  valor: string
  onChange: (v: string) => void
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="opacity-60">{icon}</span>
          <span className="text-[10px] font-black uppercase tracking-widest text-white/40">{label}</span>
        </div>
        {valor !== 'todos' && (
          <button
            onClick={() => onChange('todos')}
            className="text-[9px] font-black uppercase tracking-widest text-white/30 hover:text-brand-primario transition-colors flex items-center gap-1"
          >
            <RotateCcw size={10} /> Limpiar
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {opciones.map((op) => (
          <button
            key={op.value}
            onClick={() => onChange(op.value)}
            className={cn(
              "px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all duration-200 flex items-center gap-1.5",
              valor === op.value
                ? "bg-brand-primario text-black border-brand-primario shadow-[0_5px_15px_rgba(193,244,41,0.25)]"
                : "bg-white/[0.03] text-white/50 border-white/10 hover:border-white/25 hover:text-white hover:bg-white/[0.06]"
            )}
          >
            {valor === op.value && <CheckCircle2 size={10} />}
            {op.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ModalFiltrosMiembros({ isOpen, onClose, onApply, filtros }: ModalFiltrosMiembrosProps) {
  const [localFiltros, setLocalFiltros] = React.useState(filtros)

  // Sincronizar filtros locales cuando abre
  React.useEffect(() => {
    if (isOpen) {
      setLocalFiltros(filtros)
    }
  }, [isOpen, filtros])

  if (!isOpen) return null

  const handleApply = () => {
    onApply(localFiltros)
    onClose()
  }

  const handleReset = () => {
    const reset = { tier: 'todos', pago: 'todos', actividad: 'todos', objetivo: 'todos' }
    setLocalFiltros(reset)
  }

  const filtrosActivos = Object.values(localFiltros).filter(v => v !== 'todos').length

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/90 backdrop-blur-md" 
        />
        
        <motion.div 
          initial={{ scale: 0.9, opacity: 0, y: 30 }} 
          animate={{ scale: 1, opacity: 1, y: 0 }} 
          exit={{ scale: 0.9, opacity: 0, y: 30 }}
          transition={{ type: 'spring', duration: 0.5 }}
          className="relative w-full max-w-xl bg-[#0A0A0B] border border-white/10 p-6 md:p-10 rounded-[40px] shadow-[0_30px_60px_rgba(0,0,0,0.6)] overflow-hidden"
        >
          {/* Decoración */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-primario/5 blur-[100px] -z-10" />
          <div className="absolute bottom-0 left-0 w-40 h-40 bg-blue-500/5 blur-[80px] -z-10" />
          
          <div className="flex justify-between items-center mb-8">
            <div className="space-y-1">
              <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white">
                Filtrar <span className="text-brand-primario">Miembros</span>
              </h2>
              <div className="flex items-center gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Filtros avanzados de directorio</p>
                {filtrosActivos > 0 && (
                  <span className="text-[9px] font-black uppercase tracking-widest text-black bg-brand-primario px-2 py-0.5 rounded-full">
                    {filtrosActivos} activos
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {filtrosActivos > 0 && (
                <button
                  onClick={handleReset}
                  className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all flex items-center justify-center text-white/40 hover:text-white"
                  title="Resetear todos los filtros"
                >
                  <RotateCcw size={16} />
                </button>
              )}
              <button 
                onClick={onClose} 
                className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
              >
                <X size={20} className="group-hover:rotate-90 transition-transform" />
              </button>
            </div>
          </div>

          <div className="space-y-7">
            {/* Tier */}
            <ChipGroup
              label="Tier / Nivel"
              icon={<Zap size={14} className="text-brand-primario" />}
              opciones={OPCIONES_TIER}
              valor={localFiltros.tier}
              onChange={(v) => setLocalFiltros({...localFiltros, tier: v})}
            />

            <div className="h-px bg-white/5" />

            {/* Finanzas */}
            <ChipGroup
              label="Estado de Pago"
              icon={<CreditCard size={14} className="text-brand-primario" />}
              opciones={OPCIONES_PAGO}
              valor={localFiltros.pago}
              onChange={(v) => setLocalFiltros({...localFiltros, pago: v})}
            />

            <div className="h-px bg-white/5" />

            {/* Actividad */}
            <ChipGroup
              label="Frecuencia de Actividad"
              icon={<Activity size={14} className="text-brand-primario" />}
              opciones={OPCIONES_ACTIVIDAD}
              valor={localFiltros.actividad}
              onChange={(v) => setLocalFiltros({...localFiltros, actividad: v})}
            />

            <div className="h-px bg-white/5" />

            {/* Objetivo */}
            <ChipGroup
              label="Objetivo de Entrenamiento"
              icon={<Target size={14} className="text-brand-primario" />}
              opciones={OPCIONES_OBJETIVO}
              valor={localFiltros.objetivo}
              onChange={(v) => setLocalFiltros({...localFiltros, objetivo: v})}
            />

            <div className="flex gap-4 pt-4">
              <button 
                type="button" 
                onClick={handleReset}
                className="flex-1 h-14 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/40 hover:bg-white/5 hover:text-white/60 transition-all flex items-center justify-center gap-2"
              >
                <RotateCcw size={14} /> Resetear
              </button>
              <button 
                onClick={handleApply}
                className="flex-[2] h-14 rounded-2xl bg-brand-primario text-black text-[11px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all flex items-center justify-center gap-3 shadow-[0_20px_40px_rgba(193,244,41,0.2)] group/btn"
              >
                <Filter size={18} className="group-hover/btn:scale-110 transition-transform" />
                Aplicar Filtros
                {filtrosActivos > 0 && (
                  <span className="ml-1 bg-black/20 px-2 py-0.5 rounded-full text-[9px]">{filtrosActivos}</span>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
