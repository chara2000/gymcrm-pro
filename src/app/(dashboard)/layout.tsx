'use client'

import { useState, useEffect, useCallback } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import Topbar from '@/components/layout/Topbar'
import CommandPalette from '@/components/layout/CommandPalette'
import DrawerNotificaciones from '@/components/layout/DrawerNotificaciones'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { EVENTO_NOTIFICACIONES_ACTUALIZADAS } from '@/modules/notifications/services/notificationService'
import { useAuthStore } from '@/store/useAuthStore'
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'

export default function LayoutDashboard({ children }: { children: React.ReactNode }) {
  const supabase = crearClienteSupabase()
  const { aforo, conectado: realtimeConectado } = useSupabaseRealtime()
  const { perfil } = useAuthStore()
  const queryClient = useQueryClient()

  const [commandPaletteAbierto, setCommandPaletteAbierto] = useState(false)
  const [notificacionesAbiertas, setNotificacionesAbiertas] = useState(false)
  const [sidebarAbiertoMobil, setSidebarAbiertoMobil] = useState(false)
  const [nombreUsuario, setNombreUsuario] = useState('')
  const [notifPendientes, setNotifPendientes] = useState(0)

  // 🔥 Precalentar el caché al entrar al dashboard
  // Esto hace que al abrir cualquier modal (pagos, clases, etc.) los datos ya estén listos
  useEffect(() => {
    const gymId = perfil?.gimnasio_id
    if (!gymId) return

    // Pre-fetch planes (usado en ModalNuevoPago)
    queryClient.prefetchQuery({
      queryKey: queryKeys.planes.byGym(gymId),
      queryFn: async () => {
        const { data } = await supabase
          .from('planes')
          .select('*')
          .eq('gimnasio_id', gymId)
          .eq('esta_activo', true)
          .is('deleted_at', null)
          .order('orden', { ascending: true })
        return (data || []).map((p: Record<string, unknown>) => ({
          ...p,
          precio: parseFloat(p.precio as string) || 0,
          duracion_dias: parseInt(p.duracion_dias as string) || 0,
        }))
      },
      staleTime: 1000 * 60 * 10,
    })

    // Pre-fetch entrenadores (usado en modales de clases)
    queryClient.prefetchQuery({
      queryKey: queryKeys.trainers.byGym(gymId),
      queryFn: async () => {
        const { data } = await supabase
          .from('trainers')
          .select('id, perfil_id, gimnasio_id, especialidad, perfil:perfiles(nombre_completo, url_avatar, email, telefono, esta_activo)')
          .eq('gimnasio_id', gymId)
          .is('deleted_at', null)
        return data || []
      },
      staleTime: 1000 * 60 * 5,
    })

    // Pre-fetch tipos de clase (usado en modales de nueva/editar clase)
    queryClient.prefetchQuery({
      queryKey: queryKeys.tiposClase.byGym(gymId),
      queryFn: async () => {
        const { data } = await supabase
          .from('tipos_clase')
          .select('*')
          .eq('gimnasio_id', gymId)
          .eq('esta_activo', true)
          .order('nombre', { ascending: true })
        return data || []
      },
      staleTime: 1000 * 60 * 15,
    })
  }, [perfil?.gimnasio_id, queryClient, supabase])

  useEffect(() => {
    supabase.auth.getUser().then((res: any) => {
      if (res.data && res.data.user) {
        setNombreUsuario(res.data.user.user_metadata?.nombre_completo ?? '')
      }
    })
  }, [supabase.auth])

  const contarNotif = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { notificationService } = await import(
      '@/modules/notifications/services/notificationService'
    )
    const count = await notificationService.getUnreadCount(user.id)
    setNotifPendientes(count)
  }, [supabase])

  useEffect(() => {
    contarNotif()
    const handler = () => contarNotif()
    window.addEventListener(EVENTO_NOTIFICACIONES_ACTUALIZADAS, handler)
    return () => window.removeEventListener(EVENTO_NOTIFICACIONES_ACTUALIZADAS, handler)
  }, [contarNotif])

  // Atajo de teclado Cmd+K / Ctrl+K
  const manejarAtajos = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault()
      setCommandPaletteAbierto(a => !a)
    }
    if (e.key === 'Escape') {
      setCommandPaletteAbierto(false)
      setNotificacionesAbiertas(false)
    }
  }, [])

  useEffect(() => {
    window.addEventListener('keydown', manejarAtajos)
    return () => window.removeEventListener('keydown', manejarAtajos)
  }, [manejarAtajos])

  return (
    <div className="flex h-dvh overflow-hidden" style={{ background: 'var(--bg-base)' }}>
      {/* Fondo Dinámico Ultra-Premium */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-brand-primario/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-brand-terciario/5 blur-[100px] rounded-full" />
        <div className="absolute top-[20%] right-[10%] w-[20%] h-[20%] bg-brand-cuaternario/5 blur-[80px] rounded-full animate-float" />
        <div className="absolute inset-0 opacity-[0.03] mix-blend-overlay pointer-events-none" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }} />
      </div>

      <Sidebar 
        notificacionesPendientes={notifPendientes} 
        abiertoMobil={sidebarAbiertoMobil}
        onCerrarMobil={() => setSidebarAbiertoMobil(false)}
      />

      {/* Área principal */}
      <div className="relative flex flex-col flex-1 min-w-0 overflow-hidden z-10">
        <Topbar
          nombreUsuario={nombreUsuario}
          notificacionesPendientes={notifPendientes}
          abrirCommandPalette={() => setCommandPaletteAbierto(true)}
          abrirNotificaciones={() => setNotificacionesAbiertas(true)}
          abrirMenuMobil={() => setSidebarAbiertoMobil(true)}
          aforo={aforo}
          realtimeConectado={realtimeConectado}
        />
        <main className="flex-1 overflow-y-auto overflow-x-hidden scroll-smooth" id="contenido-principal">
          <div className="max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-10 min-h-full">
            {children}
          </div>
        </main>
      </div>

      {/* Command Palette */}
      <CommandPalette
        abierto={commandPaletteAbierto}
        onCerrar={() => setCommandPaletteAbierto(false)}
      />

      {/* Drawer de notificaciones */}
      <DrawerNotificaciones
        abierto={notificacionesAbiertas}
        onCerrar={() => setNotificacionesAbiertas(false)}
      />
    </div>
  )
}
