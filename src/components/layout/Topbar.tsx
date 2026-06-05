'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Bell, Plus, Search, Calendar, Menu } from 'lucide-react'
import Link from 'next/link'

interface TopbarProps {
  nombreUsuario?: string
  notificacionesPendientes?: number
  abrirCommandPalette: () => void
  abrirNotificaciones: () => void
  aforo?: { actual: number; maximo: number }
  realtimeConectado?: boolean
  abrirMenuMobil?: () => void
}

function obtenerSaludoCorto(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Buenos días'
  if (h < 18) return 'Buenas tardes'
  return 'Buenas noches'
}

function formatearFecha(): string {
  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'long', day: 'numeric', month: 'long',
  }).format(new Date())
}

export default function Topbar({
  nombreUsuario = '',
  notificacionesPendientes = 0,
  abrirCommandPalette,
  abrirNotificaciones,
  aforo,
  abrirMenuMobil,
}: TopbarProps) {
  const [fecha, setFecha] = useState('')

  useEffect(() => {
    setFecha(formatearFecha())
  }, [])

  const esCumpleanos = false

  return (
    <header
      className="flex items-center justify-between gap-4 px-8 shrink-0 z-10"
      style={{
        background: 'rgba(3, 3, 3, 0.2)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--borde-cristal)',
        height: '80px',
      }}
      suppressHydrationWarning
    >
      {/* Izquierda: saludo + fecha */}
      <div className="flex items-center gap-4 min-w-0">
        <button 
          onClick={abrirMenuMobil}
          className="lg:hidden p-2 rounded-xl transition-all hover:bg-white/5 active:scale-95"
          style={{ border: '1px solid var(--borde-cristal)', color: 'var(--texto-secundario)' }}
        >
          <Menu size={20} />
        </button>
        
        <div className="flex flex-col min-w-0" suppressHydrationWarning>
          <p className="text-lg font-black tracking-tight uppercase font-display leading-none" style={{ color: 'var(--texto-primario)' }}>
            {obtenerSaludoCorto()}{nombreUsuario ? `, ${nombreUsuario.split(' ')[0]}` : ''} {esCumpleanos && '🎂'}
          </p>
          <div className="flex items-center gap-2 mt-1 opacity-50">
            <Calendar size={12} />
            <p className="text-[10px] uppercase tracking-widest font-bold">
              {fecha}
            </p>
          </div>
        </div>
      </div>

      {/* Centro: buscador Zenith */}
      <motion.button
        onClick={abrirCommandPalette}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="hidden md:flex items-center gap-4 px-6 py-3 rounded-2xl w-full max-w-md text-left transition-all group"
        style={{
          background: 'rgba(255, 255, 255, 0.02)',
          border: '1px solid var(--borde-cristal)',
          color: 'var(--texto-terciario)',
        }}
        aria-label="Buscar (Ctrl+K)"
      >
        <Search size={18} className="group-hover:text-brand-primario transition-colors" />
        <span className="text-xs uppercase tracking-widest font-black flex-1 group-hover:text-white transition-colors">
          Ejecutar comando...
        </span>
        <div className="flex items-center gap-1.5">
          <kbd className="text-[10px] px-2 py-1 rounded-lg border font-mono font-bold" style={{
            background: 'rgba(0,0,0,0.5)',
            borderColor: 'rgba(255,255,255,0.1)',
            color: 'var(--brand-primario)'
          }}>
            ⌘ K
          </kbd>
        </div>
      </motion.button>

      {/* Derecha: acciones Zenith */}
      <div className="flex items-center gap-4 shrink-0">
        {/* Aforo en tiempo real */}
        {aforo && (
          <Link href="/asistencia/panel">
            <motion.div
              className="hidden lg:flex items-center gap-3 px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest cursor-pointer hover:bg-white/5 transition-colors"
              style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--borde-cristal)',
                color: aforo.actual / aforo.maximo > 0.8 ? 'var(--peligro)' : 'var(--brand-terciario)',
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                    style={{ background: aforo.actual / aforo.maximo > 0.8 ? 'var(--peligro)' : 'var(--exito)' }} />
                  <span className="relative inline-flex rounded-full h-2 w-2"
                    style={{ background: aforo.actual / aforo.maximo > 0.8 ? 'var(--peligro)' : 'var(--exito)' }} />
                </span>
                <span>Aforo:</span>
              </div>
              <span className="text-white">{aforo.actual} / {aforo.maximo}</span>
            </motion.div>
          </Link>
        )}

        {/* Acceso rápido Zenith */}
        <Link href="/miembros/nuevo">
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="btn-zenith h-11 !px-6 !text-xs"
          >
            <Plus size={18} strokeWidth={3} />
            <span className="hidden sm:inline">Nuevo Miembro</span>
          </motion.button>
        </Link>

        {/* Notificaciones Zenith */}
        <button
          onClick={abrirNotificaciones}
          className="relative w-11 h-11 rounded-2xl flex items-center justify-center transition-all hover:bg-white/5 group border border-[var(--borde-cristal)]"
          style={{
            background: 'rgba(255, 255, 255, 0.02)',
            color: 'var(--texto-secundario)',
          }}
        >
          <Bell size={20} className="group-hover:text-brand-primario transition-colors" />
          {notificacionesPendientes > 0 && (
            <motion.span
              className="absolute -top-1 -right-1 w-5 h-5 rounded-lg text-[10px] flex items-center justify-center font-black shadow-xl"
              style={{ background: 'var(--peligro)', color: '#fff' }}
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
            >
              {notificacionesPendientes}
            </motion.span>
          )}
        </button>
      </div>
    </header>
  )
}
