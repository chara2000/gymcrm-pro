'use client'

import { motion } from 'framer-motion'
import {
  AlertCircle,
  Calendar,
  Clock,
  MapPin,
  Trash2,
  User,
  Users,
} from 'lucide-react'
import GlassCard from '@/components/shared/GlassCard'
import {
  CLASE_CARD_SHELL,
  ClaseTipoLogo,
  formatearFechaClase,
  portadaPorTipoClase,
} from '@/components/clases/classCardShared'

export interface SesionClaseCardProps {
  sesion: {
    id: string
    fecha: string
    asistentes_count?: number
    horario?: {
      hora_inicio?: string
      hora_fin?: string
      sala?: string
      capacidad_maxima?: number
      tipo?: {
        nombre?: string
        color?: string
        intensidad?: string
        duracion_minutos?: number
      }
      entrenador?: { nombre_completo?: string } | { nombre_completo?: string }[]
    }
  }
  onClick?: () => void
  onEliminar?: (e: React.MouseEvent) => void
  onReservar?: (e: React.MouseEvent) => void
}

export default function SesionClaseCard({
  sesion,
  onClick,
  onEliminar,
  onReservar,
}: SesionClaseCardProps) {
  const horario = sesion.horario
  const tipo = horario?.tipo
  const entrenador = Array.isArray(horario?.entrenador) ? horario.entrenador[0] : horario?.entrenador
  const colorClase = tipo?.color || '#FF4D00'
  const portadaUrl = portadaPorTipoClase(tipo?.nombre)
  const hora = `${horario?.hora_inicio?.substring(0, 5) || '--:--'} - ${horario?.hora_fin?.substring(0, 5) || '--:--'}`
  const asistentes = sesion.asistentes_count || 0
  const capacidad = horario?.capacidad_maxima || 1
  const pctOcupacion = Math.min(100, (asistentes / capacidad) * 100)
  const agotado = asistentes >= capacidad

  return (
    <GlassCard onClick={onClick} className={CLASE_CARD_SHELL}>
      <div className="relative h-36 bg-[#050505] overflow-hidden flex-shrink-0 w-full">
        <div
          className="absolute inset-0 bg-cover bg-center transform-gpu group-hover:scale-105 transition-transform duration-700 ease-out grayscale opacity-50 group-hover:grayscale-0 group-hover:opacity-75"
          style={{ backgroundImage: `url('${portadaUrl}')` }}
        />
        <div
          className="absolute inset-0 z-[5] opacity-50 mix-blend-multiply transition-opacity duration-500 group-hover:opacity-70"
          style={{ background: `linear-gradient(135deg, ${colorClase}55 0%, #030303 65%)` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-[#030303]/45 to-transparent z-10" />
        <div className="absolute inset-0 pointer-events-none z-[6]">
          <div
            className="absolute -bottom-12 -right-8 w-48 h-48 rounded-full blur-[70px] opacity-50 mix-blend-screen transition-opacity duration-700 group-hover:opacity-80"
            style={{ backgroundColor: `${colorClase}30` }}
          />
        </div>

        <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-2">
          <span
            className="inline-block font-black uppercase text-[9px] tracking-widest px-3 py-1.5 rounded-lg shadow-sm backdrop-blur-md border"
            style={{
              color: colorClase,
              backgroundColor: `${colorClase}18`,
              borderColor: `${colorClase}35`,
            }}
          >
            {tipo?.intensidad || 'Media'}
          </span>
          <span
            className={
              agotado
                ? 'inline-block px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest border backdrop-blur-md text-red-400 bg-red-400/10 border-red-400/25'
                : 'inline-block px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest border backdrop-blur-md text-brand-primario bg-brand-primario/10 border-brand-primario/25'
            }
          >
            {agotado ? 'Agotado' : 'Disponible'}
          </span>
        </div>

        <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 text-xs font-black text-brand-terciario bg-brand-terciario/10 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-brand-terciario/25">
          <Clock size={12} className="text-brand-terciario shrink-0" />
          {hora}
          {tipo?.duracion_minutos ? (
            <span className="text-brand-terciario/70 font-black"> · {tipo.duracion_minutos} min</span>
          ) : null}
        </div>
      </div>

      <div className="px-6 pb-6 flex-1 flex flex-col gap-5 relative z-20 -mt-7">
        <div className="flex items-end justify-between gap-3">
          <ClaseTipoLogo color={colorClase} />
          {horario?.sala && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/50">
              <MapPin size={10} className="opacity-60" />
              {horario.sala}
            </div>
          )}
        </div>

        <div className="space-y-2 -mt-1">
          <h3 className="text-lg font-black italic uppercase tracking-tighter text-white group-hover:text-brand-primario transition-colors leading-tight truncate">
            {tipo?.nombre || 'Clase'}
          </h3>
          <p className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-black text-brand-terciario flex items-center gap-1.5">
              <Clock size={12} className="shrink-0" />
              {hora}
            </span>
            <span className="text-xs font-black text-white/40 flex items-center gap-1.5">
              <Calendar size={12} className="opacity-50 shrink-0" />
              {formatearFechaClase(sesion.fecha)}
            </span>
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-black uppercase tracking-widest text-white/40">Ocupación</span>
            <span className="text-xs font-black text-white">
              {asistentes} <span className="text-white/30">/ {capacidad}</span>
            </span>
          </div>
          <div className="h-1.5 w-full bg-[#0a0a0c] rounded-full overflow-hidden border border-white/5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${pctOcupacion}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full rounded-full"
              style={{ backgroundColor: colorClase }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 bg-white/[0.02] p-3.5 rounded-2xl border border-white/5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center text-brand-primario shrink-0">
              <Users size={14} />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] uppercase font-black tracking-widest text-white/30">Cupos</p>
              <p className="text-xs font-black text-white truncate">
                {asistentes} / {capacidad}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-terciario/10 border border-brand-terciario/20 flex items-center justify-center text-brand-terciario shrink-0">
              <User size={14} />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] uppercase font-black tracking-widest text-white/30">Coach</p>
              <p className="text-xs font-black text-white truncate">
                {entrenador?.nombre_completo || 'Sin asignar'}
              </p>
            </div>
          </div>
        </div>

        <div
          className="pt-4 border-t border-white/10 flex items-center justify-between gap-3"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onEliminar}
            title="Eliminar sesión"
            className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-red-500/10 hover:border-red-500/25 text-red-400 transition-all"
          >
            <Trash2 size={15} />
          </button>

          {agotado ? (
            <button
              disabled
              className="flex-1 h-10 px-4 rounded-xl bg-white/5 text-white/30 text-[10px] font-black uppercase tracking-widest border border-white/5 flex items-center justify-center gap-2"
            >
              <AlertCircle size={14} /> Agotado
            </button>
          ) : (
            <button
              onClick={onReservar}
              className="flex-1 h-10 px-5 rounded-xl bg-brand-primario text-black hover:scale-[1.02] active:scale-95 text-[10px] font-black uppercase tracking-widest transition-all shadow-lg"
            >
              Reservar
            </button>
          )}
        </div>
      </div>
    </GlassCard>
  )
}
