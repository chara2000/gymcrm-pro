import { generarPasswordTemporal } from '@/lib/auth/password'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { MiembroCompleto, FiltrosMiembros, EstadoMembresia, EstadoMiembro, NivelFisico, ObjetivoMiembro, MedidaCorporal, Asistencia, Pago, TierMiembro } from '@/lib/tipos'

export interface MiembroSupabase {
  id: string
  perfil_id: string
  gimnasio_id: string
  codigo_miembro?: string
  estado: EstadoMiembro
  fecha_ingreso: string
  fecha_nacimiento?: string
  genero?: 'M' | 'F' | 'otro'
  direccion?: string
  documento_identidad?: string
  eps?: string
  arl?: string
  tipo_sangre?: string
  contacto_emergencia?: string
  telefono_emergencia?: string
  notas_medicas?: string
  objetivos?: ObjetivoMiembro[]
  nivel_fisico: NivelFisico
  entrenador_asignado?: string
  referido_por?: string
  puntos: number
  tier: TierMiembro
  notas?: string
  etiquetas?: string[]
  codigo_qr?: string
  metadata?: Record<string, unknown>
  creado_en: string
  actualizado_en: string
  total_visitas?: number

  // Relations
  perfiles?: {
    nombre_completo: string
    email: string
    telefono?: string
    url_avatar?: string
    color_perfil?: string
  } | {
    nombre_completo: string
    email: string
    telefono?: string
    url_avatar?: string
    color_perfil?: string
  }[] | null

  entrenador?: {
    nombre_completo: string
  } | {
    nombre_completo: string
  }[] | null

  membresias?: {
    id: string
    estado: EstadoMembresia
    fecha_inicio: string
    fecha_fin: string
    plan_id: string
    planes?: {
      nombre: string
      precio: number | string
      duracion_dias: number
    } | {
      nombre: string
      precio: number | string
      duracion_dias: number
    }[] | null
  }[] | null

  asistencias?: Asistencia[] | null
  pagos?: Pago[] | null
  historial_medico?: {
    id: string
    miembro_id: string
    enfermedades?: string
    lesiones?: string
    medicamentos?: string
    restricciones?: string
  } | {
    id: string
    miembro_id: string
    enfermedades?: string
    lesiones?: string
    medicamentos?: string
    restricciones?: string
  }[] | null
  medidas_corporales?: MedidaCorporal[] | null
}

export interface CrearMiembroInput {
  nombres?: string
  apellidos?: string
  email?: string
  telefono?: string
  color_perfil?: string
  estado?: EstadoMiembro
  tipo_documento?: string
  numero_documento?: string
  fecha_nacimiento?: string | null
  genero?: 'M' | 'F' | 'otro'
  direccion?: string
  ciudad?: string
  eps?: string
  tipo_sangre?: string
  contacto_emergencia?: string
  telefono_emergencia?: string
  entrenador_asignado?: string | null
  objetivos?: ObjetivoMiembro[]
  nivel_fisico?: NivelFisico
  notas?: string
  enfermedades?: string
  lesiones?: string
  medicamentos?: string
  restricciones?: string
  peso?: number
  altura?: number
  password?: string // Contraseña personalizada; si no se provee se usa la genérica
}

export const memberService = {
  async getAll(gimnasio_id: string, filtros: FiltrosMiembros & { contar?: boolean } = {}) {
    const supabase = crearClienteSupabase()
    let query = supabase
      .from('miembros')
      .select(`
        *,
        perfiles!miembros_perfil_id_fkey (nombre_completo, email, telefono, url_avatar, color_perfil),
        entrenador:perfiles!miembros_entrenador_asignado_fkey(nombre_completo),
        membresias (estado, fecha_inicio, fecha_fin, planes (nombre, precio)),
        historial_medico (*),
        medidas_corporales (*)
      `, { count: filtros.contar ? 'exact' : undefined })
      .eq('gimnasio_id', gimnasio_id)
      .eq('perfiles.esta_activo', true) // Filtro crítico de Soft Delete

    if (filtros.busqueda) {
      query = query.or(`codigo_miembro.ilike.%${filtros.busqueda}%, perfiles.nombre_completo.ilike.%${filtros.busqueda}%`)
    }

    if (filtros.estado && (filtros.estado as string) !== 'todos') {
      query = query.eq('estado', filtros.estado)
    }

    // Paginación
    if (filtros.pagina && filtros.por_pagina) {
      const desde = (filtros.pagina - 1) * filtros.por_pagina
      const hasta = desde + filtros.por_pagina - 1
      query = query.range(desde, hasta)
    }

    query = query.order('creado_en', { ascending: false })

    const { data, error, count } = await query
    if (error) throw error

    const dataTyped = (data as unknown as MiembroSupabase[]) || []
    return {
      data: dataTyped.map((m) => this.mapToMiembroCompleto(m)),
      count
    }
  },

  async getById(id: string) {
    const supabase = crearClienteSupabase()
    const { data, error } = await supabase
      .from('miembros')
      .select(`
        *,
        perfiles!miembros_perfil_id_fkey (*),
        entrenador:perfiles!miembros_entrenador_asignado_fkey(nombre_completo),
        membresias (*, planes (*)),
        asistencias (*),
        pagos (*),
        historial_medico (*),
        medidas_corporales (*)
      `)
      .eq('id', id)
      .single()

    if (error) throw error
    return this.mapToMiembroCompleto(data as unknown as MiembroSupabase)
  },

  async create(miembroData: CrearMiembroInput, gimnasio_id: string) {
    const supabase = crearClienteSupabase()
    const nombreCompleto = `${miembroData.nombres || ''} ${miembroData.apellidos || ''}`.trim()
    const emailLimpio = (miembroData.email || '').trim()
    const email = emailLimpio || `miembro.${crypto.randomUUID()}@no-login.local`
    const passwordExplicita = (miembroData.password || '').trim()
    const passwordFinal = passwordExplicita || generarPasswordTemporal()

    // 1. Crear usuario auth + perfil a través de API server-side segura.
    const perfilResp = await fetch('/api/perfiles/crear', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre_completo: nombreCompleto,
        email,
        telefono: miembroData.telefono || null,
        rol: 'miembro',
        gimnasio_id,
        password: passwordFinal,
      }),
    })

    if (!perfilResp.ok) {
      const payload = await perfilResp.json().catch(() => ({}))
      throw new Error(payload?.error || 'No se pudo crear el perfil del miembro')
    }

    const perfilPayload = await perfilResp.json()
    const perfil = perfilPayload?.perfil as { id: string } | undefined
    if (!perfil?.id) {
      throw new Error('Perfil creado inválido')
    }

    // 1.1 Personalizar color de perfil en registro recién creado.
    await supabase
      .from('perfiles')
      .update({ color_perfil: miembroData.color_perfil || '#FFFFFF' })
      .eq('id', perfil.id)

    const { data: miembro, error: mError } = await supabase
      .from('miembros')
      .insert({
        perfil_id: perfil.id,
        gimnasio_id,
        estado: miembroData.estado || 'activo',
        fecha_ingreso: new Date().toISOString(),
        tipo_documento: miembroData.tipo_documento || null,
        documento_identidad: miembroData.numero_documento || null,
        numero_documento: miembroData.numero_documento || null,
        fecha_nacimiento: miembroData.fecha_nacimiento ? miembroData.fecha_nacimiento : null,
        genero: miembroData.genero || 'otro',
        direccion: miembroData.direccion || null,
        ciudad: miembroData.ciudad || null,
        eps: miembroData.eps || null,
        tipo_sangre: miembroData.tipo_sangre || null,
        contacto_emergencia: miembroData.contacto_emergencia || null,
        telefono_emergencia: miembroData.telefono_emergencia || null,
        entrenador_asignado: miembroData.entrenador_asignado || null,
        objetivos: miembroData.objetivos || [],
        nivel_fisico: miembroData.nivel_fisico || 'principiante',
        notas: miembroData.notas || null,
        tier: 'bronce',
        puntos: 0,
        codigo_qr: `GYM-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
      })
      .select()
      .single()

    if (mError) throw mError

    // 3. Crear Historial Médico
    await supabase.from('historial_medico').insert({
      miembro_id: miembro.id,
      enfermedades: miembroData.enfermedades || null,
      lesiones: miembroData.lesiones || null,
      medicamentos: miembroData.medicamentos || null,
      restricciones: miembroData.restricciones || null
    })

    // 4. Crear Medidas Corporales
    await supabase.from('medidas_corporales').insert({
      miembro_id: miembro.id,
      peso_kg: miembroData.peso || null,
      altura_cm: miembroData.altura || null,
      registrado_por: perfil.id // o quien lo cree
    })

    return miembro
  },

  async update(id: string, data: Partial<MiembroCompleto>) {
    const supabase = crearClienteSupabase()
    
    // Actualizar perfil
    if (data.nombre_completo || data.email || data.telefono) {
      const { data: m } = await supabase.from('miembros').select('perfil_id').eq('id', id).single()
      if (m?.perfil_id) {
        await supabase.from('perfiles').update({
          nombre_completo: data.nombre_completo,
          email: data.email,
          telefono: data.telefono
        }).eq('id', m.perfil_id)
      }
    }

    const { error } = await supabase
      .from('miembros')
      .update({
        estado: data.estado,
        documento_identidad: data.documento_identidad,
        fecha_nacimiento: data.fecha_nacimiento,
        genero: data.genero,
        direccion: data.direccion,
        eps: data.eps,
        tipo_sangre: data.tipo_sangre,
        contacto_emergencia: data.contacto_emergencia,
        telefono_emergencia: data.telefono_emergencia,
        notas: data.notas,
        objetivos: data.objetivos,
        nivel_fisico: data.nivel_fisico,
        entrenador_asignado: data.entrenador_asignado
      })
      .eq('id', id)

    if (error) throw error
  },

  async asignarEntrenador(miembro_id: string, entrenador_id: string | null) {
    const supabase = crearClienteSupabase()
    const { error } = await supabase
      .from('miembros')
      .update({ entrenador_asignado: entrenador_id })
      .eq('id', miembro_id)

    if (error) throw error
  },

  async renewMembership(miembro_id: string, plan_id: string, monto: number, metodo: string) {
    const supabase = crearClienteSupabase()
    
    // 1. Obtener datos del plan
    const { data: plan } = await supabase.from('planes').select('*').eq('id', plan_id).single()
    if (!plan) throw new Error('Plan no encontrado')

    const fechaInicio = new Date()
    const fechaFin = new Date()
    fechaFin.setDate(fechaFin.getDate() + plan.duracion_dias)

    // 2. Crear/Actualizar membresía
    const { data: m, error: mErr } = await supabase
      .from('membresias')
      .upsert({
        miembro_id,
        plan_id,
        gimnasio_id: plan.gimnasio_id,
        estado: 'activo',
        fecha_inicio: fechaInicio.toISOString(),
        fecha_fin: fechaFin.toISOString(),
        precio_pagado: monto
      })
      .select()
      .single()

    if (mErr) throw mErr

    // 3. Registrar Pago
    await supabase.from('pagos').insert({
      miembro_id,
      membresia_id: m.id,
      gimnasio_id: plan.gimnasio_id,
      monto,
      metodo,
      estado: 'completado',
      pagado_en: new Date().toISOString()
    })

    // 4. Activar Miembro
    await supabase.from('miembros').update({ estado: 'activo' }).eq('id', miembro_id)
  },

  async registrarAsistencia(miembro_id: string, gimnasio_id?: string) {
    const supabase = crearClienteSupabase()
    
    let gId = gimnasio_id
    if (!gId) {
      const { data: member } = await supabase.from('miembros').select('gimnasio_id').eq('id', miembro_id).single()
      gId = member?.gimnasio_id
    }

    // 1. Registrar en la tabla asistencias
    const { error: aErr } = await supabase.from('asistencias').insert({
      miembro_id,
      gimnasio_id: gId,
      entrada: new Date().toISOString(),
      metodo: 'manual'
    })
    if (aErr) throw aErr

    // 2. Incrementar contador en el miembro
    const { data: m } = await supabase.from('miembros').select('total_visitas').eq('id', miembro_id).single()
    const nuevasVisitas = (m?.total_visitas || 0) + 1
    
    const { error: mErr } = await supabase.from('miembros').update({ total_visitas: nuevasVisitas }).eq('id', miembro_id)
    if (mErr) throw mErr

    return nuevasVisitas
  },

  /** @deprecated Usar paymentService.renovarMembresia (cobro + factura antes de extender) */
  async renovarMembresia(miembro_id: string, dias: number = 30) {
    const supabase = crearClienteSupabase()
    
    // Obtener membresía activa
    const { data: msList, error: fetchError } = await supabase
      .from('membresias')
      .select('*')
      .eq('miembro_id', miembro_id)
      .eq('estado', 'activo')
      .order('fecha_fin', { ascending: false })
      .limit(1)

    if (fetchError) throw fetchError
    const ms = msList?.[0]

    if (!ms) throw new Error('No hay membresía activa para renovar')

    const nuevaFechaFin = new Date(ms.fecha_fin)
    nuevaFechaFin.setDate(nuevaFechaFin.getDate() + dias)

    const { error } = await supabase
      .from('membresias')
      .update({ fecha_fin: nuevaFechaFin.toISOString().split('T')[0] })
      .eq('id', ms.id)

    if (error) throw error

    // También activar al miembro si estaba vencido o inactivo
    await supabase.from('miembros').update({ estado: 'activo' }).eq('id', miembro_id)

    return nuevaFechaFin.toISOString().split('T')[0]
  },

  async registrarMedidas(miembro_id: string, medidas: Partial<Omit<MedidaCorporal, 'id' | 'miembro_id' | 'creado_en'>>) {
    const supabase = crearClienteSupabase()
    // imc es columna GENERATED ALWAYS AS en la BD — Postgres la calcula automáticamente.
    // NUNCA incluirla en el payload o lanzará 'cannot insert a non-default value into column "imc"'
    const { imc: _imc, ...medidasSinImc } = medidas as any

    const basePayload = {
      miembro_id,
      ...medidasSinImc,
      fecha: new Date().toISOString().split('T')[0]
    }

    const tryInsert = async (payload: any): Promise<any> => {
      const { data, error } = await supabase.from('medidas_corporales').insert(payload).select().single()
      if (!error) return data

      const errMsg = error.message || ''

      // Si no encuentra la columna origen
      if (errMsg.includes('origen')) {
        const { origen, ...rest } = payload
        return tryInsert(rest)
      }

      // Si no encuentra grasa_corporal_pct
      if (errMsg.includes('grasa_corporal_pct')) {
        const { grasa_corporal_pct, ...rest } = payload
        return tryInsert({
          ...rest,
          grasa_corporal: grasa_corporal_pct
        })
      }

      // Si no encuentra masa_muscular_kg
      if (errMsg.includes('masa_muscular_kg')) {
        const { masa_muscular_kg, ...rest } = payload
        return tryInsert({
          ...rest,
          masa_muscular: masa_muscular_kg
        })
      }

      // Fallback genérico para cualquier columna faltante (ej. agua_corporal_pct, etc.)
      const missingColMatch = errMsg.match(/Could not find the '([^']+)' column/)
      if (missingColMatch && missingColMatch[1]) {
        const colName = missingColMatch[1]
        const { [colName]: removed, ...rest } = payload
        return tryInsert(rest)
      }

      console.error('[registrarMedidas] Supabase error:', JSON.stringify(error))
      throw new Error(error.message || 'Error al guardar medidas')
    }

    return tryInsert(basePayload)
  },

  async deleteMedida(medidaId: string) {
    const supabase = crearClienteSupabase()
    const { error } = await supabase
      .from('medidas_corporales')
      .delete()
      .eq('id', medidaId)
    if (error) throw new Error(error.message || 'Error al eliminar medida')
  },

  async delete(id: string) {
    const supabase = crearClienteSupabase()
    
    // Primero obtenemos el perfil_id asociado al miembro
    const { data: miembro } = await supabase
      .from('miembros')
      .select('perfil_id')
      .eq('id', id)
      .single()

    // En lugar de borrar la base de datos (lo que rompe la integridad financiera), 
    // aplicamos un Soft Delete: desactivamos el perfil para que no aparezca en el CRM,
    // pero las asistencias, pagos y biometría se mantienen para analíticas.
    
    // 1. Limpiar auto-referencias de otros miembros (referido_por)
    await supabase
      .from('miembros')
      .update({ referido_por: null })
      .eq('referido_por', id);

    // 2. Marcamos el miembro como inactivo
    const { error: mError } = await supabase
      .from('miembros')
      .update({ estado: 'inactivo' })
      .eq('id', id)
      
    if (mError) throw mError

    // 3. Desactivamos el perfil base (Esto lo ocultará del getAll automáticamente)
    if (miembro?.perfil_id) {
      const { error: pError } = await supabase
        .from('perfiles')
        .update({ esta_activo: false })
        .eq('id', miembro.perfil_id)
        
      if (pError) throw pError
    }
  },

  mapToMiembroCompleto(m: MiembroSupabase): MiembroCompleto {
    const perfil = (Array.isArray(m.perfiles) ? m.perfiles[0] : m.perfiles) || {}
    const listaMembresias = Array.isArray(m.membresias)
      ? m.membresias
      : m.membresias
        ? [m.membresias]
        : []
    const membresia =
      listaMembresias.length > 0
        ? [...listaMembresias].sort(
            (a, b) => new Date(b.fecha_fin || 0).getTime() - new Date(a.fecha_fin || 0).getTime()
          )[0]
        : null
    const planRaw = membresia?.planes
    const plan = (Array.isArray(planRaw) ? planRaw[0] : planRaw) || {}
    
    const entrenadorObj = Array.isArray(m.entrenador) ? m.entrenador[0] : m.entrenador
    const entrenadorNombre = entrenadorObj?.nombre_completo

    const historialMedicoObj = Array.isArray(m.historial_medico) ? m.historial_medico[0] : m.historial_medico

    const sortedMedidas = Array.isArray(m.medidas_corporales)
      ? [...m.medidas_corporales].sort((a, b) => {
          const timeA = a.creado_en ? new Date(a.creado_en).getTime() : new Date(a.fecha).getTime()
          const timeB = b.creado_en ? new Date(b.creado_en).getTime() : new Date(b.fecha).getTime()
          return timeB - timeA
        })
      : []

    const medidasCorporales = sortedMedidas.length > 0 ? sortedMedidas[0] : null
    
    return {
      ...m,
      nombre_completo: (perfil as any).nombre_completo || '',
      email: (perfil as any).email || '',
      telefono: (perfil as any).telefono,
      url_avatar: (perfil as any).url_avatar,
      estado_membresia: membresia?.estado,
      inicio_membresia: membresia?.fecha_inicio,
      fin_membresia: membresia?.fecha_fin,
      nombre_plan: (plan as any).nombre,
      precio_plan: (plan as any).precio ? parseFloat(String((plan as any).precio)) : undefined,
      plan_id: membresia?.plan_id,
      membresia_id: membresia?.id,
      duracion_plan_dias: (plan as any)?.duracion_dias ? parseInt(String((plan as any).duracion_dias), 10) : undefined,
      asistencias: m.asistencias || [],
      pagos: m.pagos || [],
      color_perfil: (perfil as any).color_perfil,
      entrenador_nombre: entrenadorNombre,
      nombre_entrenador: entrenadorNombre,
      historial_medico: historialMedicoObj,
      medidas_historial: sortedMedidas,
      medidas_corporales: medidasCorporales
    } as unknown as MiembroCompleto
  }
}
