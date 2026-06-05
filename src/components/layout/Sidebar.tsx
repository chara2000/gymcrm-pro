'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard, Users, Calendar, CreditCard, Dumbbell,
  Package, Megaphone, BarChart3, Settings, ChevronLeft,
  ChevronRight, LogOut, Zap, Calculator, TrendingDown,
  DollarSign, Target, Bell, ClipboardList, Cake
} from 'lucide-react'

import { usePermissions } from '@/hooks/usePermissions'

const ITEMS_NAV = [
  // Grupo Principal
  { href: '/dashboard',           icono: LayoutDashboard, etiqueta: 'Dashboard',           grupo: 'principal' },
  { href: '/miembros',            icono: Users,           etiqueta: 'Miembros',            grupo: 'principal', permiso: 'miembros:ver' },
  { href: '/leads',               icono: Target,          etiqueta: 'CRM / Leads',         grupo: 'principal', permiso: 'miembros:ver' },
  { href: '/asistencia/terminal', icono: Zap,             etiqueta: 'Terminal Acceso',     grupo: 'principal' },
  { href: '/asistencia/panel',    icono: Calculator,      etiqueta: 'Panel Asistencia',    grupo: 'principal' },
  { href: '/asistencia/gestion',  icono: ClipboardList, etiqueta: 'Gestión Asistencia',  grupo: 'principal' },
  { href: '/clases',              icono: Calendar,        etiqueta: 'Clases',              grupo: 'principal', permiso: 'clases:gestionar' },
  { href: '/entrenadores',        icono: Users,           etiqueta: 'Entrenadores',        grupo: 'principal', permiso: 'entrenamiento:gestionar' },
  { href: '/entrenamiento',       icono: Dumbbell,        etiqueta: 'Rutinas',             grupo: 'principal', permiso: 'entrenamiento:gestionar' },
  
  // Grupo Operaciones
  { href: '/pagos',               icono: CreditCard,      etiqueta: 'Pagos y Membresías',  grupo: 'operaciones', permiso: 'pagos:ver' },
  { href: '/finanzas',            icono: DollarSign,      etiqueta: 'Finanzas',            grupo: 'operaciones', permiso: 'caja:gestionar' },
  { href: '/gastos',              icono: TrendingDown,    etiqueta: 'Gastos',              grupo: 'operaciones', permiso: 'caja:gestionar' },
  { href: '/inventario',          icono: Package,         etiqueta: 'Inventario / Stock',  grupo: 'operaciones', permiso: 'inventario:gestionar' },
  
  // Grupo Análisis
  { href: '/reportes',            icono: BarChart3,       etiqueta: 'Reportes y KPIs',     grupo: 'analisis', permiso: 'reportes:ver' },
  { href: '/reportes/finanzas',   icono: DollarSign,      etiqueta: 'Analítica Financiera', grupo: 'analisis', permiso: 'reportes:ver' },
  { href: '/facturas',            icono: CreditCard,      etiqueta: 'Facturación',         grupo: 'analisis', permiso: 'pagos:ver' },
  
  // Grupo Sistema
  { href: '/comunicaciones',      icono: Megaphone,       etiqueta: 'Comunicaciones',      grupo: 'sistema', permiso: 'configuracion:editar' },
  { href: '/cumpleanos',          icono: Cake,            etiqueta: 'Cumpleaños',          grupo: 'sistema' },
  { href: '/notificaciones',      icono: Bell,            etiqueta: 'Notificaciones',      grupo: 'sistema' },
  { href: '/configuracion',       icono: Settings,        etiqueta: 'Configuración',       grupo: 'sistema', permiso: 'configuracion:editar' },
]

const GRUPOS_LABEL: Record<string, string> = {
  principal:   'Principal',
  operaciones: 'Operaciones',
  analisis:    'Análisis',
  sistema:     'Sistema',
}

interface SidebarProps {
  notificacionesPendientes?: number
  abiertoMobil?: boolean
  onCerrarMobil?: () => void
}

export default function Sidebar({ 
  notificacionesPendientes = 0,
  abiertoMobil = false,
  onCerrarMobil
}: SidebarProps) {
  const { hasPermission, loading: loadingPermisos } = usePermissions()
  const pathname = usePathname()
  const router = useRouter()
  const supabase = crearClienteSupabase()

  const [colapsado, setColapsado] = useState(false)
  const [nombreUsuario, setNombreUsuario] = useState('')
  const [emailUsuario, setEmailUsuario] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')

  useEffect(() => {
    const guardado = localStorage.getItem('sidebar_colapsado')
    if (guardado) setColapsado(JSON.parse(guardado))
  }, [])

  useEffect(() => {
    localStorage.setItem('sidebar_colapsado', JSON.stringify(colapsado))
  }, [colapsado])

  useEffect(() => {
    supabase.auth.getUser().then((res: any) => {
      if (res.data && res.data.user) {
        setEmailUsuario(res.data.user.email ?? '')
        setNombreUsuario(res.data.user.user_metadata?.nombre_completo ?? res.data.user.email?.split('@')[0] ?? '')
        setAvatarUrl(res.data.user.user_metadata?.avatar_url ?? '')
      }
    })
  }, [supabase.auth])

  useEffect(() => {
    function manejarTecla(e: KeyboardEvent) {
      if (e.key === '[' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        setColapsado(c => !c)
      }
    }
    window.addEventListener('keydown', manejarTecla)
    return () => window.removeEventListener('keydown', manejarTecla)
  }, [])

  async function cerrarSesion() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const iniciales = nombreUsuario
    .split(' ')
    .slice(0, 2)
    .map(n => n[0])
    .join('')
    .toUpperCase() || '?'

  // While loading, show all items (permissions will refine once loaded)
  const filteredItems = loadingPermisos
    ? ITEMS_NAV
    : ITEMS_NAV.filter(item => !item.permiso || hasPermission(item.permiso))
  const gruposUnicos = [...new Set(filteredItems.map(i => i.grupo))]

  return (
    <AnimatePresence mode="wait">
      <div key="sidebar-container" className="contents">
        {/* Overlay para móvil */}
        {abiertoMobil && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCerrarMobil}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[60] lg:hidden"
          />
        )}

        <motion.nav
          initial={false}
          animate={{ 
            width: colapsado ? 80 : 280,
            x: abiertoMobil ? 0 : (typeof window !== 'undefined' && window.innerWidth < 1024 ? -280 : 0)
          }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className={cn(
            "fixed inset-y-0 left-0 lg:relative flex flex-col h-dvh shrink-0 overflow-hidden z-[70] lg:z-20",
            abiertoMobil ? "translate-x-0 shadow-[0_0_100px_rgba(0,0,0,0.5)]" : "-translate-x-full lg:translate-x-0"
          )}
          style={{
            background: 'linear-gradient(180deg, rgba(10,10,10,0.8) 0%, rgba(5,5,5,0.9) 100%)',
            backdropFilter: 'blur(40px)',
            borderRight: '1px solid rgba(255,255,255,0.05)',
          }}
        >
          {/* Luz de acento superior */}
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent pointer-events-none" />

          {/* Logo Section */}
          <div className="flex items-center gap-4 px-6 py-10 shrink-0 relative">
            <motion.div 
              className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 relative overflow-hidden group/logo"
              style={{ 
                background: 'var(--brand-primario)',
                boxShadow: '0 0 30px rgba(193, 244, 41, 0.2)' 
              }}
              whileHover={{ scale: 1.05, rotate: -5 }}
            >
              <div className="absolute inset-0 bg-gradient-to-tr from-black/20 to-transparent" />
              <Zap size={22} color="#000" strokeWidth={3} className="relative z-10" />
            </motion.div>
            
            <AnimatePresence>
              {!colapsado && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex flex-col"
                >
                  <span className="font-display text-2xl font-black italic leading-none tracking-tighter uppercase" style={{ color: 'var(--texto-primario)' }}>
                    GymCRM
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-[9px] uppercase tracking-[0.3em] font-bold text-brand-primario">
                      Zenith
                    </span>
                    <span className="h-[1px] w-4 bg-brand-primario/30" />
                    <span className="font-mono text-[9px] uppercase tracking-[0.3em] font-bold opacity-30">
                      Pro
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Navigation Area */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-4 space-y-8 scrollbar-hide">
            {gruposUnicos.map((grupo) => (
              <div key={grupo} className="space-y-3">
                <AnimatePresence>
                  {!colapsado && (
                    <motion.p
                      className="text-[9px] font-black uppercase tracking-[0.4em] px-4 opacity-20"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      {GRUPOS_LABEL[grupo]}
                    </motion.p>
                  )}
                </AnimatePresence>

                <div className="space-y-1">
                  {filteredItems.filter(i => i.grupo === grupo).map(item => {
                    const Icono = item.icono
                    const activo = pathname === item.href || pathname.startsWith(item.href + '/')
                    
                    return (
                      <Link key={item.href} href={item.href}>
                        <motion.div
                          className={cn(
                            "relative flex items-center gap-4 px-4 py-3.5 rounded-[18px] cursor-pointer transition-all duration-500 group",
                            activo ? "text-white" : "text-white/40 hover:text-white/70"
                          )}
                          whileHover={{ x: 4 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          {/* Active Background Glow */}
                          {activo && (
                            <motion.div 
                              layoutId="nav-active"
                              className="absolute inset-0 rounded-[18px] z-0"
                              style={{ 
                                background: 'rgba(255, 255, 255, 0.03)',
                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                boxShadow: 'inset 0 0 20px rgba(255, 255, 255, 0.02)'
                              }}
                            />
                          )}

                          {/* Left Indicator */}
                          {activo && (
                            <motion.div 
                              layoutId="nav-indicator"
                              className="absolute left-0 w-1 h-6 bg-brand-primario rounded-full z-10 shadow-[0_0_15px_rgba(193,244,41,0.5)]"
                            />
                          )}

                          <div className={cn(
                            "relative z-10 shrink-0 transition-all duration-500",
                            activo ? "scale-110 text-brand-primario" : "group-hover:scale-110 group-hover:text-white"
                          )}>
                            <Icono size={20} strokeWidth={activo ? 2.5 : 1.5} />
                            {activo && (
                              <div className="absolute inset-0 blur-md opacity-40 bg-brand-primario pointer-events-none" />
                            )}
                          </div>

                          <AnimatePresence>
                            {!colapsado && (
                              <motion.span
                                  className="relative z-10 text-[13px] font-bold tracking-tight whitespace-nowrap overflow-hidden font-display uppercase"
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -10 }}
                              >
                                {item.etiqueta}
                              </motion.span>
                            )}
                          </AnimatePresence>

                          {/* Tooltip for collapsed state */}
                          {colapsado && (
                            <div className="fixed left-24 px-3 py-2 bg-black border border-white/10 rounded-lg text-[10px] font-bold uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-[100] whitespace-nowrap shadow-2xl">
                              {item.etiqueta}
                            </div>
                          )}
                        </motion.div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Area: User Profile & Toggle */}
          <div className="p-4 shrink-0 border-t border-white/[0.03] bg-black/20 flex flex-col gap-3">
            <motion.div 
              className="flex items-center gap-3 p-2 rounded-2xl relative overflow-hidden group/user"
              whileHover={{ backgroundColor: 'rgba(255, 255, 255, 0.02)' }}
            >
              <div className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center relative overflow-hidden shadow-2xl border border-white/5"
                style={{ background: 'linear-gradient(135deg, #222, #000)' }}
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt={nombreUsuario} className="w-full h-full object-cover transition-transform duration-500 group-hover/user:scale-110" />
                ) : (
                  <span className="text-sm font-black text-white/50">{iniciales}</span>
                )}
                {/* Glow effect when online */}
                <div className="absolute bottom-1 right-1 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-black shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
              </div>

              <AnimatePresence>
                {!colapsado && (
                  <motion.div
                    className="flex-1 min-w-0"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                  >
                    <p className="text-[11px] font-black uppercase tracking-tight truncate text-white">
                      {nombreUsuario}
                    </p>
                    <p className="text-[9px] font-mono opacity-30 truncate text-white/50">
                      {emailUsuario}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {!colapsado && (
                <button 
                  onClick={cerrarSesion} 
                  className="shrink-0 p-2 rounded-xl transition-all hover:bg-white/5 hover:text-brand-secundario text-white/20"
                  title="Cerrar sesión"
                >
                  <LogOut size={16} />
                </button>
              )}
            </motion.div>

            {/* Collapse Toggle Button */}
            <button
              onClick={() => setColapsado(c => !c)}
              className={cn(
                "hidden lg:flex items-center justify-center p-3 rounded-xl transition-all duration-300 border border-white/5 bg-white/[0.02] hover:bg-white/10 hover:border-[#C1F429]/30 text-white/40 hover:text-[#C1F429] group/toggle",
                colapsado ? "w-full" : "w-full gap-3"
              )}
            >
              <motion.div animate={{ rotate: colapsado ? 180 : 0 }} className="shrink-0 transition-transform duration-300">
                <ChevronLeft size={16} strokeWidth={2.5} />
              </motion.div>
              {!colapsado && (
                <span className="text-[10px] font-black uppercase tracking-[0.2em] pt-0.5 whitespace-nowrap">
                  Contraer Menú
                </span>
              )}
            </button>
          </div>
        </motion.nav>
      </div>
    </AnimatePresence>
  )
}
