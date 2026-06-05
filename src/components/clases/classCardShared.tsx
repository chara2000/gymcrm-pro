'use client'

import { Dumbbell, Zap } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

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

export function portadaPorTipoClase(nombre?: string | null): string {
  const clave = (nombre || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
  for (const { keywords, url } of PORTADAS_CLASE) {
    if (keywords.some((k) => clave.includes(k))) return url
  }
  return PORTADA_DEFAULT
}

export function formatearFechaClase(fecha: string) {
  try {
    return format(new Date(fecha + 'T12:00:00'), 'dd MMM yyyy', { locale: es })
  } catch {
    return fecha
  }
}

function colorLogoSolido(color: string): string {
  const n = color.trim().toUpperCase()
  if (n === '#FF4D00' || n === 'FF4D00') return 'rgb(255, 77, 0)'
  return color
}

export function ClaseTipoLogo({ color = 'rgb(255, 77, 0)' }: { color?: string }) {
  return (
    <div
      className="w-14 h-14 rounded-[20px] border-4 border-[#030303] flex items-center justify-center shadow-xl transition-all duration-500 group-hover:scale-105"
      style={{ backgroundColor: colorLogoSolido(color) }}
    >
      <Zap size={22} className="text-white" strokeWidth={2.5} aria-hidden />
    </div>
  )
}

export const COLOR_RUTINA = '#C1F429'

export const PORTADA_RUTINA =
  'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=1470&auto=format&fit=crop'

export function portadaPorRutina(nombre?: string | null): string {
  return portadaPorTipoClase(nombre) !== PORTADA_DEFAULT ? portadaPorTipoClase(nombre) : PORTADA_RUTINA
}

export function RutinaTipoLogo() {
  return (
    <div
      className="w-14 h-14 rounded-[20px] border-4 border-[#030303] flex items-center justify-center shadow-xl transition-all duration-500 group-hover:scale-105"
      style={{ backgroundColor: COLOR_RUTINA }}
    >
      <Dumbbell size={22} className="text-black" strokeWidth={2.5} aria-hidden />
    </div>
  )
}

export const CLASE_CARD_SHELL =
  '!p-0 group overflow-hidden border border-white/5 hover:border-brand-primario/30 transition-all duration-500 shadow-xl hover:shadow-[0_30px_60px_rgba(193,244,41,0.12)] relative flex flex-col h-full rounded-[28px] bg-black/30 backdrop-blur-sm cursor-pointer'
