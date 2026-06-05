'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserCheck, UserX, Clock, Activity, Zap, QrCode, Fingerprint } from 'lucide-react';
import GlassCard from '@/components/shared/GlassCard';
import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { attendanceService } from '../services/attendanceService';
import { format, formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';

const METODO_ICONS: Record<string, React.ReactNode> = {
  qr:     <QrCode size={11} />,
  biometrico: <Fingerprint size={11} />,
  finger: <Fingerprint size={11} />,
  manual: <Activity size={11} />,
};

const METODO_LABELS: Record<string, string> = {
  qr: 'QR',
  biometrico: 'Biométrico',
  finger: 'Huella',
  face: 'Facial',
  nfc: 'NFC',
  pin: 'PIN',
  manual: 'Manual',
};

interface Props { gimnasio_id: string; }

export function LiveAttendancePanel({ gimnasio_id }: Props) {
  const [asistencias, setAsistencias] = useState<any[]>([]);
  const [stats, setStats]             = useState({ total: 0, activos: 0 });
  const [loading, setLoading]         = useState(true);
  const supabase = crearClienteSupabase();

  const cargar = useCallback(async () => {
    try {
      const [data, s] = await Promise.all([
        attendanceService.getRecent(gimnasio_id, 10),
        attendanceService.getStats(gimnasio_id),
      ]);
      setAsistencias(data as any[]);
      setStats({ total: s.totalHoy, activos: s.activosAhora });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [gimnasio_id]);

  useEffect(() => {
    cargar();
    const channel = supabase
      .channel('live_panel_' + gimnasio_id)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'asistencias',
        filter: `gimnasio_id=eq.${gimnasio_id}`
      }, cargar)
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [gimnasio_id, cargar]);

  return (
    <div className="space-y-5">
      {/* ── Mini KPIs ── */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-4 rounded-2xl bg-brand-primario/5 border border-brand-primario/15 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center">
            <Activity size={18} className="text-brand-primario animate-pulse" />
          </div>
          <div>
            <p className="text-[8px] font-black uppercase tracking-widest text-white/25">En el gym</p>
            <p className="text-2xl font-black italic text-brand-primario leading-none">{stats.activos}</p>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center">
            <UserCheck size={18} className="text-white/40" />
          </div>
          <div>
            <p className="text-[8px] font-black uppercase tracking-widest text-white/25">Visitas hoy</p>
            <p className="text-2xl font-black italic text-white leading-none">{stats.total}</p>
          </div>
        </div>
      </div>

      {/* ── Flujo en vivo ── */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-primario opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-primario" />
          </span>
          <p className="text-[8px] font-black uppercase tracking-[0.4em] text-white/25">Flujo en vivo</p>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 rounded-2xl bg-white/[0.03] animate-pulse" />
            ))}
          </div>
        ) : asistencias.length === 0 ? (
          <div className="py-16 flex flex-col items-center gap-3 text-center">
            <Zap size={36} className="text-white/[0.06]" />
            <p className="text-[9px] font-black uppercase tracking-[0.3em] text-white/15">Sin actividad reciente</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 max-h-[480px] overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent pr-1">
            <AnimatePresence mode="popLayout">
              {asistencias.map((asist, i) => {
                const esSalida = !!asist.salida;
                const m = Array.isArray(asist.miembro) ? asist.miembro[0] : asist.miembro;
                const nombre  = m?.nombre_completo || 'Sin nombre';
                const codigo  = m?.codigo_miembro || m?.codigo_qr || '';
                const foto    = m?.foto_perfil;
                const inicial = nombre[0]?.toUpperCase() || '?';
                const horaTexto = format(new Date(asist.entrada), 'HH:mm');
                const hace = formatDistanceToNow(new Date(asist.entrada), { locale: es, addSuffix: true });
                const metodo = asist.metodo || 'manual';

                return (
                  <motion.div
                    key={asist.id}
                    initial={{ opacity: 0, x: -16, scale: 0.97 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 16, scale: 0.97 }}
                    transition={{ delay: i * 0.03, type: 'spring', stiffness: 300, damping: 30 }}
                  >
                    <div className={cn(
                      'relative flex items-center gap-3 p-3 rounded-2xl border transition-all duration-300 group',
                      esSalida
                        ? 'bg-white/[0.01] border-white/[0.04]'
                        : 'bg-brand-primario/[0.04] border-brand-primario/[0.12] shadow-[0_2px_20px_rgba(212,255,0,0.04)]'
                    )}>
                      {/* Indicador lateral */}
                      <div className={cn(
                        'absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-full',
                        esSalida ? 'bg-white/[0.06]' : 'bg-brand-primario shadow-[0_0_10px_rgba(212,255,0,0.5)]'
                      )} />

                      {/* Avatar */}
                      <div className="relative ml-2 shrink-0">
                        <div className={cn(
                          'w-9 h-9 rounded-xl border overflow-hidden flex items-center justify-center text-[13px] font-black italic',
                          esSalida
                            ? 'bg-white/[0.04] border-white/[0.06] text-white/20'
                            : 'bg-brand-primario/15 border-brand-primario/25 text-brand-primario'
                        )}>
                          {foto
                            ? <img src={foto} className="w-full h-full object-cover" alt="" />
                            : inicial}
                        </div>
                        {/* Dot de estado */}
                        <div className={cn(
                          'absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#0a0a0a]',
                          esSalida ? 'bg-white/20' : 'bg-brand-primario animate-pulse shadow-[0_0_6px_rgba(212,255,0,0.6)]'
                        )} />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className={cn(
                            'text-[11px] font-black uppercase tracking-tight truncate leading-none',
                            esSalida ? 'text-white/30' : 'text-white'
                          )}>
                            {nombre}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {codigo && (
                            <span className="text-[8px] font-mono text-brand-primario/40">{codigo}</span>
                          )}
                          <span className="text-[8px] font-bold text-white/20 uppercase tracking-wider">{hace}</span>
                        </div>
                      </div>

                      {/* Derecha: hora + método + estado */}
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <div className="flex items-center gap-1 text-[9px] font-mono font-black text-white/30">
                          <Clock size={9} />
                          {horaTexto}
                          {esSalida && asist.salida && (
                            <span className="text-white/15">→ {format(new Date(asist.salida), 'HH:mm')}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className={cn(
                            'flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[7px] font-black uppercase tracking-widest border',
                            esSalida
                              ? 'bg-white/[0.03] text-white/15 border-white/[0.06]'
                              : 'bg-brand-primario/10 text-brand-primario border-brand-primario/20'
                          )}>
                            {METODO_ICONS[metodo] || <Activity size={9} />}
                            {METODO_LABELS[metodo] || metodo}
                          </span>
                          <span className={cn(
                            'px-1.5 py-0.5 rounded-md text-[7px] font-black uppercase tracking-widest border',
                            esSalida
                              ? 'bg-white/[0.03] text-white/15 border-white/[0.06]'
                              : 'bg-green-500/10 text-green-400 border-green-500/20'
                          )}>
                            {esSalida ? 'Salida' : '● Vivo'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
