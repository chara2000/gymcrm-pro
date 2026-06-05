"use server"

import { crearClienteServidor } from '@/lib/supabase/servidor';
import { headers } from 'next/headers';

export interface AuditLog {
  usuario_id?: string | null;
  accion: string;
  modulo: string;
  detalles?: any;
  gimnasio_id?: string | null;
}

export async function logAudit(entry: AuditLog) {
  try {
    const supabase = await crearClienteServidor();
    const headersList = await headers();
    
    // Capturamos IP y User Agent directamente del request en el servidor
    const ip = headersList.get('x-forwarded-for') || headersList.get('x-real-ip') || 'server-side';
    const userAgent = headersList.get('user-agent') || 'server-side';

    const { error } = await supabase
      .from('logs_auditoria')
      .insert({
        usuario_id: entry.usuario_id || null,
        accion: entry.accion,
        modulo: entry.modulo,
        detalles: entry.detalles || {},
        gimnasio_id: entry.gimnasio_id || null,
        ip,
        user_agent: userAgent
      });

    if (error) {
      console.error('Error al registrar auditoría en BD:', error);
    }
  } catch (err) {
    console.error('Error crítico al intentar registrar auditoría:', err);
  }
}
