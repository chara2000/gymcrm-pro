'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { toast } from 'sonner'
import { Dumbbell, Building2, UserPlus } from 'lucide-react'
import { z } from 'zod'

export default function PaginaRegistro() {
  const router = useRouter()
  const supabase = crearClienteSupabase()

  const [cargando, setCargando] = useState(false)
  const [form, setForm] = useState({
    nombre_completo: '',
    nombre_gym: '',
    email: '',
    contrasena: '',
  })

  const actualizar = (campo: string, valor: string) =>
    setForm(f => ({ ...f, [campo]: valor }))

  const RegistroSchema = z.object({
    nombre_completo: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
    nombre_gym: z.string().min(2, "El nombre del gimnasio debe tener al menos 2 caracteres"),
    email: z.string().email("El formato de email no es válido"),
    contrasena: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
  });

  async function manejarRegistro(e: React.FormEvent) {
    e.preventDefault()
    
    const validacion = RegistroSchema.safeParse(form);
    
    if (!validacion.success) {
      toast.error(validacion.error.issues[0]?.message || "Verifica los datos del formulario");
      return;
    }

    setCargando(true)
    try {
      const { error } = await supabase.auth.signUp({
        email: form.email,
        password: form.contrasena,
        options: {
          data: {
            nombre_completo: form.nombre_completo,
            nombre_gym: form.nombre_gym,
          },
        },
      })
      if (error) throw error
      toast.success("¡Cuenta creada! Revisa tu email para confirmar. 🎉")
      router.push('/login')
    } catch (err: unknown) {
      const mensaje = err instanceof Error ? err.message : 'Error al registrar'
      if (mensaje.includes('already registered')) {
        toast.error("Este email ya está registrado")
      } else {
        toast.error("Ocurrió un problema. Intenta de nuevo →")
      }
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center relative overflow-hidden"
      style={{ background: 'var(--bg-base)' }}>
      <div className="absolute inset-0 patron-geometrico pointer-events-none" />

      <motion.div
        className="w-full max-w-md mx-4"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
            style={{ background: 'var(--brand-primario)' }}>
            <Dumbbell size={32} color="#000" strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--texto-primario)' }}>
            GymCRM <span className="font-mono" style={{ color: 'var(--brand-primario)' }}>Pro</span>
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--texto-secundario)' }}>
            Registra tu gimnasio en 30 segundos
          </p>
        </div>

        <div className="p-8 rounded-2xl"
          style={{
            background: 'var(--bg-overlay)',
            border: '1px solid var(--borde-default)',
            backdropFilter: 'blur(20px)',
          }}>
          <h2 className="text-xl font-bold mb-6" style={{ color: 'var(--texto-primario)' }}>
            Crear cuenta
          </h2>

          <form onSubmit={manejarRegistro} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="nombre" className="text-sm font-medium" style={{ color: 'var(--texto-secundario)' }}>
                Tu nombre completo
              </label>
              <input id="nombre" type="text" className="input-base"
                placeholder="Juan García" value={form.nombre_completo}
                onChange={e => actualizar('nombre_completo', e.target.value)} required />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="gym" className="text-sm font-medium" style={{ color: 'var(--texto-secundario)' }}>
                <Building2 size={14} className="inline mr-1" />Nombre de tu gimnasio
              </label>
              <input id="gym" type="text" className="input-base"
                placeholder="Power Gym Medellín" value={form.nombre_gym}
                onChange={e => actualizar('nombre_gym', e.target.value)} required />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-email" className="text-sm font-medium" style={{ color: 'var(--texto-secundario)' }}>
                Email de administrador
              </label>
              <input id="reg-email" type="email" className="input-base"
                placeholder="admin@migym.com" value={form.email}
                onChange={e => actualizar('email', e.target.value)} required />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-pass" className="text-sm font-medium" style={{ color: 'var(--texto-secundario)' }}>
                Contraseña (mín. 8 caracteres)
              </label>
              <input id="reg-pass" type="password" className="input-base"
                placeholder="••••••••" value={form.contrasena}
                onChange={e => actualizar('contrasena', e.target.value)} required />
            </div>

            <button type="submit" disabled={cargando} className="btn-primario w-full mt-2 h-11">
              {cargando ? (
                <><span className="inline-block w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />Creando...</>
              ) : (
                <><UserPlus size={18} />Crear mi gimnasio</>
              )}
            </button>
          </form>

          <p className="text-center text-sm mt-5" style={{ color: 'var(--texto-secundario)' }}>
            ¿Ya tienes cuenta?{' '}
            <a href="/login" className="font-semibold hover:underline" style={{ color: 'var(--brand-primario)' }}>
              Iniciar sesión
            </a>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
