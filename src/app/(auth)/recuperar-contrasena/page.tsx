'use client'

import { useState } from 'react'
import Link from 'next/link'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { toast } from 'sonner'
import { ArrowLeft, Mail } from 'lucide-react'

export default function RecuperarContrasenaPage() {
  const supabase = crearClienteSupabase()
  const [email, setEmail] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState(false)

  const manejarEnvio = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) {
      toast.error('Ingresa tu correo electrónico')
      return
    }

    setEnviando(true)
    try {
      const redirectTo = `${window.location.origin}/actualizar-contrasena`
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo,
      })
      if (error) throw error
      setEnviado(true)
      toast.success('Revisa tu bandeja de entrada para restablecer la contraseña')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'No se pudo enviar el correo'
      toast.error(msg)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-black/60 border border-white/10 rounded-3xl p-10">
        <Link href="/login" className="inline-flex items-center gap-2 text-white/40 hover:text-white text-xs font-bold uppercase tracking-widest mb-8">
          <ArrowLeft size={14} />
          Volver al login
        </Link>

        <h1 className="text-2xl font-black uppercase text-white mb-2">Recuperar acceso</h1>
        <p className="text-sm text-white/40 mb-8">
          Te enviaremos un enlace seguro para restablecer tu contraseña.
        </p>

        {enviado ? (
          <p className="text-sm text-brand-primario font-semibold">
            Si el correo existe en el sistema, recibirás las instrucciones en unos minutos.
          </p>
        ) : (
          <form onSubmit={manejarEnvio} className="space-y-4">
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-1">
                Correo electrónico
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full h-14 bg-white/[0.03] border border-white/10 rounded-2xl px-4 text-white outline-none focus:border-brand-primario/40"
                placeholder="tu@correo.com"
                required
              />
            </div>
            <button
              type="submit"
              disabled={enviando}
              className="w-full h-14 bg-brand-primario text-black rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Mail size={16} />
              {enviando ? 'Enviando...' : 'Enviar enlace'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
