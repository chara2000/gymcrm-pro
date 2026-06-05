'use client'

import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface GlassCardProps {
  children: React.ReactNode
  className?: string
  delay?: number
  noHover?: boolean
  onClick?: () => void
}

export default function GlassCard({ 
  children, 
  className, 
  delay = 0,
  noHover = false,
  onClick
}: GlassCardProps) {
  return (
    <motion.div
      onClick={onClick}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ 
        duration: 0.8, 
        delay: delay,
        ease: [0.23, 1, 0.32, 1] 
      }}
      whileHover={noHover ? {} : { 
        y: -4, 
        scale: 1.01,
        transition: { duration: 0.3 }
      }}
      className={cn(
        "relative overflow-hidden rounded-[32px] p-8",
        "bg-white/[0.03] backdrop-blur-[20px]",
        "border border-white/[0.06] hover:border-brand-primario/20",
        "shadow-[0_20px_40px_rgba(0,0,0,0.4)] hover:shadow-[0_30px_60px_rgba(0,0,0,0.5)]",
        "group transition-all duration-500",
        className
      )}
    >
      {/* Reflejo superior */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/[0.05] to-transparent pointer-events-none" />
      
      {/* Brillo dinámico en hover */}
      <div className="absolute -inset-[100%] bg-gradient-to-r from-transparent via-white/[0.03] to-transparent group-hover:animate-shimmer pointer-events-none" />

      <div className="relative z-10">
        {children}
      </div>
    </motion.div>
  )
}
