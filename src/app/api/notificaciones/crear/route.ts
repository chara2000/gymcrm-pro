import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { crearClienteServidor } from '@/lib/supabase/servidor'
import { logAudit } from '@/lib/auth/audit'

type BodyNotificacion = {
  usuario_id?: string
  titulo?: string
  cuerpo?: string
  tipo?: string
  url_accion?: string
}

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
    .select('id, rol, gimnasio_id')
    .eq('id', user.id)
    .single()

  if (perfilSolicitanteError || !perfilSolicitante) {
    return NextResponse.json({ error: 'Perfil no encontrado.' }, { status: 403 })
  }

  const ROLES_AUTORIZADOS = ['super_admin', 'admin', 'recepcionista', 'entrenador']
  if (!ROLES_AUTORIZADOS.includes(perfilSolicitante.rol)) {
    return NextResponse.json({ error: 'Rol no autorizado para crear notificaciones.' }, { status: 403 })
  }


  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: 'Falta configuración de Supabase en servidor.' }, { status: 500 })
  }

  const body = (await request.json()) as BodyNotificacion
  const usuario_id = body.usuario_id?.trim()
  const titulo = body.titulo?.trim()
  const cuerpo = body.cuerpo?.trim() || null
  const tipo = body.tipo?.trim() || 'info'
  const url_accion = body.url_accion?.trim() || null

  if (!usuario_id || !titulo) {
    return NextResponse.json({ error: 'usuario_id y titulo son obligatorios.' }, { status: 400 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )

  const { data: perfilDestino, error: perfilError } = await supabase
    .from('perfiles')
    .select('id, gimnasio_id')
    .eq('id', usuario_id)
    .single()

  if (perfilError || !perfilDestino) {
    return NextResponse.json({ error: 'Destinatario no encontrado.' }, { status: 404 })
  }

  if (
    perfilSolicitante.rol !== 'super_admin' &&
    perfilDestino.gimnasio_id !== perfilSolicitante.gimnasio_id
  ) {
    return NextResponse.json({ error: 'No autorizado para notificar a otro gimnasio.' }, { status: 403 })
  }

  const { data, error } = await supabase
    .from('notificaciones')
    .insert({
      usuario_id,
      titulo,
      cuerpo,
      tipo,
      leida: false,
      url_accion,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }

  await logAudit({
    usuario_id: user.id,
    accion: 'crear_notificacion',
    modulo: 'notificaciones',
    gimnasio_id: perfilSolicitante.gimnasio_id,
    detalles: {
      notificacion_id: data.id,
      destinatario_id: usuario_id,
      tipo,
      titulo,
    },
  })

  return NextResponse.json({ notificacion: data })
}
