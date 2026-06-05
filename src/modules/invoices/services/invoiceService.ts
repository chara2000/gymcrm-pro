import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { Invoice, CreateInvoiceDTO, FacturasMetricas } from '../types';

type PagoRow = Record<string, unknown>;

function generarNumeroFactura(pagoId: string, fecha: Date): string {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const suf = pagoId.replace(/-/g, '').slice(0, 6).toUpperCase();
  return `FAC-${y}-${m}-${suf}`;
}

function extraerPerfil(miembro: PagoRow['miembro']) {
  const m = miembro as {
    numero_documento?: string;
    documento_identidad?: string;
    codigo_miembro?: string;
    perfiles?:
      | { nombre_completo?: string }
      | { nombre_completo?: string }[];
  } | null;
  const perfil = Array.isArray(m?.perfiles) ? m.perfiles[0] : m?.perfiles;
  return {
    nombre: perfil?.nombre_completo || 'Miembro',
    documento: m?.numero_documento || m?.documento_identidad || m?.codigo_miembro || '—',
    codigo: m?.codigo_miembro,
  };
}

function extraerPlan(pago: PagoRow) {
  const memb = pago.membresia as {
    planes?: { nombre?: string } | { nombre?: string }[];
  } | null;
  const plan = Array.isArray(memb?.planes) ? memb.planes[0] : memb?.planes;
  return plan?.nombre;
}

function mapFacturaDb(row: Record<string, unknown>, pago?: PagoRow | null): Invoice {
  const total = Number(row.monto_total) || 0;
  const perfil = pago ? extraerPerfil(pago.miembro) : null;
  return {
    id: String(row.id),
    gimnasio_id: String(row.gimnasio_id),
    pago_id: String(row.pago_id || ''),
    numero_factura: String(row.numero_factura || ''),
    cliente_nombre: String(row.cliente_nombre || perfil?.nombre || 'Cliente'),
    cliente_documento: String(row.cliente_documento || perfil?.documento || '—'),
    monto_subtotal: total,
    monto_impuestos: 0,
    monto_total: total,
    estado: (row.estado as Invoice['estado']) || 'emitida',
    pdf_url: row.url_pdf as string | undefined,
    creado_en: String(row.creado_en),
    pagado_en: pago ? String(pago.pagado_en || pago.creado_en || row.creado_en) : undefined,
    metodo: pago ? String(pago.metodo || '') : undefined,
    plan_nombre: pago ? extraerPlan(pago) : undefined,
    miembro_id: pago ? String(pago.miembro_id || '') : undefined,
    referencia: pago ? String(pago.referencia || '') : undefined,
    origen: 'factura',
    deleted_at: row.deleted_at as string | undefined,
  };
}

function mapPagoAFactura(p: PagoRow): Invoice {
  const perfil = extraerPerfil(p.miembro);
  const monto = Number(p.monto) || 0;
  const fecha = String(p.pagado_en || p.creado_en);
  const numero =
    (p.numero_factura as string) ||
    generarNumeroFactura(String(p.id), new Date(fecha));

  return {
    id: `pago-${p.id}`,
    gimnasio_id: String(p.gimnasio_id),
    pago_id: String(p.id),
    numero_factura: numero,
    cliente_nombre: perfil.nombre,
    cliente_documento: perfil.documento,
    monto_subtotal: monto,
    monto_impuestos: 0,
    monto_total: monto,
    estado: 'emitida',
    creado_en: String(p.creado_en),
    pagado_en: fecha,
    metodo: String(p.metodo || ''),
    plan_nombre: extraerPlan(p),
    miembro_id: String(p.miembro_id || ''),
    referencia: String(p.referencia || ''),
    origen: 'pago',
  };
}

const PAGO_SELECT = `
  id,
  gimnasio_id,
  miembro_id,
  monto,
  metodo,
  estado,
  referencia,
  numero_factura,
  pagado_en,
  creado_en,
  miembro:miembros(
    codigo_miembro,
    numero_documento,
    documento_identidad,
    perfiles!miembros_perfil_id_fkey(nombre_completo)
  ),
  membresia:membresias(
    planes(nombre)
  )
`;

export const invoiceService = {
  async getPagosCompletados(gimnasio_id: string): Promise<PagoRow[]> {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('pagos')
      .select(PAGO_SELECT)
      .eq('gimnasio_id', gimnasio_id)
      .eq('estado', 'completado')
      .is('deleted_at', null)
      .order('creado_en', { ascending: false })
      .limit(500);

    if (error) throw error;
    return (data ?? []) as PagoRow[];
  },

  /** Crea fila en facturas + número en pago si falta. */
  async ensureFromPago(pago_id: string): Promise<Invoice> {
    const supabase = crearClienteSupabase();

    const existente = await this.getByPayment(pago_id);
    if (existente) return existente;

    const { data: pago, error: pErr } = await supabase
      .from('pagos')
      .select(PAGO_SELECT)
      .eq('id', pago_id)
      .is('deleted_at', null)
      .single();

    if (pErr || !pago) throw new Error('Pago no encontrado');
    if (pago.estado !== 'completado') throw new Error('Solo pagos completados generan factura');

    const perfil = extraerPerfil(pago.miembro);
    const fecha = new Date(String(pago.pagado_en || pago.creado_en));
    let numero = pago.numero_factura as string | null;

    if (!numero) {
      numero = generarNumeroFactura(pago_id, fecha);
      await supabase.from('pagos').update({ numero_factura: numero }).eq('id', pago_id);
    }

    const { data: factura, error: fErr } = await supabase
      .from('facturas')
      .insert({
        gimnasio_id: pago.gimnasio_id,
        pago_id: pago_id,
        numero_factura: numero,
        cliente_nombre: perfil.nombre,
        cliente_documento: perfil.documento,
        monto_total: Number(pago.monto),
        estado: 'emitida',
      })
      .select()
      .single();

    if (fErr) {
      if (fErr.code === '23505') {
        const dup = await this.getByPayment(pago_id);
        if (dup) return dup;
      }
      throw fErr;
    }

    return mapFacturaDb(factura as Record<string, unknown>, pago as PagoRow);
  },

  /** Sincroniza facturas faltantes para todos los pagos completados del gimnasio. */
  async syncFromPagos(gimnasio_id: string): Promise<number> {
    const pagos = await this.getPagosCompletados(gimnasio_id);
    const supabase = crearClienteSupabase();

    const { data: facturas } = await supabase
      .from('facturas')
      .select('pago_id')
      .eq('gimnasio_id', gimnasio_id)
      .is('deleted_at', null);

    const conFactura = new Set((facturas ?? []).map((f: { pago_id: string | null }) => f.pago_id).filter(Boolean));
    let creadas = 0;

    for (const p of pagos) {
      if (conFactura.has(p.id)) continue;
      try {
        await this.ensureFromPago(String(p.id));
        creadas++;
      } catch {
        /* omitir duplicados puntuales */
      }
    }
    return creadas;
  },

  async getAllByGym(gimnasio_id: string, opts?: { sync?: boolean }): Promise<Invoice[]> {
    if (opts?.sync !== false) {
      await this.syncFromPagos(gimnasio_id).catch(() => 0);
    }

    const supabase = crearClienteSupabase();
    const pagos = await this.getPagosCompletados(gimnasio_id);
    const pagosMap = new Map(pagos.map((p) => [String(p.id), p]));

    const { data: facturas, error } = await supabase
      .from('facturas')
      .select('*')
      .eq('gimnasio_id', gimnasio_id)
      .is('deleted_at', null)
      .order('creado_en', { ascending: false });

    if (error) throw error;

    const lista: Invoice[] = [];
    const usados = new Set<string>();

    for (const f of facturas ?? []) {
      const pago = pagosMap.get(String(f.pago_id));
      lista.push(mapFacturaDb(f as Record<string, unknown>, pago ?? null));
      if (f.pago_id) usados.add(String(f.pago_id));
    }

    for (const p of pagos) {
      if (!usados.has(String(p.id))) {
        lista.push(mapPagoAFactura(p));
      }
    }

    return lista.sort(
      (a, b) => new Date(b.pagado_en || b.creado_en).getTime() - new Date(a.pagado_en || a.creado_en).getTime()
    );
  },

  async getMetricas(gimnasio_id: string): Promise<FacturasMetricas> {
    const lista = await this.getAllByGym(gimnasio_id, { sync: false });
    const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    const emitidas = lista.filter((f) => f.estado === 'emitida');
    const anuladas = lista.filter((f) => f.estado === 'anulada');
    const montoMes = emitidas
      .filter((f) => new Date(f.pagado_en || f.creado_en) >= inicioMes)
      .reduce((s, f) => s + f.monto_total, 0);
    const pendientesSync = lista.filter((f) => f.origen === 'pago').length;

    return {
      totalEmitidas: emitidas.length,
      totalAnuladas: anuladas.length,
      montoMes,
      montoTotal: emitidas.reduce((s, f) => s + f.monto_total, 0),
      pendientesSync,
    };
  },

  async getByPayment(pago_id: string): Promise<Invoice | null> {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('facturas')
      .select('*')
      .eq('pago_id', pago_id)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    const { data: pago } = await supabase
      .from('pagos')
      .select(PAGO_SELECT)
      .eq('id', pago_id)
      .maybeSingle();

    return mapFacturaDb(data as Record<string, unknown>, (pago as PagoRow) ?? null);
  },

  async getById(id: string): Promise<Invoice | null> {
    if (id.startsWith('pago-')) {
      const pagoId = id.replace('pago-', '');
      const supabase = crearClienteSupabase();
      const { data: pago } = await supabase
        .from('pagos')
        .select(PAGO_SELECT)
        .eq('id', pagoId)
        .maybeSingle();
      return pago ? mapPagoAFactura(pago as PagoRow) : null;
    }

    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('facturas')
      .select('*')
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    let pago: PagoRow | null = null;
    if (data.pago_id) {
      const { data: p } = await supabase
        .from('pagos')
        .select(PAGO_SELECT)
        .eq('id', data.pago_id)
        .maybeSingle();
      pago = (p as PagoRow) ?? null;
    }

    return mapFacturaDb(data as Record<string, unknown>, pago);
  },

  async create(invoice: CreateInvoiceDTO): Promise<Invoice> {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('facturas')
      .insert({
        gimnasio_id: invoice.gimnasio_id,
        pago_id: invoice.pago_id,
        numero_factura: invoice.numero_factura,
        cliente_nombre: invoice.cliente_nombre,
        cliente_documento: invoice.cliente_documento,
        monto_total: invoice.monto_total,
        estado: invoice.estado,
        url_pdf: invoice.pdf_url,
      })
      .select()
      .single();

    if (error) throw error;
    return mapFacturaDb(data as Record<string, unknown>, null);
  },

  async anular(id: string): Promise<Invoice> {
    let facturaId = id;
    if (id.startsWith('pago-')) {
      const ensured = await this.ensureFromPago(id.replace('pago-', ''));
      facturaId = ensured.id;
    }

    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('facturas')
      .update({ estado: 'anulada' })
      .eq('id', facturaId)
      .select()
      .single();

    if (error) throw error;
    return mapFacturaDb(data as Record<string, unknown>, null);
  },

  async emitir(id: string): Promise<Invoice> {
    if (id.startsWith('pago-')) {
      return this.ensureFromPago(id.replace('pago-', ''));
    }
    const f = await this.getById(id);
    if (!f) throw new Error('Factura no encontrada');
    return f;
  },
};
