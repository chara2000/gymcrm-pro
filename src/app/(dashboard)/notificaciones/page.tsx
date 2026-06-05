'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Info,
  Trash2,
  Clock,
  Check,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { PremiumCard } from '@/components/shared/PremiumCard';
import { SEO } from '@/components/shared/SEO';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { crearClienteSupabase } from '@/lib/supabase/cliente';
import {
  notificationService,
  esNotificacionCritica,
  iconoTipoNotificacion,
  EVENTO_NOTIFICACIONES_ACTUALIZADAS,
} from '@/modules/notifications/services/notificationService';
import type { Notificacion } from '@/lib/tipos';

const ICONOS = {
  alerta: AlertTriangle,
  advertencia: Clock,
  exito: CheckCircle2,
  info: Info,
};

export default function PaginaNotificaciones() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const supabase = crearClienteSupabase();
  const [filtro, setFiltro] = useState<'todas' | 'pendientes' | 'criticas'>('todas');

  const { data: userId } = useQuery({
    queryKey: ['auth-user-id'],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user?.id ?? null;
    },
  });

  const {
    data: notificaciones = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['notificaciones-page', userId],
    queryFn: () => notificationService.getByUser(userId!),
    enabled: !!userId,
  });

  const filtradas = useMemo(() => {
    if (filtro === 'pendientes') return notificaciones.filter((n) => !n.leida);
    if (filtro === 'criticas') return notificaciones.filter(esNotificacionCritica);
    return notificaciones;
  }, [notificaciones, filtro]);

  const unreadCount = notificaciones.filter((n) => !n.leida).length;
  const criticasCount = notificaciones.filter(esNotificacionCritica).length;

  async function marcarTodoLeido() {
    if (!userId) return;
    try {
      await notificationService.markAllAsRead(userId);
      await queryClient.invalidateQueries({ queryKey: ['notificaciones-page'] });
      window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_ACTUALIZADAS));
      toast.success('Todas las alertas marcadas como leídas');
    } catch {
      toast.error('No se pudo actualizar');
    }
  }

  async function eliminarLeidas() {
    if (!userId) return;
    try {
      const n = await notificationService.deleteAllRead(userId);
      await refetch();
      window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_ACTUALIZADAS));
      toast.success(n > 0 ? `${n} notificaciones eliminadas` : 'No hay leídas para borrar');
    } catch {
      toast.error('Error al eliminar');
    }
  }

  async function marcarLeida(id: string) {
    await notificationService.markAsRead(id);
    await refetch();
    window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_ACTUALIZADAS));
  }

  async function eliminar(id: string) {
    await notificationService.delete(id);
    await refetch();
    window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_ACTUALIZADAS));
  }

  useEffect(() => {
    const handler = () => {
      queryClient.invalidateQueries({ queryKey: ['notificaciones-page'] });
    };
    window.addEventListener(EVENTO_NOTIFICACIONES_ACTUALIZADAS, handler);
    return () => window.removeEventListener(EVENTO_NOTIFICACIONES_ACTUALIZADAS, handler);
  }, [queryClient]);

  function irAccion(n: Notificacion) {
    if (!n.leida) marcarLeida(n.id);
    if (n.url_accion) router.push(n.url_accion);
    else toast.info('Sin acción vinculada');
  }

  return (
    <div className="space-y-10 max-w-5xl mx-auto pb-24">
      <SEO title="Centro de alertas" description="Notificaciones del sistema en tiempo real" />

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-brand-terciario/10 flex items-center justify-center border border-brand-terciario/20">
              <Bell size={24} className="text-brand-terciario" />
            </div>
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">
              Datos en vivo · Supabase
            </p>
          </div>
          <h1 className="text-5xl md:text-7xl font-black italic uppercase tracking-tighter text-white leading-none">
            SMART <span className="text-brand-terciario">ALERTS</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => refetch()}
            className="h-12 px-4 rounded-xl border border-white/10 bg-white/5 text-[10px] font-black uppercase text-white/50 flex items-center gap-2"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            Actualizar
          </button>
          <button
            type="button"
            onClick={marcarTodoLeido}
            disabled={unreadCount === 0}
            className="btn-zenith px-6 h-12 bg-brand-terciario text-black disabled:opacity-40 flex items-center gap-2"
          >
            <CheckCircle2 size={18} />
            Marcar todo leído
          </button>
          <button
            type="button"
            onClick={eliminarLeidas}
            className="h-12 w-12 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center hover:bg-peligro/10 hover:text-peligro transition-all"
            title="Eliminar leídas"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 bg-black/40 p-1.5 rounded-[24px] border border-white/5 w-fit flex-wrap">
        {[
          { id: 'todas' as const, label: 'Todas', count: notificaciones.length },
          { id: 'pendientes' as const, label: 'Pendientes', count: unreadCount },
          { id: 'criticas' as const, label: 'Críticas', count: criticasCount },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFiltro(f.id)}
            className={cn(
              'px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2',
              filtro === f.id ? 'bg-brand-terciario/25 text-brand-terciario border border-brand-terciario/40' : 'text-white/30 hover:text-white/50'
            )}
          >
            {f.label}
            {f.count > 0 && (
              <span
                className={cn(
                  'min-w-[20px] h-5 px-1 rounded-md flex items-center justify-center text-[8px]',
                  filtro === f.id ? 'bg-brand-terciario text-black' : 'bg-white/10 text-white/40'
                )}
              >
                {f.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <p className="text-center py-20 text-[10px] font-black uppercase text-white/30">
            Cargando alertas...
          </p>
        ) : (
          <AnimatePresence mode="popLayout">
            {filtradas.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-80 flex flex-col items-center justify-center rounded-[40px] border border-dashed border-white/10 bg-white/[0.02]"
              >
                <Bell size={40} className="text-white/10 mb-4" />
                <p className="text-sm font-black uppercase tracking-widest text-white/25">
                  Sin alertas en este filtro
                </p>
              </motion.div>
            ) : (
              filtradas.map((notif, idx) => (
                <NotificationCard
                  key={notif.id}
                  notif={notif}
                  index={idx}
                  onDelete={() => eliminar(notif.id)}
                  onMarcarLeida={() => marcarLeida(notif.id)}
                  onAccion={() => irAccion(notif)}
                />
              ))
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

function NotificationCard({
  notif,
  index,
  onDelete,
  onMarcarLeida,
  onAccion,
}: {
  notif: Notificacion;
  index: number;
  onDelete: () => void;
  onMarcarLeida: () => void;
  onAccion: () => void;
}) {
  const tipo = iconoTipoNotificacion(notif.tipo);
  const Icono = ICONOS[tipo];
  const critica = esNotificacionCritica(notif);

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12 }}
      transition={{ delay: index * 0.03 }}
      layout
      className="group"
    >
      <PremiumCard
        className={cn('p-6 relative', notif.leida && 'opacity-65')}
        accent={critica ? 'terciario' : 'primario'}
      >
        <div className="flex items-start gap-6">
          <div
            className={cn(
              'w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border',
              tipo === 'alerta' && 'bg-peligro/15 text-peligro border-peligro/20',
              tipo === 'advertencia' && 'bg-advertencia/15 text-advertencia border-advertencia/20',
              tipo === 'exito' && 'bg-exito/15 text-exito border-exito/20',
              tipo === 'info' && 'bg-brand-terciario/15 text-brand-terciario border-brand-terciario/20'
            )}
          >
            <Icono size={24} />
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {critica && (
                <span className="px-2 py-0.5 rounded-md bg-peligro/20 text-peligro text-[8px] font-black uppercase">
                  Prioridad alta
                </span>
              )}
              <span className="text-[10px] font-black text-white/25 uppercase tracking-widest">
                {formatDistanceToNow(new Date(notif.creado_en), { addSuffix: true, locale: es })}
              </span>
            </div>
            <h3
              className={cn(
                'text-lg font-black uppercase tracking-tight',
                notif.leida ? 'text-white/50' : 'text-white'
              )}
            >
              {notif.titulo}
            </h3>
            {notif.cuerpo && (
              <p className="text-xs font-bold text-white/40 leading-relaxed uppercase max-w-2xl">
                {notif.cuerpo}
              </p>
            )}
            <div className="pt-2 flex flex-wrap gap-4">
              {notif.url_accion && (
                <button
                  type="button"
                  onClick={onAccion}
                  className="text-[10px] font-black uppercase tracking-widest text-brand-terciario hover:text-white flex items-center gap-1"
                >
                  <ExternalLink size={12} /> Ver detalles
                </button>
              )}
              {!notif.leida && (
                <button
                  type="button"
                  onClick={onMarcarLeida}
                  className="text-[10px] font-black uppercase tracking-widest text-white/30 hover:text-white flex items-center gap-1"
                >
                  <Check size={12} /> Marcar leída
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onDelete}
            className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/20 hover:bg-peligro/10 hover:text-peligro opacity-0 group-hover:opacity-100 transition-all shrink-0"
          >
            <Trash2 size={16} />
          </button>
        </div>

        {!notif.leida && (
          <div className="absolute top-4 right-4 w-2 h-2 rounded-full bg-brand-terciario shadow-[0_0_10px_var(--brand-terciario)]" />
        )}
      </PremiumCard>
    </motion.div>
  );
}
