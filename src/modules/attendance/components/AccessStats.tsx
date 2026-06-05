'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import GlassCard from '@/components/shared/GlassCard';
import { Users, Clock, Zap, TrendingUp, Activity } from 'lucide-react';
import { attendanceService } from '../services/attendanceService';
import { useAuthStore } from '@/store/useAuthStore';
import { AttendanceStats } from '../types';
import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { cn } from '@/lib/utils';

export function AccessStats() {
  const { perfil } = useAuthStore();
  const [data, setData]       = useState<AttendanceStats | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = crearClienteSupabase();

  const cargar = useCallback(async () => {
    if (!perfil?.gimnasio_id) return;
    try {
      const stats = await attendanceService.getStats(perfil.gimnasio_id);
      setData(stats);
    } catch (err) {
      console.error('AccessStats error:', err);
    } finally {
      setLoading(false);
    }
  }, [perfil?.gimnasio_id]);

  useEffect(() => {
    cargar();

    if (!perfil?.gimnasio_id) return;

    // Suscripción realtime — recarga los stats cuando cambia asistencias
    const channel = supabase
      .channel('access_stats_' + perfil.gimnasio_id)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'asistencias',
        filter: `gimnasio_id=eq.${perfil.gimnasio_id}`,
      }, () => { cargar(); })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [perfil?.gimnasio_id, cargar]);

  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array(4).fill(0).map((_, i) => (
          <div key={i} className="h-32 rounded-3xl bg-white/[0.03] border border-white/[0.04] animate-pulse" />
        ))}
      </div>
    );
  }

  const stats = [
    {
      label: 'Accesos Hoy',
      val: data.totalHoy,
      unit: 'visitas',
      icon: Users,
      color: 'text-brand-primario',
      border: 'border-brand-primario/10',
      bg: 'bg-brand-primario/5',
      iconBg: 'bg-brand-primario/10 border-brand-primario/20',
      trend: data.totalHoy === 0
        ? 'Sin accesos aún hoy'
        : data.comparativoAyer !== 0
          ? `${data.comparativoAyer > 0 ? '+' : ''}${data.comparativoAyer}% vs ayer`
          : 'Igual que ayer',
      trendPositive: data.comparativoAyer >= 0,
    },
    {
      label: 'Activos Ahora',
      val: data.activosAhora,
      unit: 'personas',
      icon: Activity,
      color: 'text-brand-terciario',
      border: 'border-brand-terciario/10',
      bg: 'bg-brand-terciario/5',
      iconBg: 'bg-brand-terciario/10 border-brand-terciario/20',
      trend: 'En el gimnasio',
      trendPositive: true,
      pulse: true,
    },
    {
      label: 'Permanencia Media',
      val: data.promedioPermanencia > 0 ? `${data.promedioPermanencia}` : '--',
      unit: data.promedioPermanencia > 0 ? 'min' : '',
      icon: Clock,
      color: 'text-orange-400',
      border: 'border-orange-400/10',
      bg: 'bg-orange-400/5',
      iconBg: 'bg-orange-400/10 border-orange-400/20',
      trend: data.tendenciaPermanencia || 'Estable',
      trendPositive: true,
    },
    {
      label: 'Visitantes Recurrentes',
      val: `${data.visitantesRecurrentes}`,
      unit: '%',
      icon: TrendingUp,
      color: 'text-purple-400',
      border: 'border-purple-400/10',
      bg: 'bg-purple-400/5',
      iconBg: 'bg-purple-400/10 border-purple-400/20',
      trend: data.tendenciaRecurrentes || 'Últimos 7 días',
      trendPositive: true,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((s, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.07 }}
        >
          <GlassCard className={cn('p-5 border relative overflow-hidden', s.border, s.bg)}>
            {/* Background glow */}
            <div className={cn('absolute top-0 right-0 w-24 h-24 rounded-full blur-[40px] opacity-20 pointer-events-none', s.bg)} />

            <div className="relative z-10 flex flex-col gap-4">
              {/* Top row: icon + trend */}
              <div className="flex items-start justify-between">
                <div className={cn('w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0', s.iconBg)}>
                  <s.icon size={20} className={cn(s.color, s.pulse && 'animate-pulse')} />
                </div>
                <span className={cn(
                  'text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-lg border',
                  s.trendPositive
                    ? 'text-white/30 border-white/[0.06] bg-white/[0.03]'
                    : 'text-red-400/60 border-red-500/10 bg-red-500/5'
                )}>
                  {s.trend}
                </span>
              </div>

              {/* Bottom: label + value */}
              <div>
                <p className="text-[8px] font-black uppercase tracking-[0.25em] text-white/25 mb-1">{s.label}</p>
                <div className="flex items-baseline gap-1.5">
                  <p className={cn('text-3xl font-black italic leading-none', s.color)}>{s.val}</p>
                  {s.unit && <span className="text-[10px] font-bold text-white/25 uppercase">{s.unit}</span>}
                </div>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      ))}
    </div>
  );
}
