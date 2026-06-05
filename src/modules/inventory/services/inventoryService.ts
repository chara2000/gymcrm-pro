import { crearClienteSupabase } from '@/lib/supabase/cliente';
import type { FiltrosInventario } from '../constants';

export interface Producto {
  id: string;
  gimnasio_id: string;
  nombre: string;
  descripcion?: string | null;
  precio_venta: number;
  precio_costo: number;
  stock_actual: number;
  stock_minimo: number;
  categoria: string | null;
  sku?: string | null;
  url_imagen?: string | null;
  esta_activo?: boolean;
}

export type ProductoInput = {
  gimnasio_id: string;
  nombre: string;
  categoria: string;
  precio_venta: number;
  precio_costo?: number;
  stock_actual: number;
  stock_minimo: number;
  sku?: string;
  url_imagen?: string;
  descripcion?: string;
};

type VentaPayload = {
  gimnasio_id: string;
  items: { producto_id: string; cantidad: number; precio_unitario: number }[];
  metodo_pago: string;
  total: number;
  miembro_id?: string;
  caja_id?: string;
};

function mapProducto(p: Record<string, unknown>): Producto {
  const precio_venta = parseFloat(String(p.precio_venta)) || 0;
  const precio_costo = parseFloat(String(p.precio_costo)) || 0;
  const stock_actual = parseInt(String(p.stock_actual), 10) || 0;
  const stock_minimo = parseInt(String(p.stock_minimo), 10) || 0;
  return {
    ...(p as unknown as Producto),
    precio_venta,
    precio_costo,
    stock_actual,
    stock_minimo,
  };
}

function esRpcInexistente(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  return (
    error.code === 'PGRST202' ||
    error.code === '42883' ||
    error.message?.includes('Could not find the function') ||
    error.message?.includes('registrar_venta_inventario')
  );
}

async function registrarMovimientoCaja(
  caja_id: string,
  total: number,
  metodo_pago: string,
  itemsCount: number,
  venta_id: string
) {
  const supabase = crearClienteSupabase();
  const { error } = await supabase.from('movimientos_caja').insert({
    caja_id,
    tipo: 'ingreso',
    monto: total,
    concepto: `Venta inventario (${itemsCount} ítems)`,
    metodo_pago,
    referencia_id: venta_id,
  });
  if (error) throw error;
}

function filtrarProductos(productos: Producto[], filtros?: FiltrosInventario) {
  if (!filtros) return productos;
  return productos.filter((p) => {
    if (filtros.busqueda) {
      const q = filtros.busqueda.toLowerCase();
      const match =
        p.nombre.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.categoria || '').toLowerCase().includes(q);
      if (!match) return false;
    }
    if (filtros.categoria && filtros.categoria !== 'todas' && p.categoria !== filtros.categoria) {
      return false;
    }
    if (filtros.stock === 'en_stock' && p.stock_actual <= p.stock_minimo) return false;
    if (filtros.stock === 'bajo_stock' && (p.stock_actual <= 0 || p.stock_actual > p.stock_minimo)) {
      return false;
    }
    if (filtros.stock === 'agotado' && p.stock_actual > 0) return false;
    return true;
  });
}

export const inventoryService = {
  async getProductos(gimnasio_id: string, incluirInactivos = false, filtros?: FiltrosInventario) {
    const supabase = crearClienteSupabase();
    let query = supabase
      .from('productos')
      .select('*')
      .eq('gimnasio_id', gimnasio_id)
      .is('deleted_at', null)
      .order('nombre', { ascending: true });

    if (!incluirInactivos) {
      query = query.eq('esta_activo', true);
    }

    const { data, error } = await query;
    if (error) throw error;
    const mapped = (data || []).map(mapProducto);
    return filtrarProductos(mapped, filtros);
  },

  async getMetricas(gimnasio_id: string) {
    const productos = await this.getProductos(gimnasio_id, true);
    const activos = productos.filter((p) => p.esta_activo !== false);
    const bajoStock = activos.filter((p) => p.stock_actual > 0 && p.stock_actual <= p.stock_minimo);
    const agotados = activos.filter((p) => p.stock_actual <= 0);
    const valorInventario = activos.reduce(
      (s, p) => s + p.stock_actual * p.precio_venta,
      0
    );
    const valorCosto = activos.reduce((s, p) => s + p.stock_actual * p.precio_costo, 0);

    return {
      totalProductos: activos.length,
      bajoStock: bajoStock.length,
      agotados: agotados.length,
      valorInventario,
      valorCosto,
      unidadesTotales: activos.reduce((s, p) => s + p.stock_actual, 0),
    };
  },

  async getResumenCategorias(gimnasio_id: string) {
    const productos = await this.getProductos(gimnasio_id, true);
    const map = new Map<string, { count: number; stock: number; valor: number }>();

    for (const p of productos) {
      const cat = p.categoria || 'Sin categoría';
      const prev = map.get(cat) || { count: 0, stock: 0, valor: 0 };
      map.set(cat, {
        count: prev.count + 1,
        stock: prev.stock + p.stock_actual,
        valor: prev.valor + p.stock_actual * p.precio_venta,
      });
    }

    return Array.from(map.entries())
      .map(([nombre, datos]) => ({ nombre, ...datos }))
      .sort((a, b) => b.valor - a.valor);
  },

  async crearProducto(input: ProductoInput) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('productos')
      .insert({
        gimnasio_id: input.gimnasio_id,
        nombre: input.nombre,
        categoria: input.categoria,
        precio_venta: input.precio_venta,
        precio_costo: input.precio_costo ?? 0,
        stock_actual: input.stock_actual,
        stock_minimo: input.stock_minimo,
        sku: input.sku || null,
        url_imagen: input.url_imagen || null,
        descripcion: input.descripcion || null,
        esta_activo: true,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Ya existe un producto con ese SKU');
      }
      throw new Error(error.message || 'No se pudo crear el producto');
    }

    if (input.stock_actual > 0) {
      const { error: movErr } = await supabase.from('movimientos_inventario').insert({
        gimnasio_id: input.gimnasio_id,
        producto_id: data.id,
        tipo: 'entrada',
        cantidad: input.stock_actual,
        stock_anterior: 0,
        stock_nuevo: input.stock_actual,
        motivo: 'Stock inicial al crear producto',
      });
      if (movErr) {
        console.warn('[inventario] Producto creado sin movimiento inicial:', movErr.message);
      }
    }

    return mapProducto(data);
  },

  async actualizarProducto(id: string, gimnasio_id: string, input: Partial<ProductoInput>) {
    const supabase = crearClienteSupabase();
    const payload: Record<string, unknown> = {
      actualizado_en: new Date().toISOString(),
    };
    if (input.nombre !== undefined) payload.nombre = input.nombre;
    if (input.categoria !== undefined) payload.categoria = input.categoria;
    if (input.precio_venta !== undefined) payload.precio_venta = input.precio_venta;
    if (input.precio_costo !== undefined) payload.precio_costo = input.precio_costo;
    if (input.stock_minimo !== undefined) payload.stock_minimo = input.stock_minimo;
    if (input.sku !== undefined) payload.sku = input.sku;
    if (input.url_imagen !== undefined) payload.url_imagen = input.url_imagen;
    if (input.descripcion !== undefined) payload.descripcion = input.descripcion;

    const { data, error } = await supabase
      .from('productos')
      .update(payload)
      .eq('id', id)
      .eq('gimnasio_id', gimnasio_id)
      .select()
      .single();

    if (error) throw error;
    return mapProducto(data);
  },

  async desactivarProducto(id: string, gimnasio_id: string) {
    const supabase = crearClienteSupabase();
    const { error } = await supabase
      .from('productos')
      .update({
        esta_activo: false,
        deleted_at: new Date().toISOString(),
        actualizado_en: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('gimnasio_id', gimnasio_id);

    if (error) throw error;
  },

  async ajustarStock(payload: {
    gimnasio_id: string;
    producto_id: string;
    tipo: 'entrada' | 'salida';
    cantidad: number;
    motivo: string;
    usuario_id?: string;
  }) {
    if (payload.cantidad <= 0) throw new Error('La cantidad debe ser mayor a cero');

    const supabase = crearClienteSupabase();
    const { data: prod, error: pErr } = await supabase
      .from('productos')
      .select('stock_actual, nombre')
      .eq('id', payload.producto_id)
      .eq('gimnasio_id', payload.gimnasio_id)
      .single();

    if (pErr || !prod) throw new Error('Producto no encontrado');

    const anterior = prod.stock_actual ?? 0;
    const delta = payload.tipo === 'entrada' ? payload.cantidad : -payload.cantidad;
    const nuevo = anterior + delta;

    if (nuevo < 0) {
      throw new Error(`Stock insuficiente para ${prod.nombre}`);
    }

    const { error: uErr } = await supabase
      .from('productos')
      .update({ stock_actual: nuevo, actualizado_en: new Date().toISOString() })
      .eq('id', payload.producto_id);

    if (uErr) throw uErr;

    const { error: mErr } = await supabase.from('movimientos_inventario').insert({
      gimnasio_id: payload.gimnasio_id,
      producto_id: payload.producto_id,
      tipo: payload.tipo,
      cantidad: payload.cantidad,
      stock_anterior: anterior,
      stock_nuevo: nuevo,
      motivo: payload.motivo,
      created_by: payload.usuario_id ?? null,
    });

    if (mErr) throw mErr;
    return { stock_nuevo: nuevo };
  },

  async getHistorialMovimientos(gimnasio_id: string, limite = 80) {
    const supabase = crearClienteSupabase();

    const { data: movs, error: mErr } = await supabase
      .from('movimientos_inventario')
      .select('*, productos(nombre, categoria)')
      .eq('gimnasio_id', gimnasio_id)
      .order('creado_en', { ascending: false })
      .limit(limite);

    if (mErr) throw mErr;

    let ventasDet: Record<string, unknown>[] = [];
    const { data: ventasData, error: vErr } = await supabase
      .from('detalles_venta')
      .select(
        'id, cantidad, precio_unitario, subtotal, producto_id, productos(nombre, categoria), ventas!inner(id, gimnasio_id, creado_en, metodo_pago)'
      )
      .eq('ventas.gimnasio_id', gimnasio_id)
      .limit(limite);

    if (!vErr && ventasData) {
      ventasDet = ventasData as Record<string, unknown>[];
    }

    type Linea = {
      id: string;
      fecha: string;
      tipo: string;
      producto: string;
      categoria: string;
      cantidad: number;
      motivo: string;
      stock_anterior?: number;
      stock_nuevo?: number;
    };

    const lineasMov: Linea[] = (movs || []).map((m: Record<string, unknown>) => {
      const prod = m.productos as { nombre?: string; categoria?: string } | null;
      return {
        id: String(m.id),
        fecha: String(m.creado_en),
        tipo: String(m.tipo),
        producto: prod?.nombre || 'Producto',
        categoria: prod?.categoria || '',
        cantidad: Number(m.cantidad),
        motivo: String(m.motivo || ''),
        stock_anterior: Number(m.stock_anterior),
        stock_nuevo: Number(m.stock_nuevo),
      };
    });

    const lineasVenta: Linea[] = (ventasDet || []).map((d: Record<string, unknown>) => {
      const prod = d.productos as { nombre?: string; categoria?: string } | null;
      const venta = d.ventas as { creado_en?: string; metodo_pago?: string } | null;
      return {
        id: `venta-${d.id}`,
        fecha: venta?.creado_en || new Date().toISOString(),
        tipo: 'venta',
        producto: prod?.nombre || 'Producto',
        categoria: prod?.categoria || '',
        cantidad: Number(d.cantidad),
        motivo: `Venta POS (${venta?.metodo_pago || '—'})`,
      };
    });

    return [...lineasMov, ...lineasVenta]
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
      .slice(0, limite);
  },

  async registrarVentaManual(payload: VentaPayload): Promise<string> {
    const supabase = crearClienteSupabase();

    for (const item of payload.items) {
      const { data: prod, error } = await supabase
        .from('productos')
        .select('stock_actual, nombre')
        .eq('id', item.producto_id)
        .eq('gimnasio_id', payload.gimnasio_id)
        .single();

      if (error || !prod) throw new Error('Producto no encontrado');
      if (prod.stock_actual < item.cantidad) {
        throw new Error(`Stock insuficiente: ${prod.nombre}`);
      }
    }

    const { data: venta, error: vErr } = await supabase
      .from('ventas')
      .insert({
        gimnasio_id: payload.gimnasio_id,
        miembro_id: payload.miembro_id ?? null,
        total: payload.total,
        metodo_pago: payload.metodo_pago,
        estado: 'completada',
      })
      .select('id')
      .single();

    if (vErr) throw vErr;

    for (const item of payload.items) {
      const { error: dErr } = await supabase.from('detalles_venta').insert({
        venta_id: venta.id,
        producto_id: item.producto_id,
        cantidad: item.cantidad,
        precio_unitario: item.precio_unitario,
      });
      if (dErr) throw dErr;

      const { data: p } = await supabase
        .from('productos')
        .select('stock_actual')
        .eq('id', item.producto_id)
        .single();

      const anterior = p?.stock_actual ?? 0;
      const nuevo = anterior - item.cantidad;
      const { error: uErr } = await supabase
        .from('productos')
        .update({ stock_actual: nuevo, actualizado_en: new Date().toISOString() })
        .eq('id', item.producto_id);
      if (uErr) throw uErr;

      await supabase.from('movimientos_inventario').insert({
        gimnasio_id: payload.gimnasio_id,
        producto_id: item.producto_id,
        tipo: 'venta',
        cantidad: item.cantidad,
        stock_anterior: anterior,
        stock_nuevo: nuevo,
        motivo: 'Venta terminal POS',
        referencia_id: venta.id,
      });
    }

    if (payload.caja_id) {
      await registrarMovimientoCaja(
        payload.caja_id,
        payload.total,
        payload.metodo_pago,
        payload.items.length,
        venta.id
      );
    }

    return venta.id;
  },

  async registrarVenta(payload: VentaPayload) {
    const supabase = crearClienteSupabase();

    const { data: ventaId, error } = await supabase.rpc('registrar_venta_inventario', {
      p_gimnasio_id: payload.gimnasio_id,
      p_total: payload.total,
      p_metodo_pago: payload.metodo_pago,
      p_items: payload.items,
      p_miembro_id: payload.miembro_id ?? null,
    });

    if (esRpcInexistente(error)) {
      return this.registrarVentaManual(payload);
    }

    if (error) throw error;
    const idVenta = ventaId as string;

    for (const item of payload.items) {
      const { data: p } = await supabase
        .from('productos')
        .select('stock_actual')
        .eq('id', item.producto_id)
        .single();
      const nuevo = p?.stock_actual ?? 0;
      const anterior = nuevo + item.cantidad;
      await supabase.from('movimientos_inventario').insert({
        gimnasio_id: payload.gimnasio_id,
        producto_id: item.producto_id,
        tipo: 'venta',
        cantidad: item.cantidad,
        stock_anterior: anterior,
        stock_nuevo: nuevo,
        motivo: 'Venta terminal POS',
        referencia_id: idVenta,
      });
    }

    if (payload.caja_id) {
      await registrarMovimientoCaja(
        payload.caja_id,
        payload.total,
        payload.metodo_pago,
        payload.items.length,
        idVenta
      );
    }

    return idVenta;
  },
};
