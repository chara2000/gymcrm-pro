'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Smartphone, Shield } from 'lucide-react'
import { toast } from 'sonner'

interface ModalHabilitarAccesoAppProps {
  abierto: boolean
  onCerrar: () => void
  email: string
  onConfirmar: (password: string) => Promise<void>
}

export function ModalHabilitarAccesoApp({
  abierto,
  onCerrar,
  email,
  onConfirmar,
}: ModalHabilitarAccesoAppProps) {
  const [password, setPassword] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [enviando, setEnviando] = useState(false)

  function cerrar() {
    if (enviando) return
    setPassword('')
    setConfirmar('')
    onCerrar()
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 8) {
      toast.error('La contraseña debe tener al menos 8 caracteres')
      return
    }
    if (password !== confirmar) {
      toast.error('Las contraseñas no coinciden')
      return
    }
    setEnviando(true)
    try {
      await onConfirmar(password)
      setPassword('')
      setConfirmar('')
      onCerrar()
    } catch {
      /* el padre muestra el toast de error */
    } finally {
      setEnviando(false)
    }
  }

  return (
    <AnimatePresence>
      {abierto && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <motion.div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={cerrar}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            className="relative w-full max-w-md rounded-[28px] border border-white/10 bg-[#0A0A0B] p-8 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center">
                  <Smartphone size={20} className="text-brand-primario" />
                </div>
                <div>
                  <h3 className="text-lg font-black uppercase tracking-tight text-white">
                    Acceso a la app
                  </h3>
                  <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mt-0.5">
                    {email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={cerrar}
                className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center text-white/40 hover:text-white"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-white/50 mb-6 leading-relaxed">
              Define la contraseña con la que el usuario ingresará directamente a la aplicación móvil.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-[9px] font-black uppercase tracking-widest text-white/40 mb-2 block">
                  Contraseña
                </label>
                <div className="relative">
                  <Shield size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-primario/70" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                    placeholder="Mínimo 8 caracteres"
                    className="w-full h-12 pl-11 pr-4 rounded-xl bg-white/[0.03] border border-white/10 text-sm text-white placeholder:text-white/20 focus:border-brand-primario/40 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-[9px] font-black uppercase tracking-widest text-white/40 mb-2 block">
                  Confirmar contraseña
                </label>
                <div className="relative">
                  <Shield size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-primario/70" />
                  <input
                    type="password"
                    value={confirmar}
                    onChange={(e) => setConfirmar(e.target.value)}
                    minLength={8}
                    required
                    placeholder="Repite la contraseña"
                    className="w-full h-12 pl-11 pr-4 rounded-xl bg-white/[0.03] border border-white/10 text-sm text-white placeholder:text-white/20 focus:border-brand-primario/40 outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={enviando}
                className="btn-zenith w-full h-12 mt-2 disabled:opacity-60"
              >
                {enviando ? 'Habilitando…' : 'Habilitar acceso'}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
