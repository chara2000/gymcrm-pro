import { crearClienteSupabase } from '@/lib/supabase/cliente';

export const financeService = {
  // --- GESTIÓN DE CAJA (SESIONES) ---
  async getCajaActiva(gimnasio_id: string) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('cajas')
      .select('*')
      .eq('gimnasio_id', gimnasio_id)
      .eq('estado', 'abierta')
      .maybeSingle();
    
    if (error) throw error;
    return data;
  },

  async abrirCaja(gimnasio_id: string, monto_apertura: number, usuario_id: string) {
    const existente = await this.getCajaActiva(gimnasio_id);
    if (existente) {
      throw new Error('Ya existe una caja abierta. Cierra el turno actual antes de abrir otro.');
    }

    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('cajas')
      .insert({
        gimnasio_id,
        abierta_por: usuario_id,
        monto_apertura,
        estado: 'abierta',
        fecha_apertura: new Date().toISOString()
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async cerrarCaja(caja_id: string, monto_cierre: number) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('cajas')
      .update({
        monto_cierre,
        estado: 'cerrada',
        fecha_cierre: new Date().toISOString()
      })
      .eq('id', caja_id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // --- MOVIMIENTOS ---
  async registrarMovimiento(payload: {
    caja_id: string;
    tipo: 'ingreso' | 'egreso';
    monto: number;
    concepto: string;
    metodo_pago: string;
    referencia_id?: string;
  }) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('movimientos_caja')
      .insert(payload)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async getMovimientosCaja(caja_id: string) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('movimientos_caja')
      .select('*')
      .eq('caja_id', caja_id)
      .order('creado_en', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  // --- EGRESOS (GASTOS) ---
  async registrarGasto(payload: {
    gimnasio_id: string;
    monto: number;
    categoria: string;
    descripcion: string;
    metodo_pago: string;
    caja_id: string;
    registrado_por?: string;
    created_by?: string;
  }) {
    if (!payload.caja_id) {
      throw new Error('Debes abrir la caja antes de registrar un egreso');
    }

    const supabase = crearClienteSupabase();
    const hoy = new Date().toISOString().slice(0, 10);

    const { data: gasto, error: gError } = await supabase
      .from('gastos')
      .insert({
        gimnasio_id: payload.gimnasio_id,
        monto: payload.monto,
        categoria: payload.categoria,
        descripcion: payload.descripcion,
        metodo_pago: payload.metodo_pago,
        fecha: hoy,
        registrado_por: payload.registrado_por ?? null,
        created_by: payload.created_by ?? null,
      })
      .select()
      .single();

    if (gError) throw gError;

    await this.registrarMovimiento({
      caja_id: payload.caja_id,
      tipo: 'egreso',
      monto: payload.monto,
      concepto: `GASTO: ${payload.categoria} - ${payload.descripcion}`,
      metodo_pago: payload.metodo_pago,
      referencia_id: gasto.id,
    });

    return gasto;
  },

  async getGastos(gimnasio_id: string) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('gastos')
      .select('*')
      .eq('gimnasio_id', gimnasio_id)
      .is('deleted_at', null)
      .order('fecha', { ascending: false });

    if (error) throw error;
    return data;
  },

  async getResumenFinanciero(gimnasio_id: string) {
    const supabase = crearClienteSupabase();
    const ahora = new Date();
    const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1).toISOString();
    const inicioMesAnterior = new Date(ahora.getFullYear(), ahora.getMonth() - 1, 1).toISOString();
    const finMesAnterior = new Date(ahora.getFullYear(), ahora.getMonth(), 0, 23, 59, 59).toISOString();

    const [pagosMes, pagosMesAnt, ventasMes, ventasMesAnt] = await Promise.all([
      supabase
        .from('pagos')
        .select('monto, metodo')
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'completado')
        .gte('creado_en', inicioMes),
      supabase
        .from('pagos')
        .select('monto')
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'completado')
        .gte('creado_en', inicioMesAnterior)
        .lte('creado_en', finMesAnterior),
      supabase
        .from('ventas')
        .select('total, metodo_pago')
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
    ]);

    if (pagosMes.error) throw pagosMes.error;
    if (ventasMes.error) throw ventasMes.error;

    type Linea = { monto: number; metodo: string };
    const lineasMes: Linea[] = [
      ...(pagosMes.data ?? []).map((p: { monto: number | string | null; metodo: string | null }) => ({
        monto: Number(p.monto),
        metodo: p.metodo || 'efectivo',
      })),
      ...(ventasMes.data ?? []).map((v: { total: number | string | null; metodo_pago: string | null }) => ({
        monto: Number(v.total),
        metodo: v.metodo_pago || 'efectivo',
      })),
    ];

    const ingresosMes = lineasMes.reduce((s, l) => s + l.monto, 0);
    const ingresosMesAnt =
      (pagosMesAnt.data ?? []).reduce((s: number, p: { monto: number | string | null }) => s + Number(p.monto), 0) +
      (ventasMesAnt.data ?? []).reduce((s: number, v: { total: number | string | null }) => s + Number(v.total), 0);

    const transacciones = lineasMes.length;
    const ticketPromedio = transacciones > 0 ? ingresosMes / transacciones : 0;

    const efectivo = lineasMes
      .filter((l) => l.metodo === 'efectivo')
      .reduce((s, l) => s + l.monto, 0);
    const pctEfectivo = ingresosMes > 0 ? Math.round((efectivo / ingresosMes) * 100) : 0;
    const tendencia =
      ingresosMesAnt > 0 ? +(((ingresosMes - ingresosMesAnt) / ingresosMesAnt) * 100).toFixed(1) : 0;

    const metaMes = ingresosMesAnt > 0 ? ingresosMesAnt * 1.1 : ingresosMes || 1;
    const progresoMeta = Math.min(100, Math.round((ingresosMes / metaMes) * 100));

    return {
      ingresosMes,
      ticketPromedio,
      pctEfectivo,
      pctDigital: 100 - pctEfectivo,
      tendencia,
      progresoMeta,
      transacciones,
    };
  },
};
