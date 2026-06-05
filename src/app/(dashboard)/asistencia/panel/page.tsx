'use client';

import { useAuthStore } from '@/store/useAuthStore';
import { LiveAttendancePanel } from '@/modules/attendance/components/LiveAttendancePanel';
import { SecurityAlertsPanel } from '@/modules/attendance/components/SecurityAlertsPanel';
import { CapacidadLocalPanel } from '@/modules/attendance/components/CapacidadLocalPanel';
import { AccessStats } from '@/modules/attendance/components/AccessStats';
import { Activity, Users, ShieldCheck, Download } from 'lucide-react';
import { motion } from 'framer-motion';
import GlassCard from '@/components/shared/GlassCard';
import { SEO } from '@/components/shared/SEO';

export default function PaginaPanelAsistencia() {
  const { perfil } = useAuthStore();
  const gimnasio_id = perfil?.gimnasio_id;

  return (
    <div className="space-y-8 pb-20">
      <SEO title="Control en Vivo | Asistencia" description="Panel de monitoreo de acceso en tiempo real" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-5xl font-black italic uppercase tracking-tighter">
            Live <span className="text-brand-terciario">Monitor</span>
          </h1>
          <p className="text-[10px] font-bold uppercase tracking-[0.4em] opacity-30 mt-1">Monitoreo de flujo y seguridad en tiempo real</p>
        </div>

        <div className="flex gap-4">
          <button className="btn-zenith py-3 px-6 flex items-center gap-3">
            <Download size={18} /> <span className="text-[10px]">EXPORTAR LOGS</span>
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <AccessStats />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Realtime Feed */}
        <div className="lg:col-span-8">
          <GlassCard className="p-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <Activity className="text-exito" size={20} />
                <h3 className="text-xs font-black uppercase tracking-widest">Actividad en Vivo</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-exito animate-pulse" />
                <span className="text-[10px] font-bold uppercase opacity-40">Sincronizado</span>
              </div>
            </div>
            
            {gimnasio_id ? (
              <LiveAttendancePanel gimnasio_id={gimnasio_id} />
            ) : (
              <div className="py-20 text-center opacity-20">Cargando contexto...</div>
            )}
          </GlassCard>
        </div>

        {/* Security / Alerts Sidebar */}
        <div className="lg:col-span-4 space-y-8">
          {gimnasio_id ? (
            <SecurityAlertsPanel gimnasio_id={gimnasio_id} />
          ) : (
            <GlassCard className="p-8 border-peligro/10">
              <div className="py-20 text-center opacity-20">Cargando contexto...</div>
            </GlassCard>
          )}

          {gimnasio_id ? (
            <CapacidadLocalPanel gimnasio_id={gimnasio_id} />
          ) : (
            <GlassCard className="p-8">
              <div className="py-20 text-center opacity-20">Cargando contexto...</div>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
}
