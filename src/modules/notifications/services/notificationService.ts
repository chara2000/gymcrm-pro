import { crearClienteSupabase } from '@/lib/supabase/cliente';
import type { Notificacion } from '@/lib/tipos';

const supabase = crearClienteSupabase();
export const EVENTO_NOTIFICACIONES_ACTUALIZADAS = 'notificaciones-actualizadas';

export type CreateNotificationDTO = {
  usuario_id: string;
  titulo: string;
  cuerpo?: string;
  tipo?: string;
  url_accion?: string;
};

export const notificationService = {
  async getByUser(usuario_id: string, limit = 100): Promise<Notificacion[]> {
    const { data, error } = await supabase
      .from('notificaciones')
      .select('*')
      .eq('usuario_id', usuario_id)
      .order('creado_en', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data ?? []) as Notificacion[];
  },

  async getUnreadCount(usuario_id: string): Promise<number> {
    const { count, error } = await supabase
      .from('notificaciones')
      .select('id', { count: 'exact', head: true })
      .eq('usuario_id', usuario_id)
      .eq('leida', false);

    if (error) throw error;
    return count ?? 0;
  },

  async markAsRead(id: string): Promise<void> {
    const { error } = await supabase.from('notificaciones').update({ leida: true }).eq('id', id);
    if (error) throw error;
  },

  async markAllAsRead(usuario_id: string): Promise<void> {
    const { error } = await supabase
      .from('notificaciones')
      .update({ leida: true })
      .eq('usuario_id', usuario_id)
      .eq('leida', false);

    if (error) throw error;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('notificaciones').delete().eq('id', id);
    if (error) throw error;
  },

  async deleteAllRead(usuario_id: string): Promise<number> {
    const { data, error } = await supabase
      .from('notificaciones')
      .delete()
      .eq('usuario_id', usuario_id)
      .eq('leida', true)
      .select('id');

    if (error) throw error;
    return data?.length ?? 0;
  },

  async create(notification: CreateNotificationDTO): Promise<Notificacion> {
    const { data, error } = await supabase
      .from('notificaciones')
      .insert({
        usuario_id: notification.usuario_id,
        titulo: notification.titulo,
        cuerpo: notification.cuerpo ?? null,
        tipo: notification.tipo ?? 'info',
        url_accion: notification.url_accion ?? null,
        leida: false,
      })
      .select()
      .single();

    if (error) {
      // Fallback server-side para casos de envío a terceros (RLS).
      if (typeof window !== 'undefined') {
        const res = await fetch('/api/notificaciones/crear', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(notification),
        });
        if (!res.ok) {
          const payload = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(payload.error || 'No se pudo crear la notificación.');
        }
        const payload = (await res.json()) as { notificacion: Notificacion };
        window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_ACTUALIZADAS));
        return payload.notificacion;
      }
      throw error;
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_ACTUALIZADAS));
    }
    return data as Notificacion;
  },

  /**
   * Realtime personal de notificaciones para refrescar badge/drawer/página.
   */
  async subscribeToUserNotifications(
    onInsert: (nueva: Notificacion) => void
  ): Promise<() => void> {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return () => {};

    const channelName = `notificaciones-${user.id}-${Math.random().toString(36).slice(2, 8)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notificaciones',
          filter: `usuario_id=eq.${user.id}`,
        },
        (payload: { new: Notificacion }) => {
          onInsert(payload.new);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_ACTUALIZADAS));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};

/** Tipos críticos para filtros UI (alerta/advertencia = alta prioridad visual) */
export function esNotificacionCritica(n: Notificacion): boolean {
  const t = (n.tipo ?? '').toLowerCase();
  return t === 'alerta' || t === 'advertencia' || t === 'error' || t === 'peligro';
}

export function iconoTipoNotificacion(tipo?: string): 'alerta' | 'exito' | 'info' | 'advertencia' {
  const t = (tipo ?? 'info').toLowerCase();
  if (t === 'exito' || t === 'success') return 'exito';
  if (t === 'alerta' || t === 'error' || t === 'warning' || t === 'peligro') return 'alerta';
  if (t === 'advertencia') return 'advertencia';
  return 'info';
}
