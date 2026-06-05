import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { diasMoraDesde, etiquetaMora, membresiaEnMora } from '@/lib/mora';
import { sincronizarMoraGimnasio } from '@/modules/memberships/services/moraService';
import { financialService } from '@/modules/finance/services/financialService';
import { financeService } from '@/modules/finance/services/financeService';

const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const DIAS = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];

export type RangoReporte = '7d' | '30d' | '90d' | '6m';

export type MorosoRow = {
  id: string;
  miembro_id: string;
  nombre: string;
  codigo: string;
  deuda: number;
  dias: number;
  estado: string;
  pago_id?: string;
  membresia_id?: string;
};

function inicioRango(rango: RangoReporte): string {
  const d = new Date();
  if (rango === '7d') d.setDate(d.getDate() - 7);
  else if (rango === '30d') d.setDate(d.getDate() - 30);
  else if (rango === '90d') d.setDate(d.getDate() - 90);
  else d.setMonth(d.getMonth() - 6);
  return d.toISOString();
}

export const reportsService = {
  async getIngresosMensuales(gimnasio_id: string, meses = 6) {
    const supabase = crearClienteSupabase();
    const ahora = new Date();
    const resultados: { mes: string; monto: number; label: string }[] = [];

    for (let i = meses - 1; i >= 0; i--) {
      const inicio = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
      const fin = new Date(ahora.getFullYear(), ahora.getMonth() - i + 1, 0, 23, 59, 59);
      const isoInicio = inicio.toISOString();
      const isoFin = fin.toISOString();

      const [pagos, ventas] = await Promise.all([
        supabase
          .from('pagos')
          .select('monto')
          .eq('gimnasio_id', gimnasio_id)
          .eq('estado', 'completado')
          .is('deleted_at', null)
          .gte('creado_en', isoInicio)
          .lte('creado_en', isoFin),
        supabase
          .from('ventas')
          .select('total')
          .eq('gimnasio_id', gimnasio_id)
          .eq('estado', 'completada')
          .gte('creado_en', isoInicio)
          .lte('creado_en', isoFin),
      ]);

      const monto =
        (pagos.data ?? []).reduce((s: number, p: { monto: number | string | null }) => s + Number(p.monto), 0) +
        (ventas.data ?? []).reduce((s: number, v: { total: number | string | null }) => s + Number(v.total), 0);

      resultados.push({
        mes: MESES[inicio.getMonth()],
        label: `${MESES[inicio.getMonth()]} ${inicio.getFullYear()}`,
        monto,
      });
    }

    const primero = resultados[0]?.monto || 0;
    const ultimo = resultados[resultados.length - 1]?.monto || 0;
    const yoy = primero > 0 ? +(((ultimo - primero) / primero) * 100).toFixed(1) : ultimo > 0 ? 100 : 0;

    return { series: resultados, variacion: yoy };
  },

  async getMixMembresias(gimnasio_id: string) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('membresias')
      .select('id, planes(nombre, duracion_dias)')
      .eq('gimnasio_id', gimnasio_id)
      .eq('estado', 'activo');

    if (error) throw error;

    const conteo: Record<string, number> = {};
    for (const m of data ?? []) {
      const plan = m.planes as { nombre?: string; duracion_dias?: number } | null;
      let nombre = plan?.nombre?.toUpperCase() || 'OTRO';
      const dias = plan?.duracion_dias ?? 0;
      if (dias >= 300) nombre = 'ANUAL';
      else if (dias >= 80) nombre = 'TRIMESTRAL';
      else if (dias >= 25) nombre = 'MENSUAL';
      conteo[nombre] = (conteo[nombre] || 0) + 1;
    }

    const total = Object.values(conteo).reduce((s, n) => s + n, 0) || 1;
    return Object.entries(conteo)
      .map(([name, value]) => ({
        name,
        value,
        porcentaje: Math.round((value / total) * 100),
      }))
      .sort((a, b) => b.value - a.value);
  },

  async getDistribucionMetodos(gimnasio_id: string, rango: RangoReporte = '30d') {
    const supabase = crearClienteSupabase();
    const desde = inicioRango(rango);

    const [pagos, ventas] = await Promise.all([
      supabase
        .from('pagos')
        .select('monto, metodo')
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'completado')
        .is('deleted_at', null)
        .gte('creado_en', desde),
      supabase
        .from('ventas')
        .select('total, metodo_pago')
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'completada')
        .gte('creado_en', desde),
    ]);

    const map: Record<string, number> = {};
    const add = (metodo: string | null, monto: number) => {
      const key = (metodo || 'efectivo').toLowerCase();
      const label =
        key.includes('trans') ? 'Transferencia' : key.includes('tarj') ? 'Tarjeta' : key.includes('nequi') || key.includes('davi') ? 'Digital' : 'Efectivo';
      map[label] = (map[label] || 0) + monto;
    };

    (pagos.data ?? []).forEach((p: { metodo: string | null; monto: number | string | null }) =>
      add(p.metodo, Number(p.monto))
    );
    (ventas.data ?? []).forEach((v: { metodo_pago: string | null; total: number | string | null }) =>
      add(v.metodo_pago, Number(v.total))
    );

    const total = Object.values(map).reduce((s, n) => s + n, 0) || 1;
    return Object.entries(map).map(([name, monto]) => ({
      name,
      monto,
      value: Math.round((monto / total) * 100),
    }));
  },

  async getIngresosPorDiaSemana(gimnasio_id: string, rango: RangoReporte = '7d') {
    const supabase = crearClienteSupabase();
    const desde = inicioRango(rango);

    const [pagos, ventas] = await Promise.all([
      supabase
        .from('pagos')
        .select('monto, creado_en')
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'completado')
        .is('deleted_at', null)
        .gte('creado_en', desde),
      supabase
        .from('ventas')
        .select('total, creado_en')
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'completada')
        .gte('creado_en', desde),
    ]);

    const porDia = DIAS.map((name) => ({ name, ingresos: 0 }));

    const sumar = (fecha: string, monto: number) => {
      const d = new Date(fecha).getDay();
      porDia[d].ingresos += monto;
    };

    (pagos.data ?? []).forEach((p: { creado_en: string; monto: number | string | null }) =>
      sumar(p.creado_en, Number(p.monto))
    );
    (ventas.data ?? []).forEach((v: { creado_en: string; total: number | string | null }) =>
      sumar(v.creado_en, Number(v.total))
    );

    const ordenados = [...porDia.slice(1), porDia[0]];
    return ordenados;
  },

  async getAsistenciaPorDia(gimnasio_id: string, rango: RangoReporte = '30d') {
    const supabase = crearClienteSupabase();
    const desde = inicioRango(rango);

    const { data, error } = await supabase
      .from('asistencias')
      .select('entrada')
      .eq('gimnasio_id', gimnasio_id)
      .is('deleted_at', null)
      .gte('entrada', desde);

    if (error) throw error;

    const celdas = Array(35).fill(0);
    const horas: Record<number, number> = {};

    for (const a of data ?? []) {
      if (!a.entrada) continue;
      const d = new Date(a.entrada);
      const idx = Math.min(34, Math.floor((Date.now() - d.getTime()) / 86400000));
      celdas[34 - idx] = (celdas[34 - idx] || 0) + 1;
      const h = d.getHours();
      horas[h] = (horas[h] || 0) + 1;
    }

    const maxH = Object.entries(horas).sort((a, b) => b[1] - a[1])[0];
    const horaPico = maxH ? `${maxH[0]}:00 - ${Number(maxH[0]) + 2}:00` : '—';

    const max = Math.max(...celdas, 1);
    const heatmap = celdas.map((count) => ({
      count,
      intensity: count / max,
    }));

    return { heatmap, horaPico, total: data?.length ?? 0 };
  },

  async getRetencionCohorte(gimnasio_id: string) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('membresias')
      .select('fecha_inicio, estado, fecha_fin')
      .eq('gimnasio_id', gimnasio_id)
      .is('deleted_at', null)
      .order('fecha_inicio', { ascending: false })
      .limit(200);

    if (error) throw error;

    const semanas = 28;
    const ahora = Date.now();
    const celdas: { intensity: number; label: string }[] = [];

    for (let w = 0; w < semanas; w++) {
      const semanaFin = ahora - w * 7 * 86400000;
      const semanaInicio = semanaFin - 7 * 86400000;
      let activos = 0;
      let total = 0;

      for (const m of data ?? []) {
        if (!m.fecha_inicio) continue;
        const ini = new Date(m.fecha_inicio).getTime();
        if (ini <= semanaFin && ini >= semanaInicio - 90 * 86400000) {
          total++;
          const fin = m.fecha_fin ? new Date(m.fecha_fin).getTime() : ahora;
          const estado = (m.estado || '').toLowerCase();
          if (estado.includes('activ') && fin >= semanaInicio) activos++;
        }
      }

      const intensity = total > 0 ? activos / total : 0.15;
      celdas.push({
        intensity: Math.min(1, Math.max(0.05, intensity)),
        label: `${Math.round(intensity * 100)}%`,
      });
    }

    return celdas.reverse();
  },

  async getMorosos(gimnasio_id: string): Promise<MorosoRow[]> {
    const supabase = crearClienteSupabase();

    await sincronizarMoraGimnasio(gimnasio_id);

    const { data: pagosPend, error: e1 } = await supabase
      .from('pagos')
      .select(
        `
        id,
        monto,
        creado_en,
        estado,
        miembro_id,
        miembro:miembros(
          id,
          codigo_miembro,
          perfiles!miembros_perfil_id_fkey(nombre_completo)
        )
      `
      )
      .eq('gimnasio_id', gimnasio_id)
      .eq('estado', 'pendiente')
      .is('deleted_at', null)
      .order('creado_en', { ascending: true });

    if (e1) throw e1;

    const filas: MorosoRow[] = (pagosPend ?? []).map((p: Record<string, unknown>) => {
      const miembro = p.miembro as {
        id?: string;
        codigo_miembro?: string;
        perfiles?: { nombre_completo?: string } | { nombre_completo?: string }[];
      } | null;
      const perfil = Array.isArray(miembro?.perfiles) ? miembro.perfiles[0] : miembro?.perfiles;
      return {
        id: String(p.id),
        pago_id: String(p.id),
        miembro_id: String(p.miembro_id || miembro?.id),
        nombre: perfil?.nombre_completo || 'Miembro',
        codigo: miembro?.codigo_miembro || '—',
        deuda: Number(p.monto) || 0,
        dias: diasMoraDesde(p.creado_en as string),
        estado: 'PENDIENTE',
      };
    });

    const { data: membresias, error: e2 } = await supabase
      .from('membresias')
      .select(
        `
        id,
        miembro_id,
        estado,
        estado_pago,
        fecha_fin,
        precio_pagado,
        miembro:miembros(
          codigo_miembro,
          perfiles!miembros_perfil_id_fkey(nombre_completo)
        ),
        planes(precio, nombre)
      `
      )
      .eq('gimnasio_id', gimnasio_id)
      .is('deleted_at', null);

    if (e2) throw e2;

    for (const m of membresias ?? []) {
      if (!membresiaEnMora(m)) continue;

      const ya = filas.some((f) => f.miembro_id === m.miembro_id);
      if (ya) continue;

      const miembro = m.miembro as {
        codigo_miembro?: string;
        perfiles?: { nombre_completo?: string } | { nombre_completo?: string }[];
      } | null;
      const planRaw = m.planes as { precio?: number; nombre?: string } | { precio?: number; nombre?: string }[] | null;
      const plan = Array.isArray(planRaw) ? planRaw[0] : planRaw;
      const perfil = Array.isArray(miembro?.perfiles) ? miembro.perfiles[0] : miembro?.perfiles;
      const deuda = Number(m.precio_pagado) || Number(plan?.precio) || 0;

      filas.push({
        id: `memb-${m.id}`,
        membresia_id: m.id,
        miembro_id: m.miembro_id,
        nombre: perfil?.nombre_completo || 'Miembro',
        codigo: miembro?.codigo_miembro || '—',
        deuda,
        dias: diasMoraDesde(m.fecha_fin),
        estado: etiquetaMora(m),
      });
    }

    return filas.sort((a, b) => b.dias - a.dias);
  },

  async getKPIsOperativos(gimnasio_id: string) {
    const supabase = crearClienteSupabase();
    const [metricasPago, resumenFin, analytics, miembros, asistenciaMes] = await Promise.all([
      import('@/modules/payments/services/paymentService').then((m) =>
        m.paymentService.getMetricas(gimnasio_id)
      ),
      financeService.getResumenFinanciero(gimnasio_id),
      financialService.getFinanzasAnalytics(gimnasio_id),
      supabase
        .from('miembros')
        .select('id, estado, creado_en')
        .eq('gimnasio_id', gimnasio_id)
        .is('deleted_at', null),
      supabase
        .from('asistencias')
        .select('id', { count: 'exact', head: true })
        .eq('gimnasio_id', gimnasio_id)
        .is('deleted_at', null)
        .gte('entrada', inicioRango('30d')),
    ]);

    const lista = (miembros.data ?? []) as Array<{ estado?: string | null }>;
    const activos = lista.filter((m: { estado?: string | null }) => {
      const e = (m.estado || '').toLowerCase();
      return e.includes('activ');
    }).length;
    const totalMiembros = lista.length || 1;
    const churnRate = +(((totalMiembros - activos) / totalMiembros) * 100).toFixed(1);

    const ingresosMes = resumenFin.ingresosMes;
    const transacciones = resumenFin.transacciones || 1;
    const ticketPromedio = ingresosMes / transacciones;

    const pendientesMonto = (await this.getMorosos(gimnasio_id)).reduce((s, m) => s + m.deuda, 0);

    const { data: leads } = await supabase
      .from('leads')
      .select('id, estado')
      .eq('gimnasio_id', gimnasio_id)
      .is('deleted_at', null);

    const convertidos = (leads ?? []).filter((l: { estado?: string | null }) => l.estado === 'convertido').length;
    const totalLeads = leads?.length || 1;
    const conversion = Math.round((convertidos / totalLeads) * 100);

    const visitas = asistenciaMes.count ?? 0;
    const aforoPct = Math.min(100, Math.round((visitas / (totalMiembros * 12)) * 100)) || 0;

    return {
      tasaAbandono: `${churnRate}%`,
      tasaAbandonoNum: churnRate,
      cacPromedio: totalLeads > 0 ? Math.round(ingresosMes / Math.max(convertidos, 1)) : 0,
      ltvEstimado: Math.round(ticketPromedio * 12),
      aforoPromedio: `${aforoPct}%`,
      tendenciaIngresos: metricasPago.tendencia,
      pendientesCobro: pendientesMonto,
      ingresosMes,
      proyeccionCierre: Math.round(ingresosMes * 1.08),
      retencionClientes: `${Math.round((activos / totalMiembros) * 100)}%`,
      conversionLeads: conversion,
      insight: analytics.insight,
    };
  },

  async getMarketingResumen(gimnasio_id: string) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('leads')
      .select('estado, fuente')
      .eq('gimnasio_id', gimnasio_id)
      .is('deleted_at', null);

    if (error) throw error;

    const porEstado: Record<string, number> = {};
    const porFuente: Record<string, number> = {};
    for (const l of data ?? []) {
      const est = l.estado || 'nuevo';
      const fu = l.fuente || 'directo';
      porEstado[est] = (porEstado[est] || 0) + 1;
      porFuente[fu] = (porFuente[fu] || 0) + 1;
    }

    return {
      total: data?.length ?? 0,
      porEstado: Object.entries(porEstado).map(([name, value]) => ({ name, value })),
      porFuente: Object.entries(porFuente).map(([name, value]) => ({ name, value })),
    };
  },
};
