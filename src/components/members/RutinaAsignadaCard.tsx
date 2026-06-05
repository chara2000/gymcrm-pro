'use client'

import { motion } from 'framer-motion'
import { Calendar, ChevronRight, Clock, Target, Trash2 } from 'lucide-react'
import GlassCard from '@/components/shared/GlassCard'
import {
  CLASE_CARD_SHELL,
  COLOR_RUTINA,
  formatearFechaClase,
  portadaPorRutina,
  RutinaTipoLogo,
} from '@/components/clases/classCardShared'

export interface RutinaAsignadaCardProps {
  rutina: {
    id: string
    nombre: string
    descripcion?: string | null
    nivel?: string | null
    objetivo?: string | null
    duracion_estimada?: number | null
    creado_en?: string | null
  }
  onClick?: () => void
  onEliminar?: (e: React.MouseEvent) => void
}

export default function RutinaAsignadaCard({ rutina, onClick, onEliminar }: RutinaAsignadaCardProps) {
  const portadaUrl = portadaPorRutina(rutina.nombre)
  const duracion = rutina.duracion_estimada || 45
  const fechaAsignacion = rutina.creado_en ? formatearFechaClase(rutina.creado_en.split('T')[0]) : '—'

  return (
    <GlassCard onClick={onClick} className={CLASE_CARD_SHELL}>
      <div className="relative h-36 bg-[#050505] overflow-hidden flex-shrink-0 w-full">
        <div
          className="absolute inset-0 bg-cover bg-center transform-gpu group-hover:scale-105 transition-transform duration-700 ease-out grayscale opacity-50 group-hover:grayscale-0 group-hover:opacity-75"
          style={{ backgroundImage: `url('${portadaUrl}')` }}
        />
        <div
          className="absolute inset-0 z-[5] opacity-50 mix-blend-multiply transition-opacity duration-500 group-hover:opacity-70"
          style={{ background: `linear-gradient(135deg, ${COLOR_RUTINA}55 0%, #030303 65%)` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-[#030303]/45 to-transparent z-10" />
        <div className="absolute inset-0 pointer-events-none z-[6]">
          <div className="absolute -bottom-12 -right-8 w-48 h-48 rounded-full blur-[70px] opacity-50 mix-blend-screen transition-opacity duration-700 group-hover:opacity-80 bg-[#C1F429]/20" />
        </div>

        <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-2">
          <span className="inline-block font-black uppercase text-[9px] tracking-widest px-3 py-1.5 rounded-lg shadow-sm backdrop-blur-md border text-brand-primario bg-brand-primario/10 border-brand-primario/25">
            {rutina.nivel || 'Intermedio'}
          </span>
          <span className="inline-block px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest border backdrop-blur-md text-brand-primario bg-brand-primario/10 border-brand-primario/25">
            Asignada
          </span>
        </div>

        <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 text-xs font-black text-brand-terciario bg-brand-terciario/10 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-brand-terciario/25">
          <Clock size={12} className="text-brand-terciario shrink-0" />
          {duracion} min
        </div>
      </div>

      <div className="px-6 pb-6 flex-1 flex flex-col gap-5 relative z-20 -mt-7">
        <div className="flex items-end justify-between gap-3">
          <RutinaTipoLogo />
          {rutina.objetivo && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/50 max-w-[45%]">
              <Target size={10} className="opacity-60 shrink-0" />
              <span className="truncate">{rutina.objetivo}</span>
            </div>
          )}
        </div>

        <div className="space-y-2 -mt-1">
          <h3 className="text-lg font-black italic uppercase tracking-tighter text-white group-hover:text-brand-primario transition-colors leading-tight line-clamp-2">
            {rutina.nombre}
          </h3>
          <p className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-black text-brand-terciario flex items-center gap-1.5">
              <Clock size={12} className="shrink-0" />
              {duracion} min
            </span>
            <span className="text-xs font-black text-white/40 flex items-center gap-1.5">
              <Calendar size={12} className="opacity-50 shrink-0" />
              {fechaAsignacion}
            </span>
          </p>
        </div>

        {rutina.descripcion && (
          <p className="text-[10px] text-white/40 line-clamp-2 leading-relaxed -mt-1">
            {rutina.descripcion}
          </p>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-black uppercase tracking-widest text-white/40">Plan activo</span>
            <span className="text-[10px] font-black italic text-brand-primario">100%</span>
          </div>
          <div className="h-1.5 w-full bg-[#0a0a0c] rounded-full overflow-hidden border border-white/5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '100%' }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full rounded-full bg-brand-primario"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 bg-white/[0.02] p-3.5 rounded-2xl border border-white/5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center text-brand-primario shrink-0">
              <Clock size={14} />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] uppercase font-black tracking-widest text-white/30">Duración</p>
              <p className="text-xs font-black text-white">{duracion} min</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-terciario/10 border border-brand-terciario/20 flex items-center justify-center text-brand-terciario shrink-0">
              <Target size={14} />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] uppercase font-black tracking-widest text-white/30">Objetivo</p>
              <p className="text-xs font-black text-white truncate">{rutina.objetivo || 'General'}</p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
          <p className="text-[9px] font-black uppercase tracking-widest text-white/30 truncate">
            Asignada · {fechaAsignacion}
          </p>
          <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={onEliminar}
              title="Eliminar asignación"
              className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-red-500/10 hover:border-red-500/25 text-red-400 transition-all"
            >
              <Trash2 size={15} />
            </button>
            <span className="flex items-center gap-1 text-[9px] font-black uppercase text-brand-primario tracking-widest group-hover:translate-x-0.5 transition-transform">
              Ver <ChevronRight size={12} />
            </span>
          </div>
        </div>
      </div>
    </GlassCard>
  )
}
