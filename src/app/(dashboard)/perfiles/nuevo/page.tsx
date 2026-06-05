'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { UserPlus, ArrowLeft, Shield, Mail, Phone, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { SEO } from '@/components/shared/SEO'
import { useAuthStore } from '@/store/useAuthStore'
import { cn } from '@/lib/utils'

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Administrador' },
  { value: 'recepcionista', label: 'Recepcionista' },
  { value: 'entrenador', label: 'Entrenador' },
  { value: 'miembro', label: 'Cliente' },
  { value: 'super_admin', label: 'Super Admin' },
] as const

export default function NuevoPerfilPage() {
  const router = useRouter()
  const gimnasio_id = useAuthStore((state) => state.perfil?.gimnasio_id ?? '')
  const miRol = useAuthStore((state) => state.perfil?.rol)
  const rolesDisponibles = ROLE_OPTIONS.filter(
    (o) => o.value !== 'super_admin' || miRol === 'super_admin'
  )
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [telefono, setTelefono] = useState('')
  const [rol, setRol] = useState('admin')
  const [password, setPassword] = useState('')
  const [enviando, setEnviando] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!gimnasio_id) {
      toast.error('No hay gimnasio asignado')
      return
    }
    if (!nombre.trim() || !email.trim() || !password.trim()) {
      toast.error('Completa nombre, email y contraseña')
      return
    }

    setEnviando(true)
    try {
      const response = await fetch('/api/perfiles/crear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre_completo: nombre.trim(),
          email: email.trim(),
          telefono: telefono.trim() || null,
          rol,
          gimnasio_id,
          password: password.trim(),
        }),
      })

      const body = await response.json()
      if (!response.ok) {
        throw new Error(body?.error || 'Error al crear perfil')
      }

      toast.success('Perfil creado con éxito')
      router.push('/perfiles')
    } catch (error: any) {
      toast.error(error?.message ?? 'No se pudo crear el perfil')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto pb-24">
      <SEO title="Crear perfil — GymCRM Pro" description="Generar nuevo perfil de usuario" />

      <div className="flex items-center justify-between gap-4 mb-10">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">Gestión de permisos</p>
          <h1 className="text-5xl font-black uppercase text-white">NUEVO ROL</h1>
        </div>
        <Link href="/perfiles" className="btn-zenith-outline px-6 h-14 text-[10px] font-black uppercase">
          <ArrowLeft size={16} /> Volver a perfiles
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 bg-black/30 border border-white/10 rounded-[40px] p-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <label className="space-y-2 text-[10px] uppercase text-white/40 font-black">
            Nombre completo
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full h-16 rounded-3xl bg-white/[0.03] border border-white/10 px-6 text-white outline-none focus:border-brand-primario/30"
              placeholder="Ej. Ana Pérez"
            />
          </label>
          <label className="space-y-2 text-[10px] uppercase text-white/40 font-black">
            Correo electrónico
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-16 rounded-3xl bg-white/[0.03] border border-white/10 px-6 text-white outline-none focus:border-brand-primario/30"
              placeholder="ana@ejemplo.com"
            />
          </label>
          <label className="space-y-2 text-[10px] uppercase text-white/40 font-black">
            Teléfono
            <input
              type="tel"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="w-full h-16 rounded-3xl bg-white/[0.03] border border-white/10 px-6 text-white outline-none focus:border-brand-primario/30"
              placeholder="+57 300 000 0000"
            />
          </label>
          <label className="space-y-2 text-[10px] uppercase text-white/40 font-black">
            Rol asignado
            <select
              value={rol}
              onChange={(e) => setRol(e.target.value)}
              className="w-full h-16 rounded-3xl bg-white/[0.03] border border-white/10 px-6 text-white outline-none focus:border-brand-primario/30"
            >
              {rolesDisponibles.map((option) => (
                <option key={option.value} value={option.value} className="bg-[#0A0A0B] text-white">
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2 text-[10px] uppercase text-white/40 font-black md:col-span-2">
            Contraseña temporal
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-16 rounded-3xl bg-white/[0.03] border border-white/10 px-6 text-white outline-none focus:border-brand-primario/30"
              placeholder="Escribe una contraseña segura"
            />
          </label>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="text-[10px] uppercase text-white/40">
            Este perfil se creará en Supabase Auth y en la tabla <span className="text-white">perfiles</span>.
          </div>
          <button
            type="submit"
            disabled={enviando}
            className={cn(
              'h-16 rounded-3xl px-8 text-[10px] font-black uppercase tracking-[0.3em] transition-all',
              enviando ? 'bg-white/10 text-white/40' : 'bg-brand-primario text-black hover:bg-white'
            )}
          >
            {enviando ? 'CREANDO...' : 'CREAR PERFIL'}
          </button>
        </div>
      </form>
    </div>
  )
}
