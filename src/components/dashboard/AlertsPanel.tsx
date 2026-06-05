'use client';

import { motion } from 'framer-motion';
import { TrendingUp, Package, Users, Bell, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import {
  dashboardAlertsService,
  type AlertaDashboard,
} from '@/modules/notifications/services/dashboardAlertsService';

const ICON_MAP = {
  vencimiento: Users,
  mora: Users,
  stock: Package,
  lead: TrendingUp,
  clase: Bell,
};

const STYLE_MAP: Record<AlertaDashboard['color'], { color: string; bg: string }> = {
  amber: { color: 'text-amber-500', bg: 'bg-amber-500/10' },
  rose: { color: 'text-rose-500', bg: 'bg-rose-500/10' },
  primario: { color: 'text-[#C1F429]', bg: 'bg-[#C1F429]/10' },
  blue: { color: 'text-blue-500', bg: 'bg-blue-500/10' },
};

export function AlertsPanel() {
  const { perfil } = useAuthStore();
  const gimnasio_id = perfil?.gimnasio_id ?? '';

  const { data: alertas = [], isLoading } = useQuery({
    queryKey: ['dashboard-alertas', gimnasio_id],
    queryFn: () => dashboardAlertsService.getAlertas(gimnasio_id),
    enabled: !!gimnasio_id,
    refetchInterval: 60_000,
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between px-2">
        <h3 className="text-xs font-black uppercase tracking-[0.3em] text-white/30 flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-[#C1F429] animate-pulse" />
          Alertas inteligentes
        </h3>
        <span className="text-[10px] font-mono text-white/20">{isLoading ? '…' : 'LIVE'}</span>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <p className="text-[10px] uppercase text-white/20 font-black px-2">Consultando BD...</p>
        ) : alertas.length === 0 ? (
          <p className="text-[10px] uppercase text-white/20 font-black px-2 py-8 text-center border border-dashed border-white/10 rounded-2xl">
            Sin alertas activas
          </p>
        ) : (
          alertas.map((alert, idx) => {
            const Icon = ICON_MAP[alert.tipo as keyof typeof ICON_MAP] ?? Bell;
            const style = STYLE_MAP[alert.color];
            return (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.08 }}
                whileHover={{ x: 5 }}
              >
                <Link
                  href={alert.href}
                  className="group block p-4 rounded-3xl bg-white/[0.02] border border-white/5 hover:border-white/10 hover:bg-white/[0.04] transition-all"
                >
                  <div className={cn('absolute -left-4 -top-4 w-12 h-12 blur-2xl opacity-10', style.bg)} />
                  <div className="flex items-center gap-4 relative z-10">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border border-white/5',
                        style.bg
                      )}
                    >
                      <Icon size={18} className={style.color} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-black text-white uppercase tracking-tight truncate">
                        {alert.titulo}
                      </p>
                      <p className="text-[9px] font-bold text-white/20 uppercase tracking-widest mt-0.5">
                        {alert.detalle}
                      </p>
                    </div>
                    <ChevronRight size={14} className="text-white/10 group-hover:text-white" />
                  </div>
                </Link>
              </motion.div>
            );
          })
        )}
      </div>

      <Link href="/notificaciones" className="w-full">
        <button
          type="button"
          className="w-full py-4 rounded-2xl bg-white/5 border border-white/5 text-[9px] font-black uppercase tracking-[0.3em] text-white/20 hover:text-white hover:border-white/20 transition-all"
        >
          Ver centro de notificaciones
        </button>
      </Link>
    </div>
  );
}
