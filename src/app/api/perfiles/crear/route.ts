import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { crearClienteServidor } from '@/lib/supabase/servidor'
import { logAudit } from '@/lib/auth/audit'
import { z } from 'zod'

const ROLES_PERMITIDOS = ['admin', 'recepcionista', 'entrenador', 'miembro', 'super_admin'] as const
const ROLES_CREADORES = ['super_admin', 'admin', 'recepcionista'] as const
const ROLES_ADMINISTRATIVOS = ['admin', 'super_admin'] as const

const CrearPerfilSchema = z.object({
  nombre_completo: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
  email: z.string().email('Email no válido'),
  telefono: z.string().optional().nullable(),
  rol: z.enum(ROLES_PERMITIDOS),
  gimnasio_id: z.string().uuid('ID de gimnasio inválido'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres')
})

export async function POST(request: Request) {
  const supabaseSesion = await crearClienteServidor()
  const {
    data: { user: usuarioSolicitante },
    error: authError,
  } = await supabaseSesion.auth.getUser()
  if (authError || !usuarioSolicitante) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 })
  }

  const { data: perfilSolicitante, error: perfilSolicitanteError } = await supabaseSesion
    .from('perfiles')
    .select('rol, gimnasio_id')
    .eq('id', usuarioSolicitante.id)
    .single()

  if (perfilSolicitanteError || !perfilSolicitante) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 403 })
  }

  if (!ROLES_CREADORES.includes(perfilSolicitante.rol as (typeof ROLES_CREADORES)[number])) {
    return NextResponse.json({ error: 'Sin permisos para crear perfiles.' }, { status: 403 })
  }

  const body = await request.json()
  
  const parsed = CrearPerfilSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }, { status: 400 })
  }
  
  const { nombre_completo, email, telefono, rol, gimnasio_id, password } = parsed.data

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: 'Falta configuración de Supabase Service Role Key en el servidor.' },
      { status: 500 }
    )
  }

  if (rol === 'super_admin' && perfilSolicitante.rol !== 'super_admin') {
    return NextResponse.json({ error: 'No puedes asignar el rol super_admin.' }, { status: 403 })
  }

  if (
    perfilSolicitante.rol === 'recepcionista' &&
    ROLES_ADMINISTRATIVOS.includes(rol as (typeof ROLES_ADMINISTRATIVOS)[number])
  ) {
    return NextResponse.json({ error: 'Recepcionista no puede crear perfiles administrativos.' }, { status: 403 })
  }

  if (
    perfilSolicitante.rol !== 'super_admin' &&
    perfilSolicitante.gimnasio_id !== gimnasio_id
  ) {
    return NextResponse.json({ error: 'No puedes crear perfiles en otro gimnasio.' }, { status: 403 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )

  const emailNorm = email.toLowerCase().trim()

  const { data: userData, error: createUserError } = await supabase.auth.admin.createUser({
    email: emailNorm,
    password,
    email_confirm: true,
    user_metadata: {
      nombre_completo,
      telefono: telefono ?? null,
    },
  })

  if (createUserError) {
    const msg = createUserError.message.toLowerCase()
    if (msg.includes('already been registered') || msg.includes('already exists')) {
      return NextResponse.json(
        {
          error:
            'Ya existe un usuario con ese email. Usa "Habilitar acceso" para vincular un miembro existente.',
        },
        { status: 409 }
      )
    }
    return NextResponse.json({ error: createUserError.message }, { status: 400 })
  }

  const usuarioCreado = userData?.user
  if (!usuarioCreado) {
    return NextResponse.json({ error: 'No se obtuvo el usuario en Supabase.' }, { status: 500 })
  }

  const perfilPayload: Record<string, unknown> = {
    id: usuarioCreado.id,
    nombre_completo,
    email: emailNorm,
    telefono: telefono ?? null,
    rol,
    gimnasio_id,
    esta_activo: true,
    requiere_cambio_password: true,
  }

  let { data: perfilData, error: perfilError } = await supabase
    .from('perfiles')
    .upsert(perfilPayload, { onConflict: 'id' })
    .select()
    .single()

  if (perfilError?.message.includes('requiere_cambio_password')) {
    delete perfilPayload.requiere_cambio_password
    const retry = await supabase.from('perfiles').upsert(perfilPayload, { onConflict: 'id' }).select().single()
    perfilData = retry.data
    perfilError = retry.error
  }

  if (perfilError) {
    return NextResponse.json({ error: perfilError.message }, { status: 400 })
  }

  await logAudit({
    usuario_id: usuarioSolicitante.id,
    accion: 'crear_perfil',
    modulo: 'perfiles',
    gimnasio_id,
    detalles: {
      perfil_id: usuarioCreado.id,
      email: emailNorm,
      rol,
      accion_tipo: 'usuario_nuevo',
    },
  })

  return NextResponse.json({ perfil: perfilData })
}
