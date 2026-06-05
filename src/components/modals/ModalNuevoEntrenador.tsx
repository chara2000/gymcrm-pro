'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, User, Mail, Phone, Award, AlignLeft, Send, ShieldCheck, UserCheck, Lock } from 'lucide-react'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { generarPasswordTemporal } from '@/lib/auth/password'

interface ModalNuevoEntrenadorProps {
  abierto: boolean
  onCerrar: () => void
  gimnasioId: string
  onExito?: () => void
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
}

const ZenithInput = ({ icon: Icon, label, required, hint, ...props }: any) => (
  <motion.div variants={itemVariants} className="space-y-2">
    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">
      {label} {required && <span className="text-brand-primario">*</span>}
    </label>
    <div className="relative group">
      <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
        <Icon className="text-brand-primario" size={16} />
      </div>
      <input 
        {...props}
        required={required}
        className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none"
      />
    </div>
    {hint && <p className="text-[9px] text-white/30 font-bold ml-1">{hint}</p>}
  </motion.div>
)

export function ModalNuevoEntrenador({ abierto, onCerrar, gimnasioId, onExito }: ModalNuevoEntrenadorProps) {
  const supabase = crearClienteSupabase()
  const [enviando, setEnviando] = useState(false)
  const [datos, setDatos] = useState({
    nombre_completo: '',
    email: '',
    telefono: '',
    especialidad: '',
    certificaciones: '',
    bio: '',
    password: ''
  })

  const manejarEnvio = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!datos.nombre_completo || !datos.email) {
      toast.error('Nombre completo y email son obligatorios')
      return
    }

    setEnviando(true)
    try {
      const passwordFinal = datos.password.trim() || generarPasswordTemporal()

      // 1. Crear Auth User + Perfil con rol 'entrenador' via API segura
      const perfilResp = await fetch('/api/perfiles/crear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre_completo: datos.nombre_completo.toUpperCase(),
          email: datos.email.toLowerCase(),
          telefono: datos.telefono || null,
          rol: 'entrenador',
          gimnasio_id: gimnasioId,
          password: passwordFinal,
        }),
      })

      if (!perfilResp.ok) {
        const payload = await perfilResp.json().catch(() => ({}))
        throw new Error(payload?.error || 'No se pudo crear el perfil del entrenador')
      }

      const perfilPayload = await perfilResp.json()
      const perfil = perfilPayload?.perfil as { id: string } | undefined
      if (!perfil?.id) throw new Error('Perfil creado inválido')

      // 2. Crear registro en la tabla 'trainers'
      const certificacionesArray = datos.certificaciones
        ? datos.certificaciones.split(',').map(c => c.trim()).filter(Boolean)
        : []

      const { error: errorTrainer } = await supabase
        .from('trainers')
        .insert({
          perfil_id: perfil.id,
          gimnasio_id: gimnasioId,
          especialidad: datos.especialidad || 'General',
          certificaciones: certificacionesArray,
          bio: datos.bio || ''
        })

      if (errorTrainer) throw errorTrainer

      const msg = datos.password.trim()
        ? '¡Entrenador registrado! Puede ingresar con la contraseña asignada.'
        : '¡Entrenador registrado! Se generó una contraseña temporal; deberá cambiarla en el primer ingreso.'
      toast.success(msg)
      onExito?.()
      onCerrar()
      setDatos({
        nombre_completo: '',
        email: '',
        telefono: '',
        especialidad: '',
        certificaciones: '',
        bio: '',
        password: ''
      })
    } catch (error: any) {
      const errorMessage = error?.message || error?.details || 'Error desconocido';
      console.error('Error al guardar entrenador:', errorMessage, error);
      toast.error(errorMessage || 'Error al guardar el entrenador');
    } finally {
      setEnviando(false)
    }
  }

  if (!abierto) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/95 backdrop-blur-xl"
          onClick={onCerrar}
        />
        
        <motion.div 
          initial={{ scale: 0.95, opacity: 0, y: 20 }} 
          animate={{ scale: 1, opacity: 1, y: 0 }} 
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          transition={{ type: "spring", duration: 0.5 }}
          className="relative w-full max-w-2xl bg-black/40 border border-white/10 p-6 md:p-10 lg:p-16 rounded-[40px] shadow-[0_40px_80px_rgba(0,0,0,0.8)] overflow-hidden backdrop-blur-2xl"
        >
          {/* LUCES GRADIENTES DE FONDO */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-brand-primario/5 blur-[120px] -z-10 animate-pulse" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-red-500/5 rounded-full blur-[100px] -z-10" />

          {/* CABECERA */}
          <div className="flex justify-between items-center mb-12">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-xl bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20">
                    <UserCheck size={20} className="text-brand-primario" />
                 </div>
                 <p className="text-[10px] font-black uppercase tracking-[0.4em] text-brand-primario">Staff Specialist</p>
              </div>
              <h2 className="text-4xl lg:text-5xl font-black italic uppercase tracking-tighter text-white leading-none">
                Nuevo <span className="text-brand-primario">Entrenador</span>
              </h2>
            </div>
            <button 
              onClick={onCerrar} 
              className="w-14 h-14 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
            >
              <X size={24} className="group-hover:rotate-90 transition-transform text-white" />
            </button>
          </div>

          <form onSubmit={manejarEnvio} className="space-y-10">
            <motion.div 
              initial="hidden" 
              animate="visible"
              className="max-h-[55vh] overflow-y-auto pr-2 space-y-8 scrollbar-thin scrollbar-thumb-white/10"
            >
              <ZenithInput 
                name="nombre_completo" label="Identidad del Entrenador" icon={User} required 
                value={datos.nombre_completo}
                onChange={(e: any) => setDatos({...datos, nombre_completo: e.target.value})}
                placeholder="ESCRIBE EL NOMBRE COMPLETO..."
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <ZenithInput 
                  name="email" type="email" label="Email de Contacto" icon={Mail} required
                  value={datos.email}
                  onChange={(e: any) => setDatos({...datos, email: e.target.value})}
                  placeholder="CORREO@ZENITH.COM"
                />
                <ZenithInput 
                  name="telefono" label="Teléfono / Celular" icon={Phone} 
                  value={datos.telefono}
                  onChange={(e: any) => setDatos({...datos, telefono: e.target.value})}
                  placeholder="300 000 0000"
                />
              </div>

              {/* Contraseña de acceso a la App */}
              <ZenithInput
                name="password"
                type="password"
                label="Contraseña de Acceso App"
                icon={Lock}
                value={datos.password}
                onChange={(e: any) => setDatos({...datos, password: e.target.value})}
                placeholder="Mínimo 8 caracteres (opcional)"
                hint="Si lo dejas vacío, se generará una contraseña temporal segura. El entrenador deberá cambiarla al iniciar sesión."
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <ZenithInput 
                  name="especialidad" label="Área de Especialidad" icon={ShieldCheck} 
                  value={datos.especialidad}
                  onChange={(e: any) => setDatos({...datos, especialidad: e.target.value})}
                  placeholder="EJ. MUSCULACIÓN, YOGA, CROSSFIT..."
                />
                <ZenithInput 
                  name="certificaciones" label="Certificaciones" icon={Award} 
                  value={datos.certificaciones}
                  onChange={(e: any) => setDatos({...datos, certificaciones: e.target.value})}
                  placeholder="EJ. NSCA-CPT, CROSSFIT L2..."
                />
              </div>

              {/* Bio */}
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Biografía / Resumen</label>
                <div className="relative group">
                  <div className="absolute left-5 top-8 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                    <AlignLeft className="text-brand-primario" size={16} />
                  </div>
                  <textarea 
                    value={datos.bio}
                    onChange={(e) => setDatos({...datos, bio: e.target.value})}
                    className="w-full bg-white/[0.03] border border-white/10 rounded-3xl pl-16 pr-6 py-6 min-h-[140px] text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none resize-none"
                    placeholder="Escribe una breve biografía del entrenador..."
                  />
                </div>
              </div>
            </motion.div>

            {/* BOTONES */}
            <div className="flex flex-col sm:flex-row gap-6 pt-4">
              <button 
                type="button" 
                onClick={onCerrar}
                className="flex-1 h-20 rounded-[2rem] border border-white/5 text-[11px] font-black uppercase tracking-widest text-white/30 hover:bg-white/5 hover:text-white transition-all active:scale-95"
              >
                Cancelar
              </button>
              <button 
                type="submit" 
                disabled={enviando}
                className="flex-[2] h-20 rounded-[2rem] bg-brand-primario text-black text-[11px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all flex items-center justify-center gap-4 shadow-[0_20px_40px_rgba(193,244,41,0.3)] disabled:opacity-50 disabled:cursor-not-allowed group/btn active:scale-95"
              >
                {enviando ? (
                  <span className="flex items-center gap-3">
                    <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                    GUARDANDO...
                  </span>
                ) : (
                  <>
                    <Send size={20} className="group-hover/btn:translate-x-1 group-hover/btn:-translate-y-1 transition-transform" />
                    GUARDAR ENTRENADOR
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
