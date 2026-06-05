'use client'

import { useState, useEffect } from 'react'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { toast } from 'sonner'
import {
  notificationService,
  EVENTO_NOTIFICACIONES_ACTUALIZADAS,
} from '@/modules/notifications/services/notificationService'
import { useAuthStore } from '@/store/useAuthStore'
import { attendanceService } from '@/modules/attendance/services/attendanceService'

export function useSupabaseRealtime() {
  const supabase = crearClienteSupabase()
  const gimnasioId = useAuthStore(s => s.perfil?.gimnasio_id)
  const [aforo, setAforo] = useState({ actual: 0, maximo: 100 })
  const [conectado, setConectado] = useState(false)

  useEffect(() => {
    // 1. Obtener aforo inicial
    actualizarAforo()

    // 2. Suscribirse a cambios en asistencias
    const nombreCanal = `public-asistencias-${Math.random().toString(36).slice(2, 9)}`
    const canalAsistencias = supabase
      .channel(nombreCanal)
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'asistencias',
        filter: gimnasioId ? `gimnasio_id=eq.${gimnasioId}` : undefined
      }, () => {
        actualizarAforo()
      })
      .subscribe((status: any) => {
        if (status === 'SUBSCRIBED') setConectado(true)
      })

    // 3. Suscribirse a notificaciones personales
    let unsubscribeNotif: (() => void) | null = null
    
    const configurarNotif = async () => {
      const { data: { user } }: any = await supabase.auth.getUser()
      if (!user) return

      unsubscribeNotif = await notificationService.subscribeToUserNotifications((nueva) => {
        toast(nueva.titulo, {
          description: nueva.cuerpo,
        })
        window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_ACTUALIZADAS))
      })
    }

    configurarNotif()

    return () => {
      supabase.removeChannel(canalAsistencias)
      if (unsubscribeNotif) unsubscribeNotif()
    }
  }, [gimnasioId]) // Singleton

  async function actualizarAforo() {
    if (!gimnasioId) return;
    try {
      const stats = await attendanceService.getStats(gimnasioId);
      setAforo(prev => ({ ...prev, actual: stats.activosAhora }));
    } catch (error) {
      console.error("Error updating aforo:", error);
    }
  }

  return { aforo, conectado }
}
