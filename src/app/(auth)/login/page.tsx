'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { useAuthStore } from '@/store/useAuthStore'
import { toast } from 'sonner'
import { 
  Eye, EyeOff, Dumbbell, Zap, 
  TrendingUp, Users, LogIn, Globe, 
  ShieldCheck, ArrowRight, Sparkles 
} from 'lucide-react'
import { cn } from '@/lib/utils'

const STATS = [
  { label: 'Miembros Activos', value: '+12.4K', icon: Users, color: 'text-brand-primario' },
  { label: 'Retención Global', value: '94.2%', icon: TrendingUp, color: 'text-brand-terciario' },
  { label: 'Uptime Sistema', value: '99.9%', icon: ShieldCheck, color: 'text-brand-cuaternario' },
]

export default function PaginaLogin() {
  const router = useRouter()
  const supabase = crearClienteSupabase()
  const { user, cargando: authCargando } = useAuthStore()

  useEffect(() => {
    if (!authCargando && user) {
      router.push('/dashboard')
    }
  }, [user, authCargando, router])

  const [email, setEmail] = useState('')

  const [contrasena, setContrasena] = useState('')
  const [mostrarContrasena, setMostrarContrasena] = useState(false)
  const [cargando, setCargando] = useState(false)

  async function manejarLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!email || !contrasena) {
      toast.error("COMPLETA LAS CREDENCIALES")
      return
    }
    setCargando(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password: contrasena })
      if (error) throw error

      if (data.user) {
        const { data: perfil } = await supabase
          .from('perfiles')
          .select('requiere_cambio_password')
          .eq('id', data.user.id)
          .maybeSingle()

        if (perfil?.requiere_cambio_password) {
          toast.info('Debes cambiar tu contraseña antes de continuar')
          router.push('/cambiar-password')
          router.refresh()
          return
        }
      }

      toast.success("ACCESO AUTORIZADO — BIENVENIDO A ZENITH")
      router.push('/dashboard')
      router.refresh()
    } catch (err: any) {
      toast.error(err.message || 'ERROR DE AUTENTICACIÓN')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6 relative overflow-hidden font-sans">
      {/* Cinematic Background Elements */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-brand-primario/10 blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-brand-terciario/10 blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.65\' numOctaves=\'3\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noise)\'/%3E%3C/svg%3E')] opacity-20 mix-blend-overlay pointer-events-none" />
      </div>

      {/* Floating Stats - Left Rail */}
      <div className="absolute left-10 top-1/2 -translate-y-1/2 hidden xl:flex flex-col gap-8 z-10">
        {STATS.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 + i * 0.1 }}
            className="flex items-center gap-6 group"
          >
            <div className={cn("w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-center transition-all group-hover:border-white/20 group-hover:bg-white/5", stat.color)}>
              <stat.icon size={24} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20">{stat.label}</p>
              <p className="text-2xl font-black italic uppercase tracking-tighter text-white">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main Login Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-[480px] z-10"
      >
        <div className="relative group">
          {/* Card Border Glow */}
          <div className="absolute -inset-1 bg-gradient-to-r from-brand-primario/20 via-brand-terciario/20 to-brand-cuaternario/20 rounded-[40px] blur-xl opacity-50 group-hover:opacity-100 transition duration-1000 group-hover:duration-200" />
          
          <div className="relative bg-black/60 backdrop-blur-3xl border border-white/10 rounded-[40px] p-12 overflow-hidden">
            {/* Branding */}
            <div className="mb-12">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-2xl bg-brand-primario flex items-center justify-center shadow-[0_0_30px_rgba(193,244,41,0.4)]">
                  <Dumbbell size={32} className="text-black" strokeWidth={2.5} />
                </div>
                <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
              </div>
              <h1 className="text-4xl font-black italic uppercase tracking-tighter text-white leading-none mb-2">
                ZENITH <span className="text-brand-primario">ELITE</span>
              </h1>
              <p className="text-[10px] font-black uppercase tracking-[0.5em] text-white/30">Intelligence Control Platform</p>
            </div>

            {/* Form */}
            <form onSubmit={manejarLogin} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-white/20 ml-2">Correo electrónico</label>
                <div className="relative group">
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full h-16 bg-white/[0.03] border border-white/5 rounded-2xl px-6 outline-none focus:border-brand-primario/30 transition-all text-sm font-bold text-white placeholder:text-white/10"
                    placeholder="admin@zenith.com"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-white/20 ml-2">Contraseña</label>
                <div className="relative group">
                  <input
                    type={mostrarContrasena ? 'text' : 'password'}
                    value={contrasena}
                    onChange={e => setContrasena(e.target.value)}
                    className="w-full h-16 bg-white/[0.03] border border-white/5 rounded-2xl px-6 pr-14 outline-none focus:border-brand-primario/30 transition-all text-sm font-mono text-white placeholder:text-white/10"
                    placeholder="••••••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarContrasena(!mostrarContrasena)}
                    className="absolute right-6 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors"
                  >
                    {mostrarContrasena ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <button
                disabled={cargando}
                className={cn(
                  "w-full h-18 bg-brand-primario text-black rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 transition-all hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_40px_rgba(193,244,41,0.2)] group/btn",
                  cargando && "opacity-50 cursor-not-allowed"
                )}
              >
                {cargando ? (
                  <Zap className="animate-spin" size={24} />
                ) : (
                  <>
                    <LogIn size={20} />
                    ACCEDER AL TERMINAL
                    <ArrowRight size={18} className="transition-transform group-hover/btn:translate-x-1" />
                  </>
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-12 flex flex-col items-center gap-6">
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  disabled
                  title="Próximamente"
                  aria-label="Inicio de sesión con Google no disponible"
                  className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/15 cursor-not-allowed"
                >
                  <Globe size={14} />
                  Google (próximamente)
                </button>
                <div className="w-1 h-1 rounded-full bg-white/10" />
                <Link
                  href="/recuperar-contrasena"
                  className="text-[10px] font-black uppercase tracking-widest text-white/20 hover:text-white transition-all"
                >
                  Olvidé mi contraseña
                </Link>
              </div>
              
              <div className="flex items-center gap-3 py-3 px-6 rounded-xl bg-white/[0.02] border border-white/5">
                <Sparkles size={14} className="text-brand-primario" />
                <p className="text-[9px] font-black uppercase tracking-widest text-white/30">
                  Powered by <span className="text-white">Antigravity AI Engine</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Decorative Orbs */}
      <div className="absolute right-20 bottom-20 flex flex-col items-end gap-2 opacity-20 hidden lg:flex">
        <p className="text-[8px] font-black uppercase tracking-[1em] text-white">System Status: Optimal</p>
        <div className="flex gap-1">
          {Array(12).fill(0).map((_, i) => (
            <div key={i} className="w-1 h-4 bg-brand-primario/40 rounded-full" />
          ))}
        </div>
      </div>
    </div>
  )
}
