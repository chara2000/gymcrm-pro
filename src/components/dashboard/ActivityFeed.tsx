'use client'

import { motion } from 'framer-motion'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { 
  CreditCard, UserPlus, LogIn, AlertCircle, 
  CheckCircle2, ChevronRight, Zap 
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface ActivityItem {
  id: string
  type: 'payment' | 'member' | 'access' | 'alert' | 'success'
  title: string
  description: string
  timestamp: string
  amount?: string
}

interface ActivityFeedProps {
  activities: ActivityItem[]
  loading?: boolean
}

const ICON_MAP = {
  payment: { icon: CreditCard, color: 'var(--brand-terciario)', bg: 'rgba(0, 255, 194, 0.1)' },
  member: { icon: UserPlus, color: 'var(--info)', bg: 'rgba(10, 132, 255, 0.1)' },
  access: { icon: LogIn, color: 'var(--brand-primario)', bg: 'rgba(193, 244, 41, 0.1)' },
  alert: { icon: AlertCircle, color: 'var(--peligro)', bg: 'rgba(255, 77, 0, 0.1)' },
  success: { icon: CheckCircle2, color: 'var(--exito)', bg: 'rgba(48, 209, 88, 0.1)' },
}

export function ActivityFeed({ activities, loading = false }: ActivityFeedProps) {
  if (loading) {
    return (
      <div className="space-y-4">
        {Array(5).fill(0).map((_, i) => (
          <div key={i} className="h-16 rounded-2xl bg-white/5 animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-1">
      {activities.map((activity, i) => {
        const { icon: Icon, color, bg } = ICON_MAP[activity.type]
        
        return (
          <motion.div
            key={activity.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            className="group flex items-center gap-4 p-4 rounded-2xl hover:bg-white/[0.03] transition-all cursor-pointer border border-transparent hover:border-white/5"
          >
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: bg }}
            >
              <Icon size={18} style={{ color }} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-black uppercase tracking-tight text-white group-hover:text-[var(--brand-primario)] transition-colors truncate">
                  {activity.title}
                </h4>
                {activity.amount && (
                  <span className="text-xs font-black italic text-[var(--brand-primario)]">
                    {activity.amount}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <p className="text-[10px] font-bold opacity-30 uppercase tracking-widest truncate">
                  {activity.description}
                </p>
                <span className="w-1 h-1 rounded-full bg-white/10" />
                <p className="text-[9px] font-mono opacity-20 uppercase">
                  {format(new Date(activity.timestamp), 'HH:mm', { locale: es })}
                </p>
              </div>
            </div>

            <div className="opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0 transition-transform">
              <ChevronRight size={14} className="text-white/20" />
            </div>
          </motion.div>
        )
      })}

      <button className="w-full mt-4 py-3 rounded-xl border border-white/5 text-[9px] font-black uppercase tracking-[0.3em] text-white/20 hover:text-[var(--brand-primario)] hover:border-[var(--brand-primario)]/20 transition-all">
        Ver Historial Completo
      </button>
    </div>
  )
}
