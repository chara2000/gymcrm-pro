'use client'

import { MembershipPlan } from '../types'
import GlassCard from '@/components/shared/GlassCard'
import { Check, Edit2, Trash2 } from 'lucide-react'
import { formatearMoneda, cn } from '@/lib/utils'

interface PlanCardProps {
  plan: MembershipPlan
  onEdit?: (plan: MembershipPlan) => void
  onDelete?: (id: string) => void
}

export function PlanCard({ plan, onEdit, onDelete }: PlanCardProps) {
  const accent = plan.color || '#C1F429'

  return (
    <GlassCard className="group relative overflow-hidden h-full flex flex-col p-0">
      <div
        className="absolute inset-0 opacity-10 blur-3xl -z-10 group-hover:opacity-20 transition-opacity duration-500 pointer-events-none"
        style={{ backgroundColor: accent }}
      />

      <div className="p-6 flex flex-col flex-1">
        <div className="flex justify-between items-start gap-3 mb-4">
          <div className="min-w-0">
            <h4 className="text-lg font-black italic uppercase text-white truncate">{plan.nombre}</h4>
            <span
              className="inline-block mt-1 px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest border"
              style={{ borderColor: `${accent}40`, color: accent, background: `${accent}15` }}
            >
              {plan.duracion_dias} días
            </span>
          </div>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            <button
              type="button"
              onClick={() => onEdit?.(plan)}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center"
              title="Editar"
            >
              <Edit2 size={14} className="text-white/70" />
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(plan.id)}
              className="w-8 h-8 rounded-lg bg-peligro/10 hover:bg-peligro/20 flex items-center justify-center"
              title="Eliminar"
            >
              <Trash2 size={14} className="text-peligro" />
            </button>
          </div>
        </div>

        <p className="text-2xl font-black italic text-brand-primario mb-1">{formatearMoneda(plan.precio)}</p>
        <p className="text-[9px] text-white/30 uppercase mb-4">{plan.moneda || 'COP'}</p>

        {plan.descripcion && (
          <p className="text-white/50 text-xs mb-4 line-clamp-2 leading-relaxed">{plan.descripcion}</p>
        )}

        <ul className="space-y-2 mb-6 flex-1">
          <li className="flex items-center gap-2 text-xs text-white/70">
            <Check className="h-3.5 w-3.5 text-brand-primario shrink-0" />
            {plan.acceso_clases ? 'Clases grupales incluidas' : 'Solo gimnasio'}
          </li>
          {plan.acceso_sedes && (
            <li className="flex items-center gap-2 text-xs text-white/70">
              <Check className="h-3.5 w-3.5 text-brand-primario shrink-0" />
              Acceso multi-sede
            </li>
          )}
          {plan.acceso_piscina && (
            <li className="flex items-center gap-2 text-xs text-white/70">
              <Check className="h-3.5 w-3.5 text-brand-primario shrink-0" />
              Acceso piscina
            </li>
          )}
        </ul>

        <div
          className={cn(
            'w-full h-11 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center justify-center border',
            plan.esta_activo
              ? 'border-white/10 bg-white/5 text-white/50'
              : 'border-white/5 text-white/20'
          )}
        >
          {plan.esta_activo ? 'Plan activo' : 'Inactivo'}
        </div>
      </div>
    </GlassCard>
  )
}
