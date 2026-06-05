'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface PremiumCardProps {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
  hover?: boolean;
  accent?: 'primario' | 'secundario' | 'terciario' | 'cuaternario';
  innerClassName?: string;
}

const accentColors = {
  primario: 'from-brand-primario/10',
  secundario: 'from-brand-secundario/10',
  terciario: 'from-brand-terciario/10',
  cuaternario: 'from-brand-cuaternario/10',
};

export function PremiumCard({ children, className, glow = true, hover = true, accent = 'primario', innerClassName }: PremiumCardProps) {
  return (
    <motion.div
      whileHover={hover ? { y: -5, scale: 1.01 } : {}}
      className={cn(
        "relative overflow-hidden rounded-[32px] border border-white/5 bg-white/[0.03] backdrop-blur-xl transition-all duration-500",
        glow && "hover:shadow-[0_20px_50px_rgba(0,0,0,0.3)] hover:border-white/10",
        className
      )}
    >
      {/* Accent Glow */}
      <div className={cn(
        "absolute -top-24 -right-24 w-48 h-48 blur-[80px] rounded-full pointer-events-none opacity-20 bg-gradient-to-br",
        accentColors[accent] || 'from-brand-primario/10'
      )} />
      
      <div className={cn("relative z-10", innerClassName)}>
        {children}
      </div>

      {/* Glass Reflection */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none" />
    </motion.div>
  );
}
