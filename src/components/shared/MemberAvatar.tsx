'use client'

import { cn } from '@/lib/utils'
import type { TierMiembro } from '@/lib/tipos'

interface MemberAvatarProps {
  nombre: string
  url?: string
  tier?: TierMiembro
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  mostrarBorde?: boolean
}

const COLORES_TIER: Record<string, string> = {
  bronce: '#CD7F32',
  plata: '#C0C0C0',
  oro: '#FFD700',
  elite: '#E8FF00',
}

const SIZES = {
  sm: 'w-8 h-8 text-[10px]',
  md: 'w-10 h-10 text-xs',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-24 h-24 text-2xl',
}

export function MemberAvatar({
  nombre,
  url,
  tier = 'bronce',
  size = 'md',
  className,
  mostrarBorde = true
}: MemberAvatarProps) {
  
  const colorTier = COLORES_TIER[tier] ?? '#888'
  const iniciales = nombre
    .split(' ')
    .slice(0, 2)
    .map(n => n[0])
    .join('')
    .toUpperCase()

  return (
    <div 
      className={cn(
        'relative rounded-full flex items-center justify-center font-bold overflow-hidden shrink-0 transition-transform hover:scale-105',
        SIZES[size],
        className
      )}
      style={{ 
        background: `${colorTier}15`, 
        color: colorTier,
        border: mostrarBorde ? `2px solid ${colorTier}40` : 'none'
      }}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img 
          src={url} 
          alt={nombre} 
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{iniciales}</span>
      )}
      
      {/* Glow effect based on tier for ELITE */}
      {tier === 'elite' && mostrarBorde && (
        <div 
          className="absolute inset-0 rounded-full animate-pulse opacity-20 pointer-events-none"
          style={{ boxShadow: `0 0 15px ${colorTier}` }}
        />
      )}
    </div>
  )
}
