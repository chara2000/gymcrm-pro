import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { activarMiembroTrasCobro } from '@/modules/memberships/services/moraService'
import { invoiceService } from '@/modules/invoices/services/invoiceService'

export type FiltrosPagos = {
  busqueda?: string
  estado?: string
  metodo?: string
  fechaDesde?: string
  fechaHasta?: string
  pagina?: number
  por_pagina?: number
  gimnasio_id?: string
}

export const paymentService = {
  async getAll(filters: FiltrosPagos = {}) {
    const supabase = crearClienteSupabase()
    const { pagina = 1, por_pagina = 20, gimnasio_id } = filters
    const q = (filters.busqueda || '').trim().toLowerCase()

interface BusquedaMiembroPago {
  id: string
  codigo_miembro: string | null
  perfiles: {
    nombre_completo: string
  } | {
    nombre_completo: string
  }[] | null
}

    let miembroIds: string[] | null = null
    if (q && gimnasio_id) {
      const { data: miembros } = await supabase
        .from('miembros')
        .select('id, codigo_miembro, perfiles!miembros_perfil_id_fkey(nombre_completo)')
        .eq('gimnasio_id', gimnasio_id)
        .is('deleted_at', null)
        .limit(200)

      const miembrosList = (miembros as unknown as BusquedaMiembroPago[]) || []
      miembroIds = miembrosList
        .filter((m) => {
          const perfilObj = Array.isArray(m.perfiles) ? m.perfiles[0] : m.perfiles
          const nombre = perfilObj?.nombre_completo?.toLowerCase() || ''
          const codigo = m.codigo_miembro?.toLowerCase() || ''
          return nombre.includes(q) || codigo.includes(q)
        })
        .map((m) => m.id)
    }

    let query = supabase
      .from('pagos')
      .select(
        `
        *,
        miembro:miembros(
          id, codigo_miembro,
          perfiles!miembros_perfil_id_fkey(nombre_completo, url_avatar, email)
        ),
        membresia:membresias(
          id,
          planes(nombre, duracion_dias)
        )
      `,
        { count: 'exact' }
      )
      .is('deleted_at', null)
      .order('creado_en', { ascending: false })

    if (gimnasio_id) query = query.eq('gimnasio_id', gimnasio_id)
    if (filters.estado && filters.estado !== 'todos') query = query.eq('estado', filters.estado)
    if (filters.metodo && filters.metodo !== 'todos') query = query.eq('metodo', filters.metodo)
    if (filters.fechaDesde) query = query.gte('creado_en', filters.fechaDesde)
    if (filters.fechaHasta) query = query.lte('creado_en', `${filters.fechaHasta}T23:59:59`)

    if (q) {
      const partes = [`numero_factura.ilike.%${q}%`, `referencia.ilike.%${q}%`]
      if (miembroIds && miembroIds.length > 0) {
        partes.push(`miembro_id.in.(${miembroIds.join(',')})`)
      }
      query = query.or(partes.join(','))
    }

    const desde = (pagina - 1) * por_pagina
    const hasta = desde + por_pagina - 1
    query = query.range(desde, hasta)

    const { data, error, count } = await query
    if (error) throw error

    return { data: data || [], count: count ?? 0 }
  },

  async getById(id: string) {
    const supabase = crearClienteSupabase()
    const { data, error } = await supabase
      .from('pagos')
      .select(
        `
        *,
        miembro:miembros(
          id, codigo_miembro,
          perfiles!miembros_perfil_id_fkey(nombre_completo, url_avatar, email, telefono)
        ),
        membresia:membresias(
          id, fecha_inicio, fecha_fin,
          planes(nombre, duracion_dias, descripcion)
        )
      `
      )
      .eq('id', id)
      .is('deleted_at', null)
      .single()

    if (error) throw error
    return data
  },

  async create(payload: {
    miembro_id: string
    gimnasio_id: string
    plan_id: string
    monto: number
    metodo: string
    descuento_pct?: number
    notas?: string
    caja_id?: string
  }) {
    const supabase = crearClienteSupabase()

    const { data: plan, error: pErr } = await supabase
      .from('planes')
      .select('*')
      .eq('id', payload.plan_id)
      .single()
    if (pErr || !plan) throw new Error('Plan no encontrado')

    const descuento = payload.descuento_pct ?? 0
    const montoFinal = Number(payload.monto) * (1 - descuento / 100)
    const ahora = new Date()
    const fechaInicio = ahora.toISOString().split('T')[0]
    const fechaFin = new Date(ahora.getTime() + plan.duracion_dias * 86_400_000)
      .toISOString()
      .split('T')[0]

    const membresiaPayload = {
      miembro_id: payload.miembro_id,
      plan_id: payload.plan_id,
      gimnasio_id: payload.gimnasio_id,
      estado: 'activo',
      fecha_inicio: fechaInicio,
      fecha_fin: fechaFin,
      precio_pagado: montoFinal,
      descuento_pct: descuento,
      estado_pago: 'pagado',
    }

    const { data: membExistente } = await supabase
      .from('membresias')
      .select('id')
      .eq('miembro_id', payload.miembro_id)
      .eq('gimnasio_id', payload.gimnasio_id)
      .is('deleted_at', null)
      .order('creado_en', { ascending: false })
      .limit(1)
      .maybeSingle()

    let memb: { id: string }
    if (membExistente?.id) {
      const { data, error: mErr } = await supabase
        .from('membresias')
        .update(membresiaPayload)
        .eq('id', membExistente.id)
        .select('id')
        .single()
      if (mErr) throw mErr
      memb = data
    } else {
      const { data, error: mErr } = await supabase
        .from('membresias')
        .insert(membresiaPayload)
        .select('id')
        .single()
      if (mErr) throw mErr
      memb = data
    }

    const numeroFactura = `FAC-${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${Math.random().toString(36).toUpperCase().slice(2, 6)}`
    const { data: pago, error: pgErr } = await supabase
      .from('pagos')
      .insert({
        miembro_id: payload.miembro_id,
        membresia_id: memb.id,
        gimnasio_id: payload.gimnasio_id,
        monto: montoFinal,
        metodo: payload.metodo,
        estado: 'completado',
        pagado_en: ahora.toISOString(),
        numero_factura: numeroFactura,
        referencia: `REF-${Math.random().toString(36).toUpperCase().slice(2, 10)}`,
        notas: payload.notas ?? null,
      })
      .select()
      .single()
    if (pgErr) throw pgErr

    if (payload.caja_id) {
      await supabase.from('movimientos_caja').insert({
        caja_id: payload.caja_id,
        tipo: 'ingreso',
        monto: montoFinal,
        concepto: `PAGO MEMBRESÍA: ${plan.nombre} - ${numeroFactura}`,
        metodo_pago: payload.metodo,
        referencia_id: pago.id,
      })
    }

    if (memb.id) {
      await supabase
        .from('membresias')
        .update({ estado_pago: 'pagado', estado: 'activo' })
        .eq('id', memb.id)
        .eq('miembro_id', payload.miembro_id)
        .eq('gimnasio_id', payload.gimnasio_id)
        .is('deleted_at', null)
    }

    await activarMiembroTrasCobro(payload.miembro_id)

    await invoiceService.ensureFromPago(pago.id).catch(() => null)

    return pago
  },

  /** Marca un pago pendiente como completado y limpia mora del miembro en BD. */
  async completarPendiente(pago_id: string, metodo: string, caja_id?: string) {
    const supabase = crearClienteSupabase()

    const { data: pago, error } = await supabase
      .from('pagos')
      .select('id, miembro_id, gimnasio_id, membresia_id, monto, estado, numero_factura')
      .eq('id', pago_id)
      .is('deleted_at', null)
      .single()

    if (error || !pago) throw new Error('Pago pendiente no encontrado')
    if (pago.estado === 'completado') return pago

    const ahora = new Date().toISOString()
    const { data: actualizado, error: uErr } = await supabase
      .from('pagos')
      .update({
        estado: 'completado',
        pagado_en: ahora,
        metodo,
      })
      .eq('id', pago_id)
      .select()
      .single()

    if (uErr) throw uErr

    if (pago.membresia_id) {
      await supabase
        .from('membresias')
        .update({ estado_pago: 'pagado', estado: 'activo' })
        .eq('id', pago.membresia_id)
        .eq('miembro_id', pago.miembro_id)
        .eq('gimnasio_id', pago.gimnasio_id)
        .is('deleted_at', null)
    }

    if (caja_id) {
      await supabase.from('movimientos_caja').insert({
        caja_id,
        tipo: 'ingreso',
        monto: Number(pago.monto),
        concepto: `COBRO MORA: ${pago.numero_factura || pago_id}`,
        metodo_pago: metodo,
        referencia_id: pago_id,
      })
    }

    await activarMiembroTrasCobro(pago.miembro_id)

    await invoiceService.ensureFromPago(pago_id).catch(() => null)

    return actualizado
  },

  /** Cobro desde reportes cuando la mora es por membresía vencida (sin pago pendiente). */
  async cobrarMoraMembresia(membresia_id: string, metodo: string) {
    const supabase = crearClienteSupabase()

    const { data: ms, error } = await supabase
      .from('membresias')
      .select('id, miembro_id, gimnasio_id, plan_id')
      .eq('id', membresia_id)
      .is('deleted_at', null)
      .single()

    if (error || !ms) throw new Error('Membresía no encontrada')

    const { data: pagoPend } = await supabase
      .from('pagos')
      .select('id')
      .eq('membresia_id', ms.id)
      .eq('miembro_id', ms.miembro_id)
      .eq('gimnasio_id', ms.gimnasio_id)
      .eq('estado', 'pendiente')
      .is('deleted_at', null)
      .order('creado_en', { ascending: true })
      .limit(1)
      .maybeSingle()

    if (pagoPend?.id) {
      return this.completarPendiente(pagoPend.id, metodo)
    }

    return this.renovarMembresia({
      miembro_id: ms.miembro_id,
      gimnasio_id: ms.gimnasio_id,
      metodo,
      notas: 'Cobro de mora — analítica financiera',
    })
  },

  /** Renueva membresía: cobro + factura nueva, luego extiende vigencia */
  async renovarMembresia(payload: {
    miembro_id: string
    gimnasio_id: string
    metodo: string
    descuento_pct?: number
    notas?: string
  }) {
    const supabase = crearClienteSupabase()

    const { data: msList, error: msErr } = await supabase
      .from('membresias')
      .select('*, planes(*)')
      .eq('miembro_id', payload.miembro_id)
      .eq('gimnasio_id', payload.gimnasio_id)
      .is('deleted_at', null)
      .order('fecha_fin', { ascending: false })
      .limit(1)

    if (msErr) throw msErr
    const ms = msList?.[0]
    if (!ms?.plan_id) {
      throw new Error('Este miembro no tiene un plan asociado. Registra un pago con plan primero.')
    }

    const planRaw = ms.planes as { nombre?: string; precio?: number; duracion_dias?: number } | { nombre?: string; precio?: number; duracion_dias?: number }[] | null
    const plan = Array.isArray(planRaw) ? planRaw[0] : planRaw
    if (!plan) throw new Error('Plan de membresía no encontrado')

    const duracionDias = parseInt(String(plan.duracion_dias), 10) || 30
    const precioBase = parseFloat(String(plan.precio)) || 0
    const descuento = payload.descuento_pct ?? 0
    const montoFinal = precioBase * (1 - descuento / 100)

    const hoy = new Date()
    hoy.setHours(12, 0, 0, 0)
    let base = new Date(hoy)
    if (ms.fecha_fin) {
      const finActual = new Date(`${ms.fecha_fin}T12:00:00`)
      if (finActual > base) base = finActual
    }
    const nuevaFin = new Date(base.getTime() + duracionDias * 86_400_000)
    const nuevaFechaFin = nuevaFin.toISOString().split('T')[0]

    const ahora = new Date()
    const numeroFactura = `FAC-${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${Math.random().toString(36).toUpperCase().slice(2, 6)}`

    const { data: pago, error: pgErr } = await supabase
      .from('pagos')
      .insert({
        miembro_id: payload.miembro_id,
        membresia_id: ms.id,
        gimnasio_id: payload.gimnasio_id,
        monto: montoFinal,
        metodo: payload.metodo,
        estado: 'completado',
        pagado_en: ahora.toISOString(),
        numero_factura: numeroFactura,
        referencia: `REN-${Math.random().toString(36).toUpperCase().slice(2, 8)}`,
        notas: payload.notas ?? `Renovación: ${plan.nombre}`,
      })
      .select()
      .single()

    if (pgErr) throw pgErr

    const { error: updErr } = await supabase
      .from('membresias')
      .update({
        estado: 'activo',
        estado_pago: 'pagado',
        precio_pagado: montoFinal,
        fecha_fin: nuevaFechaFin,
        plan_id: ms.plan_id,
      })
      .eq('id', ms.id)

    if (updErr) throw updErr

    await activarMiembroTrasCobro(payload.miembro_id)

    await invoiceService.ensureFromPago(pago.id).catch(() => null)

    return {
      pago,
      nuevaFechaFin,
      numeroFactura,
      monto: montoFinal,
      planNombre: plan.nombre,
      diasAgregados: duracionDias,
    }
  },

  async refund(id: string) {
    const supabase = crearClienteSupabase()
    const { error } = await supabase.from('pagos').update({ estado: 'reembolsado' }).eq('id', id)
    if (error) throw error
  },

  async getMetricas(gimnasio_id?: string) {
    const supabase = crearClienteSupabase()
    const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()
    const inicioMesAnterior = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toISOString()
    const finMesAnterior = new Date(new Date().getFullYear(), new Date().getMonth(), 0, 23, 59, 59).toISOString()

    const filtroGym = (q: ReturnType<typeof supabase.from>) =>
      gimnasio_id ? q.eq('gimnasio_id', gimnasio_id).is('deleted_at', null) : q.is('deleted_at', null)

    const [mesActual, mesAnterior, pendientes, totalHistorico] = await Promise.all([
      filtroGym(supabase.from('pagos').select('monto')).eq('estado', 'completado').gte('creado_en', inicioMes),
      filtroGym(supabase.from('pagos').select('monto'))
        .eq('estado', 'completado')
        .gte('creado_en', inicioMesAnterior)
        .lte('creado_en', finMesAnterior),
      filtroGym(supabase.from('pagos').select('id', { count: 'exact', head: true })).eq('estado', 'pendiente'),
      filtroGym(supabase.from('pagos').select('monto')).eq('estado', 'completado'),
    ])

    const ingresosMes = (mesActual.data as { monto: unknown }[] ?? []).reduce((s: number, p) => s + Number(p.monto), 0)
    const ingresosMesAnt = (mesAnterior.data as { monto: unknown }[] ?? []).reduce((s: number, p) => s + Number(p.monto), 0)
    const tendencia = ingresosMesAnt > 0 ? ((ingresosMes - ingresosMesAnt) / ingresosMesAnt) * 100 : 0
    const historico = (totalHistorico.data as { monto: unknown }[] ?? []).reduce((s: number, p) => s + Number(p.monto), 0)

    return {
      ingresosMes,
      tendencia: +tendencia.toFixed(1),
      pendientesCount: pendientes.count ?? 0,
      totalHistorico: historico,
    }
  },
}
