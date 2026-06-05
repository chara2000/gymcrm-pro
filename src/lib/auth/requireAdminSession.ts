import { crearClienteServidor } from '@/lib/supabase/servidor'

const ROLES_ADMIN = ['admin', 'super_admin'] as const

export type AdminSession = {
  user: { id: string; email?: string }
  perfil: { rol: string; gimnasio_id: string | null }
}

export async function requireAdminSession(): Promise<
  | { ok: true; session: AdminSession }
  | { ok: false; status: number; error: string }
> {
  const supabase = await crearClienteServidor()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { ok: false, status: 401, error: 'No autenticado' }
  }

  const { data: perfil, error: perfilError } = await supabase
    .from('perfiles')
    .select('rol, gimnasio_id')
    .eq('id', user.id)
    .single()

  if (perfilError || !perfil || !ROLES_ADMIN.includes(perfil.rol as (typeof ROLES_ADMIN)[number])) {
    return { ok: false, status: 403, error: 'Sin permisos de administrador' }
  }

  return {
    ok: true,
    session: {
      user: { id: user.id, email: user.email },
      perfil: { rol: perfil.rol, gimnasio_id: perfil.gimnasio_id },
    },
  }
}
