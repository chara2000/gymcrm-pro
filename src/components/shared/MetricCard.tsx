'use client'

import { motion } from 'framer-motion'
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MetricCardProps {
  titulo: string
  valor: string | number
  subtitulo?: string
  Icono: LucideIcon
  tendencia?: {
    valor: number
    esPositiva: boolean
  }
  color?: 'primario' | 'secundario' | 'terciario' | 'peligro' | 'info'
  delay?: number
}

export function MetricCard({
  titulo,
  valor,
  subtitulo,
  Icono,
  tendencia,
  color = 'primario',
  delay = 0
}: MetricCardProps) {
  
  const colorHex = {
    primario: 'var(--brand-primario)',
    secundario: 'var(--brand-secundario)',
    terciario: 'var(--brand-terciario)',
    peligro: 'var(--peligro)',
    info: 'var(--info)'
  }[color]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay, ease: [0.23, 1, 0.32, 1] }}
      whileHover={{ y: -4, scale: 1.02 }}
      className={cn(
        "relative overflow-hidden p-8 rounded-[32px]",
        "bg-white/[0.02] backdrop-blur-[20px]",
        "border border-white/[0.06] hover:border-white/[0.15]",
        "shadow-[0_20px_40px_rgba(0,0,0,0.4)] transition-all duration-500 group"
      )}
    >
      {/* Dynamic Background Glow */}
      <div 
        className="absolute -right-20 -top-20 w-48 h-48 rounded-full opacity-0 group-hover:opacity-10 transition-opacity duration-700 blur-[80px]"
        style={{ background: colorHex }}
      />

      <div className="flex items-start justify-between mb-8">
        <div className="flex flex-col gap-2">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40">
            {titulo}
          </span>
          <h3 className="text-4xl font-black italic tracking-tighter leading-none">
            {valor}
          </h3>
        </div>
        
        <div 
          className="w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500 group-hover:scale-110"
          style={{ 
            background: `${colorHex}10`, 
            border: `1px solid ${colorHex}30`,
            boxShadow: `inset 0 0 20px ${colorHex}10`
          }}
        >
          <Icono size={28} style={{ color: colorHex }} className="drop-shadow-lg" />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          {subtitulo && (
            <span className="text-[10px] font-bold opacity-30 uppercase tracking-widest">
              {subtitulo}
            </span>
          )}
          {tendencia && (
            <div className={cn(
              "flex items-center gap-1.5 text-[11px] font-black tracking-widest uppercase",
              tendencia.esPositiva ? "text-[var(--exito)]" : "text-[var(--peligro)]"
            )}>
              <div className="p-1 rounded-md bg-current/10">
                {tendencia.esPositiva ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              </div>
              <span>{tendencia.esPositiva ? '+' : ''}{tendencia.valor}%</span>
              <span className="text-white/20 font-bold ml-1">VS LAST MONTH</span>
            </div>
          )}
        </div>
      </div>
      
      {/* Bottom accent line */}
      <div 
        className="absolute bottom-0 left-8 right-8 h-[2px] opacity-20"
        style={{ 
          background: `linear-gradient(90deg, transparent, ${colorHex}, transparent)` 
        }}
      />
    </motion.div>
  )
}
