'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown, LucideIcon } from 'lucide-react'
import { AreaChart, Area } from 'recharts'
import { SafeResponsiveContainer } from '@/components/shared/SafeResponsiveContainer'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string | number
  trend: number
  icon: LucideIcon
  color: string
  sparklineData: { value: number }[]
  loading?: boolean
}

export function StatCard({
  label,
  value,
  trend,
  icon: Icon,
  color,
  sparklineData,
  loading = false
}: StatCardProps) {
  const [mounted, setMounted] = useState(false)
  const isPositive = trend >= 0

  useEffect(() => {
    setMounted(true)
  }, [])

  if (loading) {
    return (
      <div className="tarjeta-glass p-6 animate-pulse">
        <div className="flex items-center justify-between mb-4">
          <div className="w-10 h-10 rounded-xl bg-white/5" />
          <div className="w-16 h-6 rounded-lg bg-white/5" />
        </div>
        <div className="h-8 w-24 bg-white/5 mb-2 rounded-lg" />
        <div className="h-4 w-32 bg-white/5 rounded-lg" />
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5, transition: { duration: 0.2 } }}
      className="tarjeta-glass p-6 relative overflow-hidden group cursor-default"
    >
      <div className="flex items-center justify-between mb-4">
        <div 
          className="w-12 h-12 rounded-2xl flex items-center justify-center bg-white/5 border border-white/5 group-hover:bg-white/10 transition-all duration-500"
          style={{ boxShadow: `0 0 20px ${color}10` }}
        >
          <Icon size={22} style={{ color }} />
        </div>
        <div className={cn(
          "px-2.5 py-1 rounded-full text-[10px] font-black flex items-center gap-1 border",
          isPositive 
            ? "bg-[var(--exito)]/10 text-[var(--exito)] border-[var(--exito)]/20" 
            : "bg-[var(--peligro)]/10 text-[var(--peligro)] border-[var(--peligro)]/20"
        )}>
          {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {Math.abs(trend)}%
        </div>
      </div>

      <div className="relative z-10">
        <h3 className="text-3xl font-black italic tracking-tighter mb-1 text-white group-hover:text-[var(--brand-primario)] transition-colors duration-500">
          {value}
        </h3>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-30 group-hover:opacity-60 transition-opacity">
          {label}
        </p>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-16 opacity-20 group-hover:opacity-40 transition-opacity duration-500 pointer-events-none">
        {mounted && (
          <SafeResponsiveContainer height="100%">
          <AreaChart data={sparklineData}>
            <defs>
              <linearGradient id={`gradient-${label}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.8}/>
                <stop offset="95%" stopColor={color} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <Area 
              type="monotone" 
              dataKey="value" 
              stroke={color} 
              strokeWidth={2}
              fill={`url(#gradient-${label})`}
              isAnimationActive={true}
            />
            </AreaChart>
          </SafeResponsiveContainer>
        )}
      </div>
    </motion.div>
  )
}
