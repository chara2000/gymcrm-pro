'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { toast } from 'sonner'
import { ShieldCheck } from 'lucide-react'

function validarPassword(pwd: string): string | null {
  if (pwd.length < 8) return 'Debe tener al menos 8 caracteres'
  if (!/[A-Z]/.test(pwd)) return 'Debe incluir al menos una mayúscula'
  if (!/[0-9]/.test(pwd)) return 'Debe incluir al menos un número'
  return null
}

export default function CambiarPasswordPage() {
  const router = useRouter()
  const supabase = crearClienteSupabase()
  const [password, setPassword] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [guardando, setGuardando] = useState(false)

  const manejarGuardar = async (e: React.FormEvent) => {
    e.preventDefault()
    const validacion = validarPassword(password)
    if (validacion) {
      toast.error(validacion)
      return
    }
    if (password !== confirmar) {
      toast.error('Las contraseñas no coinciden')
      return
    }

    setGuardando(true)
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error

      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        await supabase
          .from('perfiles')
          .update({ requiere_cambio_password: false })
          .eq('id', user.id)
      }

      toast.success('Contraseña actualizada. Ya puedes continuar.')
      router.push('/dashboard')
      router.refresh()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al cambiar contraseña'
      toast.error(msg)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-black/60 border border-white/10 rounded-3xl p-10">
        <div className="flex items-center gap-3 mb-6">
          <ShieldCheck className="text-brand-primario" size={24} />
          <h1 className="text-2xl font-black uppercase text-white">Cambio obligatorio</h1>
        </div>
        <p className="text-sm text-white/40 mb-8">
          Por seguridad debes establecer una nueva contraseña antes de usar el sistema.
        </p>

        <form onSubmit={manejarGuardar} className="space-y-4">
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-1">
              Nueva contraseña
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 w-full h-14 bg-white/[0.03] border border-white/10 rounded-2xl px-4 text-white outline-none focus:border-brand-primario/40"
              required
            />
          </div>
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-1">
              Confirmar contraseña
            </label>
            <input
              type="password"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              className="mt-2 w-full h-14 bg-white/[0.03] border border-white/10 rounded-2xl px-4 text-white outline-none focus:border-brand-primario/40"
              required
            />
          </div>
          <button
            type="submit"
            disabled={guardando}
            className="w-full h-14 bg-brand-primario text-black rounded-2xl font-black uppercase tracking-widest disabled:opacity-50"
          >
            {guardando ? 'Guardando...' : 'Actualizar y continuar'}
          </button>
        </form>
      </div>
    </div>
  )
}
