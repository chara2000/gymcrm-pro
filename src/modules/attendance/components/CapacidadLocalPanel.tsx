'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import GlassCard from '@/components/shared/GlassCard';
import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { attendanceService } from '../services/attendanceService';
import { cn } from '@/lib/utils';

export function CapacidadLocalPanel({ gimnasio_id }: { gimnasio_id: string }) {
  const [activos, setActivos] = useState(0);
  const [capacidadMaxima] = useState(100); // TODO: Esto se puede llevar a la tabla de configuración
  const supabase = crearClienteSupabase();

  useEffect(() => {
    cargarDatos();

    // Suscripción Realtime a asistencias para actualizar en tiempo real
    const channel = supabase
      .channel('capacity_live')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'asistencias',
          filter: `gimnasio_id=eq.${gimnasio_id}`
        },
        () => {
          cargarDatos();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [gimnasio_id]);

  async function cargarDatos() {
    try {
      const stats = await attendanceService.getStats(gimnasio_id);
      setActivos(stats.activosAhora);
    } catch (err) {
      console.error('Error cargando capacidad:', err);
    }
  }

  const porcentaje = Math.min(100, Math.round((activos / capacidadMaxima) * 100));
  
  let estado = 'ÓPTIMO';
  let colorClass = 'bg-brand-primario';
  let shadowClass = 'shadow-[0_0_15px_rgba(193,244,41,0.3)]';
  let textClass = 'text-brand-primario';
  let borderClass = 'border-brand-primario/30';
  
  if (porcentaje >= 95) {
    estado = 'LLENO';
    colorClass = 'bg-peligro';
    shadowClass = 'shadow-[0_0_15px_rgba(239,68,68,0.3)]';
    textClass = 'text-peligro';
    borderClass = 'border-peligro/30';
  } else if (porcentaje >= 80) {
    estado = 'ALTO';
    colorClass = 'bg-advertencia';
    shadowClass = 'shadow-[0_0_15px_rgba(245,158,11,0.3)]';
    textClass = 'text-advertencia';
    borderClass = 'border-advertencia/30';
  }

  return (
    <GlassCard className="p-8">
      <h3 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40 mb-6">Capacidad del Local</h3>
      <div className="space-y-6">
        <div className="relative h-4 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${porcentaje}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className={cn("absolute top-0 left-0 h-full", colorClass, shadowClass)}
          />
        </div>
        <div className="flex justify-between items-end">
          <div>
            <p className="text-3xl font-black italic tracking-tighter">
              {activos}<span className="opacity-30">/{capacidadMaxima}</span>
            </p>
            <p className="text-[9px] font-black uppercase opacity-30 tracking-widest">Miembros Presentes</p>
          </div>
          <span className={cn("badge text-[10px]", textClass, borderClass)}>
            {estado}
          </span>
        </div>
      </div>
    </GlassCard>
  );
}
