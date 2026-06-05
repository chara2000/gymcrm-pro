'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, X, CheckCheck, AlertTriangle, CheckCircle, Info, Clock } from 'lucide-react'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import type { Notificacion } from '@/lib/tipos'
import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  notificationService,
  EVENTO_NOTIFICACIONES_ACTUALIZADAS,
} from '@/modules/notifications/services/notificationService'

const ICONOS_TIPO: Record<string, { icono: React.ElementType; color: string }> = {
  alerta:      { icono: AlertTriangle, color: 'var(--peligro)' },
  advertencia: { icono: Clock,         color: 'var(--advertencia)' },
  exito:       { icono: CheckCircle,   color: 'var(--exito)' },
  info:        { icono: Info,          color: 'var(--info)' },
}

interface DrawerNotificacionesProps {
  abierto: boolean
  onCerrar: () => void
}

export default function DrawerNotificaciones({ abierto, onCerrar }: DrawerNotificacionesProps) {
  const router = useRouter()
  const supabase = crearClienteSupabase()
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([])
  const [cargando, setCargando] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)

  const cargarNotificaciones = useCallback(async () => {
    setCargando(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setCargando(false)
      return
    }
    setUserId(user.id)
    const lista = await notificationService.getByUser(user.id, 50)
    setNotificaciones(lista)
    setCargando(false)
  }, [supabase])

  useEffect(() => {
    if (!abierto) return
    cargarNotificaciones()
  }, [abierto, cargarNotificaciones])

  useEffect(() => {
    const handler = () => {
      if (abierto) cargarNotificaciones()
    }
    window.addEventListener(EVENTO_NOTIFICACIONES_ACTUALIZADAS, handler)
    return () => window.removeEventListener(EVENTO_NOTIFICACIONES_ACTUALIZADAS, handler)
  }, [abierto, cargarNotificaciones])

  async function marcarTodasLeidas() {
    if (!userId) return
    await notificationService.markAllAsRead(userId)
    setNotificaciones((n) => n.map((x) => ({ ...x, leida: true })))
    window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_ACTUALIZADAS))
  }

  async function marcarLeida(id: string, url?: string) {
    await notificationService.markAsRead(id)
    setNotificaciones((n) => n.map((x) => (x.id === id ? { ...x, leida: true } : x)))
    window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_ACTUALIZADAS))
    if (url) {
      onCerrar()
      router.push(url)
    }
  }

  const pendientes = notificaciones.filter(n => !n.leida).length

  // Agrupar por fecha relativa
  const hoy = notificaciones.filter(n => {
    const diff = Date.now() - new Date(n.creado_en).getTime()
    return diff < 86400000
  })
  const anteriores = notificaciones.filter(n => {
    const diff = Date.now() - new Date(n.creado_en).getTime()
    return diff >= 86400000
  })

  function ItemNotificacion({ n }: { n: Notificacion }) {
    const config = ICONOS_TIPO[n.tipo ?? 'info'] ?? ICONOS_TIPO.info
    const Icono = config.icono
    return (
      <motion.div
        className="flex gap-3 px-4 py-3 cursor-pointer transition-colors"
        style={{
          backgroundColor: n.leida ? 'rgba(255,255,255,0)' : 'rgba(232,255,0,0.04)',
          borderLeft: n.leida ? '3px solid rgba(255,255,255,0)' : '3px solid var(--brand-primario)',
        }}
        onClick={() => marcarLeida(n.id, n.url_accion)}
        whileHover={{ backgroundColor: 'rgba(255,255,255,0.03)' }}
      >
        <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
          style={{ background: `${config.color}20` }}>
          <Icono size={16} style={{ color: config.color }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate" style={{ color: 'var(--texto-primario)' }}>
            {n.titulo}
          </p>
          {n.cuerpo && (
            <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--texto-secundario)' }}>
              {n.cuerpo}
            </p>
          )}
          <p className="text-xs mt-1" style={{ color: 'var(--texto-terciario)' }}>
            {formatDistanceToNow(new Date(n.creado_en), { addSuffix: true, locale: es })}
          </p>
        </div>
        {!n.leida && (
          <div className="w-2 h-2 rounded-full shrink-0 mt-1.5"
            style={{ background: 'var(--brand-primario)' }} />
        )}
      </motion.div>
    )
  }

  return (
    <AnimatePresence>
      {abierto && (
        <>
          <motion.div className="fixed inset-0 z-40" onClick={onCerrar}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
          />
          <motion.aside
            className="fixed right-0 top-0 bottom-0 z-50 flex flex-col w-96 max-w-full"
            style={{
              background: 'var(--bg-overlay)',
              borderLeft: '1px solid var(--borde-fuerte)',
            }}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-4"
              style={{ borderBottom: '1px solid var(--borde-default)' }}>
              <div className="flex items-center gap-2">
                <Bell size={18} style={{ color: 'var(--brand-primario)' }} />
                <h2 className="font-bold text-base" style={{ color: 'var(--texto-primario)' }}>
                  Notificaciones
                </h2>
                {pendientes > 0 && (
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full"
                    style={{ background: 'var(--peligro)', color: '#fff' }}>
                    {pendientes}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {pendientes > 0 && (
                  <button onClick={marcarTodasLeidas}
                    className="text-xs flex items-center gap-1 transition-colors hover:underline"
                    style={{ color: 'var(--texto-secundario)' }}>
                    <CheckCheck size={14} /> Marcar leídas
                  </button>
                )}
                <button onClick={onCerrar}
                  className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors"
                  style={{ color: 'var(--texto-secundario)' }}
                  aria-label="Cerrar notificaciones">
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Contenido */}
            <div className="flex-1 overflow-y-auto">
              {cargando ? (
                <div className="flex items-center justify-center py-16">
                  <div className="w-6 h-6 border-2 rounded-full animate-spin"
                    style={{ borderColor: 'var(--borde-fuerte)', borderTopColor: 'var(--brand-primario)' }} />
                </div>
              ) : notificaciones.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <Bell size={40} style={{ color: 'var(--texto-terciario)' }} />
                  <p className="text-sm" style={{ color: 'var(--texto-terciario)' }}>
                    Sin notificaciones pendientes
                  </p>
                </div>
              ) : (
                <>
                  {hoy.length > 0 && (
                    <div>
                      <p className="px-4 py-2 text-xs font-semibold uppercase tracking-widest"
                        style={{ color: 'var(--texto-terciario)' }}>Hoy</p>
                      {hoy.map(n => <ItemNotificacion key={n.id} n={n} />)}
                    </div>
                  )}
                  {anteriores.length > 0 && (
                    <div>
                      <p className="px-4 py-2 text-xs font-semibold uppercase tracking-widest"
                        style={{ color: 'var(--texto-terciario)' }}>Anteriores</p>
                      {anteriores.map(n => <ItemNotificacion key={n.id} n={n} />)}
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
