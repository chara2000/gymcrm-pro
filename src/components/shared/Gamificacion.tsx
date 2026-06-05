'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Trophy, Star, Target, Flame, 
  Award, Zap, Crown, CheckCircle2
} from 'lucide-react'
import confetti from 'canvas-confetti'
import { cn } from '@/lib/utils'

interface Achievement {
  id: string
  titulo: string
  descripcion: string
  icono: any
  completado: boolean
  puntos: number
}

const LOGROS_MOCK: Achievement[] = [
  { id: '1', titulo: 'Guerrero Matutino', descripcion: 'Entrena antes de las 8:00 AM 5 días seguidos', icono: Flame, completado: true, puntos: 150 },
  { id: '2', titulo: 'Bestia del Hierro', descripcion: 'Levanta un total de 10,000 kg en una sesión', icono: Trophy, completado: false, puntos: 500 },
  { id: '3', titulo: 'Asistencia Perfecta', descripcion: 'No faltes ni un día durante un mes completo', icono: Target, completado: true, puntos: 1000 },
  { id: '4', titulo: 'Socialité', descripcion: 'Asiste a 3 clases grupales diferentes', icono: Zap, completado: false, puntos: 200 },
]

export function GamificacionMiembro() {
  const [logros, setLogros] = useState(LOGROS_MOCK)
  const [nivel, setNivel] = useState(12)
  const [xp, setXp] = useState(750)
  const xpProximo = 1000

  const lanzarConfetti = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#DFFF00', '#FFFFFF', '#000000']
    })
  }

  return (
    <div className="space-y-8">
      {/* Nivel y XP Zenith Card */}
      <div className="p-8 rounded-[32px] relative overflow-hidden group border border-[var(--borde-cristal)]" 
        style={{ 
          background: 'var(--bg-card)',
          backdropFilter: 'blur(30px)'
        }}>
        {/* Decorative elements */}
        <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full blur-[100px] opacity-20 pointer-events-none" 
          style={{ background: 'var(--brand-primario)' }} />
        <div className="absolute top-0 right-0 p-10 opacity-[0.03] group-hover:opacity-10 transition-all duration-700 transform group-hover:scale-110">
          <Crown size={180} />
        </div>
        
        <div className="relative z-10 space-y-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--brand-primario)] mb-2 opacity-80">Rango Actual</p>
              <h3 className="text-4xl font-black italic uppercase tracking-tighter font-display leading-none" style={{ color: 'var(--texto-primario)' }}>
                Guerrero de Élite
              </h3>
              <p className="text-xs font-mono opacity-40 mt-1 uppercase tracking-widest">Master Level Certification</p>
            </div>
            <motion.div 
              whileHover={{ scale: 1.1, rotate: 5 }}
              className="w-20 h-20 rounded-3xl flex flex-col items-center justify-center shadow-2xl relative"
              style={{ 
                background: 'var(--brand-primario)', 
                color: '#000',
                boxShadow: '0 0 30px rgba(212, 255, 0, 0.3)'
              }}
            >
              <span className="text-[10px] font-black uppercase tracking-tighter opacity-60">Nivel</span>
              <span className="text-3xl font-black italic -mt-1 font-display">{nivel}</span>
            </motion.div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between text-[10px] font-black uppercase tracking-[0.2em]">
              <span className="opacity-40">Progreso de Experiencia</span>
              <span className="text-[var(--brand-primario)]">{xp} / {xpProximo} XP</span>
            </div>
            <div className="h-4 w-full bg-black/40 rounded-2xl overflow-hidden p-1 border border-white/5">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${(xp / xpProximo) * 100}%` }}
                className="h-full rounded-xl relative" 
                style={{ background: 'var(--brand-primario)' }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Grid de Logros Zenith */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {logros.map((logro, i) => (
          <motion.div 
            key={logro.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            whileHover={{ y: -5, scale: 1.02 }}
            className={cn(
              "p-6 rounded-[24px] flex items-center gap-5 transition-all relative overflow-hidden group border",
              logro.completado 
                ? "bg-white/[0.03] border-[var(--brand-primario)]/20" 
                : "bg-black/20 border-white/5 opacity-40 grayscale"
            )}
          >
            {logro.completado && (
              <div className="absolute inset-0 bg-gradient-to-br from-[var(--brand-primario)]/5 to-transparent pointer-events-none" />
            )}
            
            <div className={cn(
              "w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-xl transition-all duration-500",
              logro.completado 
                ? "bg-[var(--brand-primario)] text-black group-hover:rotate-12 group-hover:scale-110" 
                : "bg-white/5 text-white/20"
            )}>
              <logro.icono size={28} strokeWidth={2.5} />
            </div>
            
            <div className="flex-1 min-w-0 relative">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="font-display font-black uppercase text-xs tracking-wider truncate" style={{ color: 'var(--texto-primario)' }}>
                  {logro.titulo}
                </h4>
                {logro.completado && (
                  <CheckCircle2 size={14} className="text-[var(--brand-primario)] drop-shadow-[0_0_8px_rgba(212,255,0,0.5)]" />
                )}
              </div>
              <p className="text-[10px] opacity-40 font-bold uppercase leading-tight line-clamp-1">{logro.descripcion}</p>
            </div>

            <div className="text-right relative">
              <p className="text-sm font-display font-black italic text-[var(--brand-primario)]">+{logro.puntos}</p>
              <p className="text-[8px] font-black uppercase tracking-tighter opacity-20">Points</p>
            </div>
          </motion.div>
        ))}
      </div>

      <button 
        onClick={lanzarConfetti}
        className="w-full py-5 rounded-[20px] border border-dashed border-white/10 text-[10px] font-black uppercase tracking-[0.3em] opacity-30 hover:opacity-100 hover:border-[var(--brand-primario)] hover:text-[var(--brand-primario)] hover:bg-[var(--brand-primario)]/5 transition-all duration-300 active:scale-[0.98]"
      >
        Simular Logro Desbloqueado
      </button>
    </div>
  )
}
