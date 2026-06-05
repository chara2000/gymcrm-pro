'use client'

import { motion } from 'framer-motion'
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'

interface KpiCardPremiumProps {
  label: string
  value: string | number
  trend?: string
  icon: LucideIcon
  color?: 'lime' | 'cyan' | 'purple' | 'rose'
  sparkline?: number[]
  delay?: number
  href?: string
}

const COLORS = {
  lime: {
    bg: 'rgba(193, 244, 41, 0.1)',
    border: 'rgba(193, 244, 41, 0.2)',
    text: '#C1F429',
    glow: 'rgba(193, 244, 41, 0.4)',
    bar: 'bg-[#C1F429]'
  },
  cyan: {
    bg: 'rgba(24, 255, 200, 0.1)',
    border: 'rgba(24, 255, 200, 0.2)',
    text: '#18FFC8',
    glow: 'rgba(24, 255, 200, 0.4)',
    bar: 'bg-[#18FFC8]'
  },
  purple: {
    bg: 'rgba(123, 97, 255, 0.1)',
    border: 'rgba(123, 97, 255, 0.2)',
    text: '#7B61FF',
    glow: 'rgba(123, 97, 255, 0.4)',
    bar: 'bg-[#7B61FF]'
  },
  rose: {
    bg: 'rgba(255, 109, 109, 0.1)',
    border: 'rgba(255, 109, 109, 0.2)',
    text: '#FF6D6D',
    glow: 'rgba(255, 109, 109, 0.4)',
    bar: 'bg-[#FF6D6D]'
  }
}

export function KpiCardPremium({
  label,
  value,
  trend,
  icon: Icon,
  color = 'lime',
  sparkline = [30, 45, 35, 60, 55, 70, 65],
  delay = 0,
  href
}: KpiCardPremiumProps) {
  const c = COLORS[color]

  const content = (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      whileHover={{ y: -5, scale: 1.02 }}
      className={cn(
        "relative p-6 rounded-[32px] bg-[#0A0A0A]/60 backdrop-blur-xl border border-white/5 hover:border-white/10 transition-all group overflow-hidden",
        href && "cursor-pointer"
      )}
    >
      {/* Decorative Glow */}
      <div className="absolute -right-10 -top-10 w-32 h-32 blur-[60px] opacity-0 group-hover:opacity-20 transition-opacity duration-700"
           style={{ background: c.text }} />

      <div className="flex justify-between items-start mb-6">
        <div className="p-3 rounded-2xl" style={{ background: c.bg, border: `1px solid ${c.border}` }}>
          <Icon size={22} style={{ color: c.text }} />
        </div>
        {trend && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
            <TrendingUp size={12} className="text-[#00E676]" />
            <span className="text-[10px] font-black text-[#00E676]">{trend}</span>
          </div>
        )}
      </div>

      <div className="space-y-1">
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30">
          {label}
        </h3>
        <p className="text-4xl font-black italic tracking-tighter text-white uppercase leading-none">
          {value}
        </p>
      </div>

      {/* Exact Sparkline from Reference */}
      <div className="h-12 w-full mt-6 flex items-end gap-1 px-1">
        {sparkline.map((h, i) => (
          <motion.div
            key={i}
            initial={{ height: 0 }}
            animate={{ height: `${h}%` }}
            transition={{ delay: delay + 0.3 + (i * 0.05), duration: 0.5 }}
            className={cn("flex-1 rounded-t-sm", c.bar)}
            style={{ opacity: 0.1 + (h / 100) * 0.4 }}
          />
        ))}
      </div>

      {/* Bottom Accent Line */}
      <div className="absolute bottom-0 left-6 right-6 h-[1px] opacity-20"
           style={{ background: `linear-gradient(90deg, transparent, ${c.text}, transparent)` }} />
    </motion.div>
  )

  if (href) {
    return <Link href={href} className="block h-full">{content}</Link>
  }

  return content
}
