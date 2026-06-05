import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { crearClienteServidor } from '@/lib/supabase/servidor'
import { logAudit } from '@/lib/auth/audit'

const ROLES_AUTORIZADOS = ['super_admin', 'admin', 'recepcionista'] as const

const HabilitarAccesoSchema = z.object({
  miembro_id: z.string().uuid().optional(),
  perfil_id: z.string().uuid().optional(),
  rol: z.enum(['miembro', 'entrenador']).default('miembro'),
  email: z.string().email(),
  nombre_completo: z.string().min(2),
  gimnasio_id: z.string().uuid(),
  telefono: z.string().optional().nullable(),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
}).refine((data) => data.miembro_id || data.perfil_id, {
  message: 'Debes indicar el miembro o el perfil a habilitar.',
})

export async function POST(request: Request) {
  const supabaseSesion = await crearClienteServidor()
  const {
    data: { user },
    error: authError,
  } = await supabaseSesion.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 })
  }

  const { data: perfilSolicitante, error: perfilSolicitanteError } = await supabaseSesion
    .from('perfiles')
    .select('rol, gimnasio_id')
    .eq('id', user.id)
    .single()

  if (perfilSolicitanteError || !perfilSolicitante) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 403 })
  }

  if (!ROLES_AUTORIZADOS.includes(perfilSolicitante.rol as (typeof ROLES_AUTORIZADOS)[number])) {
    return NextResponse.json({ error: 'Sin permisos para habilitar acceso.' }, { status: 403 })
  }

  const body = await request.json()
  const parsed = HabilitarAccesoSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Datos inválidos' },
      { status: 400 }
    )
  }

  const { miembro_id, perfil_id, rol, email, nombre_completo, gimnasio_id, telefono, password } = parsed.data

  if (
    perfilSolicitante.rol !== 'super_admin' &&
    perfilSolicitante.gimnasio_id !== gimnasio_id
  ) {
    return NextResponse.json({ error: 'No puedes habilitar acceso en otro gimnasio.' }, { status: 403 })
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: 'Error de configuración del servidor' }, { status: 500 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )

  const emailNorm = email.toLowerCase().trim()
  let miembroVinculado: { id: string; perfil_id: string | null; gimnasio_id: string } | null = null

  if (miembro_id) {
    const { data: miembro, error: miembroError } = await supabase
      .from('miembros')
      .select('id, perfil_id, gimnasio_id')
      .eq('id', miembro_id)
      .eq('gimnasio_id', gimnasio_id)
      .maybeSingle()

    if (miembroError || !miembro) {
      return NextResponse.json({ error: 'Miembro no encontrado en este gimnasio.' }, { status: 404 })
    }

    miembroVinculado = miembro

    if (perfil_id && miembro.perfil_id && miembro.perfil_id !== perfil_id) {
      return NextResponse.json(
        { error: 'El miembro ya está vinculado a otro perfil.' },
        { status: 409 }
      )
    }
  }

  const { data: authData, error: createError } = await supabase.auth.admin.createUser({
    email: emailNorm,
    password,
    email_confirm: true,
    user_metadata: { nombre_completo, telefono: telefono ?? null },
  })

  let perfilId: string | null = authData?.user?.id ?? null
  let accionTipo: 'usuario_nuevo' | 'vinculacion_existente' = 'usuario_nuevo'

  if (createError) {
    const msg = createError.message.toLowerCase()
    if (!msg.includes('already been registered') && !msg.includes('already exists')) {
      return NextResponse.json({ error: createError.message }, { status: 400 })
    }

    const { data: listData, error: listError } = await supabase.auth.admin.listUsers()
    if (listError) {
      return NextResponse.json({ error: 'Error al buscar el usuario existente.' }, { status: 500 })
    }

    const existingUser = listData.users.find((u) => u.email?.toLowerCase() === emailNorm)
    if (!existingUser) {
      return NextResponse.json({ error: 'No se pudo vincular el usuario existente.' }, { status: 500 })
    }

    const { data: perfilExistente, error: perfilExistenteError } = await supabase
      .from('perfiles')
      .select('id, gimnasio_id, rol, esta_activo')
      .eq('id', existingUser.id)
      .maybeSingle()

    if (perfilExistenteError) {
      return NextResponse.json({ error: 'Error al validar el perfil existente.' }, { status: 500 })
    }

    if (perfil_id && perfil_id !== existingUser.id) {
      return NextResponse.json(
        { error: 'El email ya pertenece a otro usuario distinto al perfil indicado.' },
        { status: 409 }
      )
    }

    if (miembroVinculado?.perfil_id && miembroVinculado.perfil_id !== existingUser.id) {
      return NextResponse.json(
        { error: 'Este miembro ya está vinculado a otro usuario.' },
        { status: 409 }
      )
    }

    if (
      perfilExistente?.gimnasio_id &&
      perfilExistente.gimnasio_id !== gimnasio_id &&
      perfilSolicitante.rol !== 'super_admin'
    ) {
      return NextResponse.json(
        { error: 'El usuario ya pertenece a otro gimnasio. No se puede reasignar.' },
        { status: 403 }
      )
    }

    if (
      perfilExistente &&
      perfilExistente.rol !== rol &&
      perfilExistente.rol !== 'miembro' &&
      !['super_admin', 'admin'].includes(perfilSolicitante.rol)
    ) {
      return NextResponse.json(
        { error: 'El usuario existente tiene un rol incompatible para esta operación.' },
        { status: 409 }
      )
    }

    const { error: updatePwdError } = await supabase.auth.admin.updateUserById(existingUser.id, {
      password,
      user_metadata: { nombre_completo, telefono: telefono ?? null },
    })
    if (updatePwdError) {
      return NextResponse.json({ error: updatePwdError.message }, { status: 400 })
    }

    perfilId = existingUser.id
    accionTipo = 'vinculacion_existente'
  }

  if (!perfilId) {
    return NextResponse.json({ error: 'No se pudo obtener el ID del usuario.' }, { status: 500 })
  }

  const perfilPayload: Record<string, unknown> = {
    id: perfilId,
    nombre_completo,
    email: emailNorm,
    telefono: telefono ?? null,
    rol,
    gimnasio_id,
    esta_activo: true,
    requiere_cambio_password: true,
  }

  const { error: perfilError } = await supabase.from('perfiles').upsert(perfilPayload, { onConflict: 'id' })

  if (perfilError) {
    if (perfilError.message.includes('requiere_cambio_password')) {
      delete perfilPayload.requiere_cambio_password
      const { error: retryError } = await supabase.from('perfiles').upsert(perfilPayload, { onConflict: 'id' })
      if (retryError) {
        return NextResponse.json(
          { error: 'Error al actualizar perfil: ' + retryError.message },
          { status: 400 }
        )
      }
    } else {
      return NextResponse.json(
        { error: 'Error al actualizar perfil: ' + perfilError.message },
        { status: 400 }
      )
    }
  }

  if (miembro_id) {
    const { error: miembroError } = await supabase
      .from('miembros')
      .update({ perfil_id: perfilId })
      .eq('id', miembro_id)
      .eq('gimnasio_id', gimnasio_id)

    if (miembroError) {
      return NextResponse.json(
        { error: 'Error al vincular con el miembro: ' + miembroError.message },
        { status: 400 }
      )
    }
  }

  await logAudit({
    usuario_id: user.id,
    accion: 'habilitar_acceso',
    modulo: 'perfiles',
    gimnasio_id,
    detalles: {
      perfil_id: perfilId,
      miembro_id: miembro_id ?? null,
      email: emailNorm,
      rol,
      accion_tipo: accionTipo,
    },
  })

  return NextResponse.json({ success: true, perfilId })
}
