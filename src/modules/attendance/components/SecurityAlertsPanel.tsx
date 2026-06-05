'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, ShieldCheck, Activity } from 'lucide-react';
import GlassCard from '@/components/shared/GlassCard';
import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface SecurityAlertsPanelProps {
  gimnasio_id: string;
}

export function SecurityAlertsPanel({ gimnasio_id }: SecurityAlertsPanelProps) {
  const [alertas, setAlertas] = useState<any[]>([]);
  const supabase = crearClienteSupabase();

  useEffect(() => {
    cargarInicial();

    // Suscripción Realtime a logs_auditoria
    const channel = supabase
      .channel('security_alerts_live')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'logs_auditoria',
          filter: `accion=eq.ACCESS_DENIED`
        },
        (payload: any) => {
          // Filtrar en el cliente por gimnasio_id (ya que detalles es JSONB)
          const data = payload.new;
          if (data?.detalles?.gimnasio_id === gimnasio_id) {
            setAlertas((prev) => [data, ...prev].slice(0, 10)); // Mantener máximo 10 en memoria
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [gimnasio_id]);

  async function cargarInicial() {
    try {
      const { data, error } = await supabase
        .from('logs_auditoria')
        .select('*')
        .eq('accion', 'ACCESS_DENIED')
        .order('creado_en', { ascending: false })
        .limit(20);
        
      if (error) throw error;
      
      // Filtrar por el gimnasio_id guardado en detalles
      const filtered = (data || []).filter((log: any) => log.detalles?.gimnasio_id === gimnasio_id);
      setAlertas(filtered.slice(0, 10));
    } catch (err) {
      console.error('Error cargando alertas de seguridad:', err);
    }
  }

  return (
    <GlassCard className="p-8 border-peligro/10">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40">Alertas de Seguridad</h3>
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-peligro animate-pulse" />
          <span className="text-[8px] font-bold uppercase opacity-40 text-peligro tracking-widest">Live Monitor</span>
        </div>
      </div>

      <div className="flex flex-col gap-3 pr-2 overflow-y-auto scrollbar-thin scrollbar-thumb-peligro/30 scrollbar-track-transparent max-h-[320px]">
        <AnimatePresence mode="popLayout">
          {alertas.map((alerta, i) => {
            const isNoExist = alerta.detalles?.razon?.includes('no encontrado');
            return (
              <motion.div
                key={alerta.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: i * 0.05 }}
              >
                <div className={cn(
                  "p-4 rounded-2xl border transition-all duration-300 relative overflow-hidden",
                  isNoExist 
                    ? "bg-advertencia/5 border-advertencia/20" 
                    : "bg-peligro/5 border-peligro/20 shadow-[0_0_15px_rgba(239,68,68,0.05)]"
                )}>
                  {/* Destello lateral */}
                  <div className={cn(
                    "absolute left-0 top-0 bottom-0 w-1",
                    isNoExist ? "bg-advertencia/50" : "bg-peligro/50"
                  )} />

                  <div className="flex items-center gap-3 mb-2 pl-2">
                    {isNoExist ? (
                      <Activity className="text-advertencia" size={16} />
                    ) : (
                      <ShieldAlert className="text-peligro animate-pulse" size={16} />
                    )}
                    <p className={cn(
                      "text-[10px] font-black uppercase tracking-widest",
                      isNoExist ? "text-advertencia" : "text-peligro"
                    )}>
                      {isNoExist ? 'Intento sin Registro' : 'Acceso Denegado'}
                    </p>
                  </div>
                  
                  <div className="pl-2">
                    <p className="text-xs font-bold uppercase mb-1 tracking-widest">
                      {alerta.detalles?.nombre || `CÓDIGO: ${alerta.detalles?.codigo || 'DESCONOCIDO'}`}
                    </p>
                    <p className="text-[9px] font-mono opacity-50 flex items-center gap-2">
                      <span>{format(new Date(alerta.creado_en), 'HH:mm:ss')}</span>
                      <span>•</span>
                      <span className="uppercase">{alerta.detalles?.razon}</span>
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {alertas.length === 0 && (
          <div className="py-10 text-center opacity-20">
            <ShieldCheck size={32} className="mx-auto mb-3 text-exito" />
            <p className="text-[9px] font-black uppercase tracking-[0.3em] text-white">Sistema Seguro<br/>Cero incidentes hoy</p>
          </div>
        )}
      </div>
    </GlassCard>
  );
}
