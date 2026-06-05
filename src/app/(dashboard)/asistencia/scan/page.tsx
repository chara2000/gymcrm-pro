'use client'

import { useState, useEffect, useRef } from 'react'
import GlassCard from '@/components/shared/GlassCard'
import { 
  QrCode, UserCheck, UserX, Scan, 
  History, ShieldCheck, AlertCircle, Search,
  ArrowRightLeft, LogIn, LogOut, Activity
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { attendanceService } from '@/modules/attendance/services/attendanceService'
import { useAuthStore } from '@/store/useAuthStore'
import { LiveAttendancePanel } from '@/modules/attendance/components/LiveAttendancePanel'

export default function PaginaScanner() {
  const { perfil } = useAuthStore()
  const gimnasio_id = perfil?.gimnasio_id
  const [codigo, setCodigo] = useState('')
  const [modo, setModo] = useState<'in' | 'out'>('in')
  const [metodo, setMetodo] = useState<'qr' | 'finger' | 'face'>('qr')
  const [cargando, setCargando] = useState(false)
  const [resultado, setResultado] = useState<any | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // Mantener el foco en el input para lectura QR continua
    const timer = setInterval(() => {
      inputRef.current?.focus()
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  async function procesarAsistencia(val?: string) {
    const cod = val || codigo
    if (!cod || !gimnasio_id) return
    
    setCargando(true)
    setResultado(null)

    try {
      let res
      if (modo === 'in') {
        res = await attendanceService.registerCheckIn(cod, gimnasio_id, metodo)
        playSuccess()
      } else {
        res = await attendanceService.registerCheckOut(cod, gimnasio_id, metodo)
        playSuccess()
      }

      setResultado({ 
        success: true, 
        miembro: res.miembro, 
        mensaje: modo === 'in' ? 'ACCESO PERMITIDO' : 'SALIDA REGISTRADA',
        detalles: modo === 'in' ? 'Bienvenido al gimnasio. ¡A entrenar duro!' : '¡Gracias por visitarnos! Te esperamos pronto.'
      })
      
      toast.success(`${modo === 'in' ? 'Bienvenido/a' : 'Hasta luego'}, ${res.miembro.nombres}`)
      setCodigo('')

    } catch (err: any) {
      playError()
      setResultado({ 
        success: false, 
        mensaje: 'ACCESO DENEGADO',
        detalles: err.message.toUpperCase()
      })
      toast.error(err.message)
    } finally {
      setCargando(false)
    }
  }

  function playSuccess() {
    const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3')
    audio.volume = 0.3
    audio.play().catch(() => {})
  }

  function playError() {
    const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2004/2004-preview.mp3')
    audio.volume = 0.3
    audio.play().catch(() => {})
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-5xl font-black italic uppercase tracking-tighter">
            Smart <span className="text-brand-primario">Access</span>
          </h1>
          <p className="text-[10px] font-bold uppercase tracking-[0.4em] opacity-30 mt-1">Control de acceso biométrico y validación de identidad</p>
        </div>

        <div className="flex bg-white/5 p-1.5 rounded-2xl border border-white/5">
          <button 
            onClick={() => setModo('in')}
            className={cn(
              "flex items-center gap-3 px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
              modo === 'in' ? "bg-exito text-black shadow-[0_0_20px_rgba(34,197,94,0.3)]" : "text-white/40 hover:text-white"
            )}
          >
            <LogIn size={16} /> Check-in
          </button>
          <button 
            onClick={() => setModo('out')}
            className={cn(
              "flex items-center gap-3 px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
              modo === 'out' ? "bg-brand-terciario text-black shadow-[0_0_20px_rgba(232,255,0,0.3)]" : "text-white/40 hover:text-white"
            )}
          >
            <LogOut size={16} /> Check-out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Scanner Column */}
        <div className="lg:col-span-4 space-y-8">
          <GlassCard className={cn(
            "p-10 text-center border-2 transition-all duration-500",
            modo === 'in' ? "border-exito/20 shadow-[0_0_50px_rgba(34,197,94,0.05)]" : "border-brand-terciario/20 shadow-[0_0_50px_rgba(232,255,0,0.05)]"
          )}>
            <div className="flex justify-center gap-3 mb-8">
              {[
                { id: 'qr', icon: QrCode, label: 'QR' },
                { id: 'finger', icon: Activity, label: 'HUELLA' },
                { id: 'face', icon: Scan, label: 'FACIAL' }
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMetodo(m.id as any)}
                  className={cn(
                    "flex flex-col items-center gap-2 p-3 rounded-xl border transition-all w-20",
                    metodo === m.id 
                      ? "bg-brand-primario/20 border-brand-primario text-brand-primario" 
                      : "bg-white/5 border-white/5 text-white/20 hover:text-white/40"
                  )}
                >
                  <m.icon size={20} />
                  <span className="text-[7px] font-black tracking-widest">{m.label}</span>
                </button>
              ))}
            </div>

            <div className="relative w-full aspect-square max-w-[240px] mx-auto mb-10 group">
              <div className={cn(
                "absolute inset-0 border-2 border-dashed rounded-3xl animate-pulso-glow",
                modo === 'in' ? "border-exito/30" : "border-brand-terciario/30"
              )} />
              
              <div className="absolute inset-0 flex items-center justify-center">
                <Scan size={80} className={cn(
                  "opacity-20",
                  modo === 'in' ? "text-exito" : "text-brand-terciario"
                )} />
              </div>
              
              <div className={cn(
                "absolute top-0 left-2 right-2 h-0.5 shadow-[0_0_15px_currentColor] animate-[scan_3s_ease-in-out_infinite]",
                modo === 'in' ? "bg-exito/50 text-exito" : "bg-brand-terciario/50 text-brand-terciario"
              )} />
            </div>

            <div className="space-y-6">
              <div className="relative">
                <QrCode className="absolute left-5 top-1/2 -translate-y-1/2 opacity-20" size={20} />
                <input 
                  ref={inputRef}
                  type="text" 
                  placeholder="ESCANEÉ QR O DIGITE ID" 
                  value={codigo}
                  autoFocus
                  onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === 'Enter' && procesarAsistencia()}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-5 pl-14 pr-6 text-sm font-black tracking-widest focus:border-white/20 focus:bg-white/10 transition-all outline-none text-center"
                />
              </div>
              <button 
                onClick={() => procesarAsistencia()}
                disabled={cargando}
                className={cn(
                  "w-full h-16 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] transition-all flex items-center justify-center gap-3",
                  modo === 'in' ? "bg-exito text-black hover:bg-exito/80" : "bg-brand-terciario text-black hover:bg-brand-terciario/80"
                )}
              >
                {cargando ? <Activity className="animate-spin" size={20} /> : 'PROCESAR ACCESO'}
              </button>
            </div>
          </GlassCard>

          <GlassCard className="p-8">
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30 mb-6">Auditoría del Sistema</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
                <div className="w-8 h-8 rounded-lg bg-exito/10 text-exito flex items-center justify-center"><ShieldCheck size={16} /></div>
                <p className="text-[9px] font-bold uppercase opacity-60">Sincronización Realtime Activa</p>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
                <div className="w-8 h-8 rounded-lg bg-brand-primario/10 text-brand-primario flex items-center justify-center"><Activity size={16} /></div>
                <p className="text-[9px] font-bold uppercase opacity-60">Servidor de Validación Online</p>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Dynamic Content Column */}
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            {resultado ? (
              <motion.div
                key="resultado"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="h-full"
              >
                <GlassCard className={cn(
                  "h-full flex flex-col p-12 border-2",
                  resultado.success 
                    ? (modo === 'in' ? "border-exito/30 bg-exito/5" : "border-brand-terciario/30 bg-brand-terciario/5")
                    : "border-peligro/30 bg-peligro/5"
                )}>
                  <div className="flex-1 flex flex-col items-center justify-center text-center">
                    <div className={cn(
                      "w-40 h-40 rounded-[56px] flex items-center justify-center mb-10 shadow-2xl relative",
                      resultado.success 
                        ? (modo === 'in' ? "bg-exito text-black" : "bg-brand-terciario text-black")
                        : "bg-peligro text-white"
                    )}>
                      {resultado.success ? (modo === 'in' ? <LogIn size={80} /> : <LogOut size={80} />) : <UserX size={80} />}
                      
                      {resultado.success && (
                        <motion.div 
                          initial={{ scale: 0 }} 
                          animate={{ scale: 1 }} 
                          className="absolute -top-2 -right-2 w-12 h-12 bg-[#0A0A0B] rounded-full flex items-center justify-center border-2 border-current"
                        >
                          <ShieldCheck size={24} />
                        </motion.div>
                      )}
                    </div>

                    <h2 className={cn(
                      "text-5xl font-black italic uppercase tracking-tighter mb-4",
                      resultado.success 
                        ? (modo === 'in' ? "text-exito" : "text-brand-terciario")
                        : "text-peligro"
                    )}>
                      {resultado.mensaje}
                    </h2>
                    
                    <p className="text-sm font-bold uppercase opacity-60 mb-12 tracking-widest max-w-md">{resultado.detalles}</p>

                    {resultado.miembro && (
                      <div className="w-full max-w-2xl bg-white/5 rounded-3xl p-8 border border-white/5">
                        <div className="flex items-center gap-6 text-left">
                          <div className="w-24 h-24 rounded-3xl bg-white/10 border border-white/10 overflow-hidden shrink-0">
                            {resultado.miembro.foto_perfil ? (
                              <img src={resultado.miembro.foto_perfil} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center font-black text-3xl text-brand-primario italic">
                                {resultado.miembro.nombre_completo?.[0]?.toUpperCase() || '?'}
                              </div>
                            )}
                          </div>
                          <div className="flex-1">
                            <p className="text-[10px] font-black uppercase opacity-30 tracking-[0.2em] mb-1">Identidad Verificada</p>
                            <h3 className="text-3xl font-black italic uppercase tracking-tight leading-none mb-3">
                              {resultado.miembro.nombre_completo || `${resultado.miembro.nombres || ''} ${resultado.miembro.apellidos || ''}`.trim()}
                            </h3>
                            <div className="flex flex-wrap gap-3">
                              <span className="badge bg-white/10 text-white border-white/10 text-[9px] px-3">ID: {resultado.miembro.codigo_miembro || 'S/N'}</span>
                              <span className="badge bg-brand-primario/20 text-brand-primario border-brand-primario/30 text-[9px] px-3 uppercase text-center flex items-center justify-center">Miembro Verificado</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <button 
                    onClick={() => { setResultado(null); setCodigo(''); }}
                    className="mt-12 text-[10px] font-black uppercase tracking-[0.3em] opacity-30 hover:opacity-100 transition-opacity flex items-center gap-3 self-center"
                  >
                    <ArrowRightLeft size={14} /> Presione para continuar
                  </button>
                </GlassCard>
              </motion.div>
            ) : (
              <motion.div
                key="panel"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-8"
              >
                {gimnasio_id && <LiveAttendancePanel gimnasio_id={gimnasio_id} />}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <style jsx global>{`
        @keyframes scan {
          0%, 100% { top: 5%; }
          50% { top: 95%; }
        }
      `}</style>
    </div>
  )
}
