import { crearClienteSupabase } from '@/lib/supabase/cliente'

export type PlantillaRutina = {
  id: string
  nombre: string
  descripcion?: string | null
  objetivo?: string | null
  nivel?: string | null
  duracion_estimada?: number | null
  gimnasio_id?: string | null
  miembro_id?: string | null
  es_plantilla?: boolean | null
}

export type AsignarRutinaParams = {
  plantilla: PlantillaRutina
  miembroId: string
  gimnasioId: string
  entrenadorPerfilId?: string | null
}

const supabase = crearClienteSupabase()

function esColumnaInexistente(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  const msg = (error.message || '').toLowerCase()
  return (
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    msg.includes('plantilla_id') ||
    msg.includes('does not exist') ||
    msg.includes('column') && msg.includes('does not exist')
  )
}

export function mensajeErrorSupabase(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message || fallback
  if (!error || typeof error !== 'object') return fallback
  const e = error as { message?: string; code?: string; details?: string; hint?: string }
  const partes = [e.message, e.details, e.hint, e.code].filter(Boolean)
  return partes.length > 0 ? partes.join(' — ') : fallback
}

/** Carga plantillas del gimnasio (resiliente a columnas / RLS) */
export async function listarPlantillasGym(
  gimnasioId: string,
  busqueda?: string
): Promise<PlantillaRutina[]> {
  if (!gimnasioId) return []

  const termino = busqueda?.trim()

  const intentos: Array<() => ReturnType<typeof supabase.from>> = [
    () => {
      let q = supabase
        .from('planes_entrenamiento')
        .select('*')
        .eq('gimnasio_id', gimnasioId)
        .eq('es_plantilla', true)
        .order('nombre', { ascending: true })
        .limit(50)
      if (termino) q = q.ilike('nombre', `%${termino}%`)
      return q
    },
    () => {
      let q = supabase
        .from('planes_entrenamiento')
        .select('*')
        .eq('gimnasio_id', gimnasioId)
        .is('miembro_id', null)
        .order('nombre', { ascending: true })
        .limit(50)
      if (termino) q = q.ilike('nombre', `%${termino}%`)
      return q
    },
    () => {
      let q = supabase
        .from('planes_entrenamiento')
        .select('*')
        .is('miembro_id', null)
        .order('nombre', { ascending: true })
        .limit(80)
      if (termino) q = q.ilike('nombre', `%${termino}%`)
      return q
    },
  ]

  for (const build of intentos) {
    const { data, error } = await build()
    if (!error && data) {
      return (data as PlantillaRutina[]).filter((row) => {
        if (row.gimnasio_id && row.gimnasio_id !== gimnasioId) return false
        if (row.miembro_id) return false
        if (row.es_plantilla === false) return false
        return true
      })
    }
    if (error && !esColumnaInexistente(error)) {
      throw new Error(mensajeErrorSupabase(error, 'No se pudieron cargar las plantillas'))
    }
  }

  return []
}

/** IDs de miembros que ya tienen esta plantilla asignada */
export async function getMiembrosConRutinaAsignada(
  plantillaId: string,
  nombrePlantilla: string,
  gimnasioId: string
): Promise<Set<string>> {
  const ids = new Set<string>()

  const { data: porPlantilla, error: errPlantilla } = await supabase
    .from('planes_entrenamiento')
    .select('miembro_id')
    .eq('es_plantilla', false)
    .eq('gimnasio_id', gimnasioId)
    .eq('plantilla_id', plantillaId)
    .not('miembro_id', 'is', null)

  if (!errPlantilla) {
    ;(porPlantilla || []).forEach((r: { miembro_id: string | null }) => {
      if (r.miembro_id) ids.add(r.miembro_id)
    })
  }

  const { data: porNombre, error: errNombre } = await supabase
    .from('planes_entrenamiento')
    .select('miembro_id')
    .eq('es_plantilla', false)
    .eq('gimnasio_id', gimnasioId)
    .eq('nombre', nombrePlantilla)
    .not('miembro_id', 'is', null)

  if (!errNombre) {
    ;(porNombre || []).forEach((r: { miembro_id: string | null }) => {
      if (r.miembro_id) ids.add(r.miembro_id)
    })
  } else if (!esColumnaInexistente(errNombre)) {
    const { data: soloNombre } = await supabase
      .from('planes_entrenamiento')
      .select('miembro_id')
      .eq('es_plantilla', false)
      .eq('gimnasio_id', gimnasioId)
      .eq('nombre', nombrePlantilla)
      .not('miembro_id', 'is', null)

    ;(soloNombre || []).forEach((r: { miembro_id: string | null }) => {
      if (r.miembro_id) ids.add(r.miembro_id)
    })
  }

  return ids
}

export async function miembroYaTieneRutina(
  miembroId: string,
  plantillaId: string,
  nombrePlantilla: string,
  gimnasioId: string
): Promise<boolean> {
  const asignados = await getMiembrosConRutinaAsignada(plantillaId, nombrePlantilla, gimnasioId)
  return asignados.has(miembroId)
}

/** Plantillas ya asignadas a un miembro (no lanza: fallo silencioso → Set vacío) */
export async function getPlantillasAsignadasAMiembro(
  miembroId: string,
  gimnasioId: string
): Promise<Set<string>> {
  const ids = new Set<string>()

  if (!miembroId) return ids

  const intentos: Array<() => ReturnType<typeof supabase.from>> = [
    () =>
      supabase
        .from('planes_entrenamiento')
        .select('plantilla_id, nombre')
        .eq('miembro_id', miembroId)
        .eq('es_plantilla', false)
        .eq('gimnasio_id', gimnasioId),
    () =>
      supabase
        .from('planes_entrenamiento')
        .select('nombre')
        .eq('miembro_id', miembroId)
        .eq('es_plantilla', false)
        .eq('gimnasio_id', gimnasioId),
    () =>
      supabase
        .from('planes_entrenamiento')
        .select('plantilla_id, nombre')
        .eq('miembro_id', miembroId)
        .eq('es_plantilla', false),
    () =>
      supabase
        .from('planes_entrenamiento')
        .select('nombre')
        .eq('miembro_id', miembroId)
        .eq('es_plantilla', false),
  ]

  for (const build of intentos) {
    const { data, error } = await build()
    if (!error && data) {
      ;(data as { plantilla_id?: string; nombre?: string }[]).forEach((row) => {
        if (row.plantilla_id) ids.add(row.plantilla_id)
        else if (row.nombre) ids.add(`nombre:${row.nombre}`)
      })
      return ids
    }
    if (error && !esColumnaInexistente(error)) {
      break
    }
  }

  return ids
}

export async function asignarRutinaAMiembro({
  plantilla,
  miembroId,
  gimnasioId,
  entrenadorPerfilId,
}: AsignarRutinaParams): Promise<{ id: string }> {
  const duplicada = await miembroYaTieneRutina(miembroId, plantilla.id, plantilla.nombre, gimnasioId)
  if (duplicada) {
    throw new Error('Este miembro ya tiene asignada esta rutina.')
  }

  const payload: Record<string, unknown> = {
    nombre: plantilla.nombre,
    objetivo: plantilla.objetivo || 'General',
    descripcion: plantilla.descripcion || `Objetivo: ${plantilla.objetivo || 'General'}`,
    nivel: plantilla.nivel || 'Intermedio',
    es_plantilla: false,
    miembro_id: miembroId,
    gimnasio_id: gimnasioId,
    plantilla_id: plantilla.id,
    estado: 'activo',
  }

  if (plantilla.duracion_estimada) {
    payload.duracion_estimada = plantilla.duracion_estimada
  }
  if (entrenadorPerfilId) {
    payload.entrenador_id = entrenadorPerfilId
  }

  let { data: nuevoPlan, error: errPlan } = await supabase
    .from('planes_entrenamiento')
    .insert([payload])
    .select('id')
    .single()

  if (errPlan && esColumnaInexistente(errPlan)) {
    const sinPlantillaId = { ...payload }
    delete (sinPlantillaId as { plantilla_id?: unknown }).plantilla_id
    const retry = await supabase
      .from('planes_entrenamiento')
      .insert([sinPlantillaId])
      .select('id')
      .single()
    nuevoPlan = retry.data
    errPlan = retry.error
  }

  if (errPlan) {
    if (errPlan.code === '23505') {
      throw new Error('Este miembro ya tiene asignada esta rutina.')
    }
    throw new Error(mensajeErrorSupabase(errPlan, 'Error al asignar la rutina'))
  }

  const { data: ejerciciosOrig, error: errEjFetch } = await supabase
    .from('rutina_ejercicios')
    .select('*')
    .eq('plan_id', plantilla.id)

  if (errEjFetch) {
    throw new Error(mensajeErrorSupabase(errEjFetch, 'Error al copiar ejercicios de la rutina'))
  }

  if (ejerciciosOrig && ejerciciosOrig.length > 0 && nuevoPlan?.id) {
    const nuevosEjercicios = ejerciciosOrig.map((ej: Record<string, unknown>) => ({
      plan_id: nuevoPlan.id,
      ejercicio_nombre: ej.ejercicio_nombre,
      series: ej.series,
      repeticiones: ej.repeticiones,
      peso: ej.peso,
      descanso: ej.descanso,
      orden: ej.orden,
    }))

    const { error: errEjInsert } = await supabase.from('rutina_ejercicios').insert(nuevosEjercicios)
    if (errEjInsert) {
      throw new Error(mensajeErrorSupabase(errEjInsert, 'Error al guardar ejercicios'))
    }
  }

  return { id: nuevoPlan!.id }
}

export async function desasignarRutinaDeMiembro(
  miembroId: string,
  plantillaId: string,
  nombrePlantilla: string
): Promise<void> {
  const { error: errPlantilla } = await supabase
    .from('planes_entrenamiento')
    .delete()
    .eq('es_plantilla', false)
    .eq('miembro_id', miembroId)
    .eq('plantilla_id', plantillaId)

  if (errPlantilla && !esColumnaInexistente(errPlantilla)) {
    throw new Error(mensajeErrorSupabase(errPlantilla, 'Error al desasignar'))
  }

  const { error: errNombre } = await supabase
    .from('planes_entrenamiento')
    .delete()
    .eq('es_plantilla', false)
    .eq('miembro_id', miembroId)
    .eq('nombre', nombrePlantilla)

  if (errNombre) {
    throw new Error(mensajeErrorSupabase(errNombre, 'Error al desasignar'))
  }
}
