'use client'

import { motion } from 'framer-motion'
import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Trash2,
  User,
  Zap,
} from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import GlassCard from '@/components/shared/GlassCard'
import { cn } from '@/lib/utils'

const PORTADAS_CLASE: { keywords: string[]; url: string }[] = [
  {
    keywords: ['hiit', 'power', 'crossfit', 'funcional', 'bootcamp', 'tabata', 'circuit'],
    url: 'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?q=80&w=1470&auto=format&fit=crop',
  },
  {
    keywords: ['yoga', 'pilates', 'stretch', 'movilidad', 'flex'],
    url: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?q=80&w=1470&auto=format&fit=crop',
  },
  {
    keywords: ['spin', 'cycling', 'bicicleta', 'bike', 'rpm'],
    url: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1470&auto=format&fit=crop',
  },
  {
    keywords: ['box', 'kick', 'mma', 'combat', 'muay'],
    url: 'https://images.unsplash.com/photo-1549719934-94e7bea1e4f0?q=80&w=1470&auto=format&fit=crop',
  },
  {
    keywords: ['zumba', 'dance', 'baile', 'ritmo', 'latino'],
    url: 'https://images.unsplash.com/photo-1504609778526-9f2fe2b1df55?q=80&w=1470&auto=format&fit=crop',
  },
  {
    keywords: ['fuerza', 'pesas', 'strength', 'musculacion', 'gym', 'body'],
    url: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=1470&auto=format&fit=crop',
  },
  {
    keywords: ['natacion', 'aqua', 'swim', 'agua'],
    url: 'https://images.unsplash.com/photo-1530549383286-aea012f609ef?q=80&w=1470&auto=format&fit=crop',
  },
]

const PORTADA_DEFAULT =
  'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=1470&auto=format&fit=crop'

const ESTADO_COLOR: Record<string, string> = {
  confirmada: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/25',
  reservada_entrenador: 'text-blue-400 bg-blue-400/10 border-blue-400/25',
  asistio: 'text-brand-primario bg-brand-primario/10 border-brand-primario/25',
  no_asistio: 'text-red-400 bg-red-400/10 border-red-400/25',
  pendiente: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/25',
  cancelada: 'text-red-400 bg-red-400/10 border-red-400/25',
  completada: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/25',
}

const ESTADO_LABEL: Record<string, string> = {
  confirmada: 'Asistencia confirmada',
  reservada_entrenador: 'Reservada por entrenador',
  asistio: 'Presente',
  no_asistio: 'Ausente',
  lista_espera: 'En espera',
  cancelada: 'Cancelada',
}

export function portadaPorTipoClase(nombre?: string | null): string {
  const clave = (nombre || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
  for (const { keywords, url } of PORTADAS_CLASE) {
    if (keywords.some((k) => clave.includes(k))) return url
  }
  return PORTADA_DEFAULT
}

function formatearFecha(fecha: string) {
  try {
    return format(new Date(fecha + 'T12:00:00'), 'dd MMM yyyy', { locale: es })
  } catch {
    return fecha
  }
}

export interface ReservaClaseCardProps {
  reserva: {
    id: string
    estado: string
    sesion?: {
      fecha: string
      horario?: {
        hora_inicio?: string
        sala?: string
        tipo?: {
          nombre?: string
          color?: string
          intensidad?: string
          duracion_minutos?: number
        }
        entrenador?: { nombre_completo?: string } | { nombre_completo?: string }[]
      }
    }
  }
  onClick?: () => void
  onCancelar?: (e: React.MouseEvent) => void
}

export default function ReservaClaseCard({ reserva, onClick, onCancelar }: ReservaClaseCardProps) {
  const sesion = reserva.sesion
  if (!sesion) return null

  const horario = sesion.horario
  const tipo = horario?.tipo
  const entrenador = Array.isArray(horario?.entrenador) ? horario.entrenador[0] : horario?.entrenador
  const colorClase = tipo?.color || '#FF4D00'
  const portadaUrl = portadaPorTipoClase(tipo?.nombre)
  const hora = horario?.hora_inicio?.substring(0, 5) || '--:--'

  return (
    <GlassCard
      onClick={onClick}
      className="!p-0 group overflow-hidden border border-white/5 hover:border-brand-primario/30 transition-all duration-500 shadow-xl hover:shadow-[0_30px_60px_rgba(193,244,41,0.12)] relative flex flex-col h-full rounded-[28px] bg-black/30 backdrop-blur-sm cursor-pointer"
    >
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
            className={cn(
              'inline-block px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest border backdrop-blur-md',
              ESTADO_COLOR[reserva.estado] || ESTADO_COLOR.confirmada
            )}
          >
            {(ESTADO_LABEL[reserva.estado] || reserva.estado)}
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
          <div
            className="w-14 h-14 rounded-[20px] border-4 border-[#030303] flex items-center justify-center shadow-xl transition-all duration-500 group-hover:scale-105"
            style={{ backgroundColor: colorClase }}
          >
            <Zap size={22} className="text-white" strokeWidth={2.5} />
          </div>
          {horario?.sala && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/50">
              <MapPin size={12} className="opacity-60" />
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
              {formatearFecha(sesion.fecha)}
            </span>
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-black uppercase tracking-widest text-white/40">Estado reserva</span>
            <span className="text-[10px] font-black italic text-white capitalize">{(ESTADO_LABEL[reserva.estado] || reserva.estado)}</span>
          </div>
          <div className="h-1.5 w-full bg-[#0a0a0c] rounded-full overflow-hidden border border-white/5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: reserva.estado === 'cancelada' ? '0%' : '100%' }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full rounded-full"
              style={{ backgroundColor: colorClase }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 bg-white/[0.02] p-3.5 rounded-2xl border border-white/5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center text-brand-primario shrink-0">
              <Calendar size={14} />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] uppercase font-black tracking-widest text-white/30">Sesión</p>
              <p className="text-xs font-black text-white truncate">{formatearFecha(sesion.fecha)}</p>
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

        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center">
              <CheckCircle2 size={14} className="text-brand-primario" />
            </div>
            <span className="text-[9px] font-black uppercase tracking-widest text-white/40">Clase reservada</span>
          </div>
          <button
            onClick={onCancelar}
            title="Cancelar reserva"
            className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-red-500/10 hover:border-red-500/25 text-red-400 transition-all"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </GlassCard>
  )
}
