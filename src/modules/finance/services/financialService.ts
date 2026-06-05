import { crearClienteSupabase } from '@/lib/supabase/cliente';

export type MovimientoFinanciero = {
  id: string;
  tipo: 'ingreso' | 'egreso';
  origen: 'pago' | 'venta' | 'gasto';
  monto: number;
  metodo: string;
  creado_en: string;
  titulo: string;
  subtitulo?: string;
};

function ordenarPorFecha(a: MovimientoFinanciero, b: MovimientoFinanciero) {
  return new Date(b.creado_en).getTime() - new Date(a.creado_en).getTime();
}

export type RevenueBreakdownItem = {
  id: 'membresias' | 'productos' | 'cafeteria';
  label: string;
  shortLabel: string;
  monto: number;
  porcentaje: number;
  colorClass: string;
  chartColor: string;
};

export type SmartInsight = {
  tendencia: number;
  ingresosMes: number;
  ingresosMesAnterior: number;
  titulo: string;
  mensaje: string;
  recomendacion: string;
};

export type FinanzasAnalytics = {
  breakdown: RevenueBreakdownItem[];
  insight: SmartInsight;
};

const CAFE_CATEGORIAS = ['bebida', 'bebidas', 'cafeteria', 'café', 'cafe', 'bar', 'snack'];

function esCategoriaCafeteria(categoria: string | null | undefined): boolean {
  if (!categoria) return false;
  const n = categoria
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return CAFE_CATEGORIAS.some((k) => n.includes(k));
}

function subtotalLinea(d: { subtotal?: number; cantidad?: number; precio_unitario?: number }): number {
  if (d.subtotal != null) return Number(d.subtotal) || 0;
  return (Number(d.cantidad) || 0) * (Number(d.precio_unitario) || 0);
}

function construirBreakdown(
  membresias: number,
  productos: number,
  cafeteria: number
): RevenueBreakdownItem[] {
  const total = membresias + productos + cafeteria;
  const pct = (m: number) => (total > 0 ? Math.round((m / total) * 100) : 0);

  return [
    {
      id: 'membresias',
      label: 'Membresías',
      shortLabel: 'Memb',
      monto: membresias,
      porcentaje: pct(membresias),
      colorClass: 'bg-brand-primario',
      chartColor: 'var(--brand-primario)',
    },
    {
      id: 'productos',
      label: 'Venta productos',
      shortLabel: 'Prod',
      monto: productos,
      porcentaje: pct(productos),
      colorClass: 'bg-brand-terciario',
      chartColor: 'var(--brand-terciario)',
    },
    {
      id: 'cafeteria',
      label: 'Cafetería / bar',
      shortLabel: 'Cafe',
      monto: cafeteria,
      porcentaje: pct(cafeteria),
      colorClass: 'bg-brand-cuaternario',
      chartColor: 'var(--brand-cuaternario)',
    },
  ];
}

function construirInsight(
  ingresosMes: number,
  ingresosMesAnterior: number,
  tendencia: number,
  breakdown: RevenueBreakdownItem[]
): SmartInsight {
  const mayor = [...breakdown].sort((a, b) => b.monto - a.monto)[0];
  const productos = breakdown.find((b) => b.id === 'productos');
  const cafeteria = breakdown.find((b) => b.id === 'cafeteria');

  let titulo = 'Crecimiento este mes';
  let mensaje: string;
  let recomendacion: string;

  if (ingresosMes === 0) {
    return {
      tendencia,
      ingresosMes,
      ingresosMesAnterior,
      titulo: 'Sin ingresos registrados',
      mensaje: 'Aún no hay ingresos consolidados en el mes actual.',
      recomendacion: 'Registra pagos de membresía y ventas en el POS para activar los insights.',
    };
  }

  if (tendencia > 0) {
    titulo = 'Crecimiento este mes';
    mensaje = `Los ingresos han aumentado un ${tendencia}% respecto al mes anterior.`;
  } else if (tendencia < 0) {
    titulo = 'Atención: variación mensual';
    mensaje = `Los ingresos han disminuido un ${Math.abs(tendencia)}% respecto al mes anterior.`;
  } else if (ingresosMesAnterior === 0) {
    titulo = 'Primer mes con ingresos';
    mensaje = 'Este es el primer período con ingresos comparables en el sistema.';
  } else {
    titulo = 'Estabilidad mensual';
    mensaje = 'Los ingresos se mantienen al mismo nivel que el mes anterior.';
  }

  if ((productos?.porcentaje ?? 0) < 15 && tendencia >= 0) {
    recomendacion = 'Potencia la venta de suplementos y productos del inventario (POS).';
  } else if ((cafeteria?.porcentaje ?? 0) < 8 && (productos?.monto ?? 0) > 0) {
    recomendacion = 'Promociona bebidas y snacks en recepción para equilibrar el mix de ingresos.';
  } else if (mayor?.id === 'membresias') {
    recomendacion = 'Las membresías lideran el ingreso; refuerza renovaciones y planes premium.';
  } else if (mayor?.id === 'productos') {
    recomendacion = `Las ventas de producto (${mayor.porcentaje}% del ingreso) impulsan el mes; mantén stock de categorías top.`;
  } else {
    recomendacion = 'La barra/cafetería aporta buen margen; combina combos con membresías.';
  }

  return { tendencia, ingresosMes, ingresosMesAnterior, titulo, mensaje, recomendacion };
}

export const financialService = {
  async getDailyBalance(gimnasio_id: string) {
    const supabase = crearClienteSupabase();
    const hoy = new Date();
    const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0, 0).toISOString();
    const fin = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 23, 59, 59).toISOString();
    const fechaHoy = inicio.slice(0, 10);

    const [pagos, ventas, gastos] = await Promise.all([
      supabase
        .from('pagos')
        .select('monto')
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'completado')
        .is('deleted_at', null)
        .gte('creado_en', inicio)
        .lte('creado_en', fin),
      supabase
        .from('ventas')
        .select('total')
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'completada')
        .gte('creado_en', inicio)
        .lte('creado_en', fin),
      supabase
        .from('gastos')
        .select('monto')
        .eq('gimnasio_id', gimnasio_id)
        .is('deleted_at', null)
        .eq('fecha', fechaHoy),
    ]);

    if (pagos.error) throw pagos.error;
    if (ventas.error) throw ventas.error;
    if (gastos.error) throw gastos.error;

    const totalPagos = (pagos.data ?? []).reduce(
      (s: number, p: { monto: number }) => s + Number(p.monto),
      0
    );
    const totalVentas = (ventas.data ?? []).reduce(
      (s: number, v: { total: number }) => s + Number(v.total),
      0
    );
    const totalIngresos = totalPagos + totalVentas;
    const totalEgresos = (gastos.data ?? []).reduce(
      (s: number, g: { monto: number }) => s + Number(g.monto),
      0
    );

    return {
      ingresos: totalIngresos,
      egresos: totalEgresos,
      balance: totalIngresos - totalEgresos,
    };
  },

  async getRecentPayments(gimnasio_id: string): Promise<MovimientoFinanciero[]> {
    const supabase = crearClienteSupabase();

    const [pagosRes, ventasRes, gastosRes] = await Promise.all([
      supabase
        .from('pagos')
        .select(
          `
          id,
          monto,
          metodo,
          creado_en,
          numero_factura,
          miembro:miembros(
            codigo_miembro,
            perfiles!miembros_perfil_id_fkey(nombre_completo)
          )
        `
        )
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'completado')
        .is('deleted_at', null)
        .order('creado_en', { ascending: false })
        .limit(15),
      supabase
        .from('ventas')
        .select('id, total, metodo_pago, creado_en, estado')
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'completada')
        .order('creado_en', { ascending: false })
        .limit(15),
      supabase
        .from('gastos')
        .select('id, monto, metodo_pago, descripcion, categoria, fecha, creado_en')
        .eq('gimnasio_id', gimnasio_id)
        .is('deleted_at', null)
        .order('creado_en', { ascending: false })
        .limit(15),
    ]);

    if (pagosRes.error) {
      console.error('[finanzas] pagos:', pagosRes.error.message);
    }
    if (ventasRes.error) {
      console.error('[finanzas] ventas:', ventasRes.error.message);
    }
    if (gastosRes.error) {
      console.error('[finanzas] gastos:', gastosRes.error.message);
    }

    const ingresosPagos: MovimientoFinanciero[] = (pagosRes.data ?? []).map((p: Record<string, unknown>) => {
      const miembro = p.miembro as {
        codigo_miembro?: string;
        perfiles?: { nombre_completo?: string } | { nombre_completo?: string }[];
      } | null;
      const perfil = Array.isArray(miembro?.perfiles) ? miembro.perfiles[0] : miembro?.perfiles;
      const nombre = perfil?.nombre_completo || 'Miembro';
      return {
        id: String(p.id),
        tipo: 'ingreso',
        origen: 'pago',
        monto: Number(p.monto) || 0,
        metodo: String(p.metodo || 'efectivo'),
        creado_en: String(p.creado_en),
        titulo: nombre,
        subtitulo: (p.numero_factura as string) || miembro?.codigo_miembro || 'Pago membresía',
      };
    });

    const ingresosVentas: MovimientoFinanciero[] = (ventasRes.data ?? []).map((v: Record<string, unknown>) => ({
      id: String(v.id),
      tipo: 'ingreso',
      origen: 'venta',
      monto: Number(v.total) || 0,
      metodo: String(v.metodo_pago || 'efectivo'),
      creado_en: String(v.creado_en),
      titulo: 'Venta POS',
      subtitulo: 'Inventario / terminal',
    }));

    const egresos: MovimientoFinanciero[] = (gastosRes.data ?? []).map((g: Record<string, unknown>) => {
      const fecha = g.fecha ? String(g.fecha) : '';
      const creado = g.creado_en ? String(g.creado_en) : fecha ? `${fecha}T12:00:00` : new Date().toISOString();
      return {
        id: String(g.id),
        tipo: 'egreso',
        origen: 'gasto',
        monto: Number(g.monto) || 0,
        metodo: String(g.metodo_pago || 'efectivo'),
        creado_en: creado,
        titulo: String(g.descripcion || g.categoria || 'Egreso operativo'),
        subtitulo: String(g.categoria || 'Gasto'),
      };
    });

    return [...ingresosPagos, ...ingresosVentas, ...egresos].sort(ordenarPorFecha).slice(0, 50);
  },

  /** Desglose de ingresos del mes + insight dinámico (datos reales). */
  async getFinanzasAnalytics(gimnasio_id: string): Promise<FinanzasAnalytics> {
    const supabase = crearClienteSupabase();
    const ahora = new Date();
    const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1).toISOString();
    const inicioMesAnterior = new Date(ahora.getFullYear(), ahora.getMonth() - 1, 1).toISOString();
    const finMesAnterior = new Date(ahora.getFullYear(), ahora.getMonth(), 0, 23, 59, 59).toISOString();

    const [pagosMes, pagosMesAnt, ventasMes, ventasMesAnt, detallesMes] = await Promise.all([
      supabase
        .from('pagos')
        .select('monto')
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'completado')
        .is('deleted_at', null)
        .gte('creado_en', inicioMes),
      supabase
        .from('pagos')
        .select('monto')
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'completado')
        .is('deleted_at', null)
        .gte('creado_en', inicioMesAnterior)
        .lte('creado_en', finMesAnterior),
      supabase
        .from('ventas')
        .select('total')
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'completada')
        .gte('creado_en', inicioMes),
      supabase
        .from('ventas')
        .select('total')
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'completada')
        .gte('creado_en', inicioMesAnterior)
        .lte('creado_en', finMesAnterior),
      supabase
        .from('detalles_venta')
        .select(
          'cantidad, precio_unitario, subtotal, productos(categoria), ventas!inner(gimnasio_id, estado, creado_en)'
        )
        .eq('ventas.gimnasio_id', gimnasio_id)
        .eq('ventas.estado', 'completada')
        .gte('ventas.creado_en', inicioMes),
    ]);

    if (pagosMes.error) throw pagosMes.error;

    const membresias = (pagosMes.data ?? []).reduce(
      (s: number, p: { monto: number }) => s + Number(p.monto),
      0
    );

    let productos = 0;
    let cafeteria = 0;

    if (!detallesMes.error && (detallesMes.data?.length ?? 0) > 0) {
      for (const d of detallesMes.data ?? []) {
        const row = d as {
          productos?: { categoria?: string } | { categoria?: string }[] | null;
        };
        const prod = Array.isArray(row.productos) ? row.productos[0] : row.productos;
        const monto = subtotalLinea(d as { subtotal?: number; cantidad?: number; precio_unitario?: number });
        if (esCategoriaCafeteria(prod?.categoria)) {
          cafeteria += monto;
        } else {
          productos += monto;
        }
      }
    } else if (!ventasMes.error) {
      productos = (ventasMes.data ?? []).reduce(
        (s: number, v: { total: number }) => s + Number(v.total),
        0
      );
    }

    const ingresosMes = membresias + productos + cafeteria;
    const ingresosMesAnterior =
      (pagosMesAnt.data ?? []).reduce((s: number, p: { monto: number }) => s + Number(p.monto), 0) +
      (ventasMesAnt.data ?? []).reduce((s: number, v: { total: number }) => s + Number(v.total), 0);

    const tendencia =
      ingresosMesAnterior > 0
        ? +(((ingresosMes - ingresosMesAnterior) / ingresosMesAnterior) * 100).toFixed(1)
        : ingresosMes > 0
          ? 100
          : 0;

    const breakdown = construirBreakdown(membresias, productos, cafeteria);
    const insight = construirInsight(ingresosMes, ingresosMesAnterior, tendencia, breakdown);

    return { breakdown, insight };
  },
};
