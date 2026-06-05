import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'

type StatusType = 'activo' | 'inactivo' | 'suspendido' | 'prospecto' | 'vencido' | 'pendiente' | 'completado'

interface StatusBadgeProps {
  status: StatusType | string
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const normalizedStatus = status.toLowerCase()
  
  const config: Record<string, { label: string; color: string; glow: boolean }> = {
    activo:     { label: 'Activo',     color: 'text-[var(--exito)] border-[var(--exito)]/30 bg-[var(--exito)]/5', glow: true },
    completado: { label: 'Completado', color: 'text-[var(--exito)] border-[var(--exito)]/30 bg-[var(--exito)]/5', glow: true },
    inactivo:   { label: 'Inactivo',   color: 'text-zinc-500 border-zinc-500/30 bg-zinc-500/5', glow: false },
    suspendido: { label: 'Suspendido', color: 'text-orange-500 border-orange-500/30 bg-orange-500/5', glow: false },
    prospecto:  { label: 'Prospecto',  color: 'text-[var(--info)] border-[var(--info)]/30 bg-[var(--info)]/5', glow: false },
    vencido:    { label: 'Vencido',    color: 'text-[var(--peligro)] border-[var(--peligro)]/30 bg-[var(--peligro)]/5', glow: true },
    pendiente:  { label: 'Pendiente',  color: 'text-[var(--advertencia)] border-[var(--advertencia)]/30 bg-[var(--advertencia)]/5', glow: false },
  }

  const current = config[normalizedStatus] || { label: status, color: 'text-zinc-500 border-zinc-500/30 bg-zinc-500/5', glow: false }

  return (
    <motion.span 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-[10px] font-black uppercase tracking-widest backdrop-blur-md',
        current.color,
        className
      )}
    >
      {current.glow && (
        <span className="relative flex h-1.5 w-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 bg-current" />
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-current" />
        </span>
      )}
      {!current.glow && <span className="w-1.5 h-1.5 rounded-full bg-current opacity-40" />}
      {current.label}
    </motion.span>
  )
}
