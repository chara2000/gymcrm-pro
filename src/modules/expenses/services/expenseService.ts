import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { slugCategoria } from '../constants';
import type { CreateExpenseDTO, Expense, GastosMetricas } from '../types';

export type FiltrosGastos = {
  gimnasio_id: string;
  busqueda?: string;
  categoria?: string;
  metodo?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  pagina?: number;
  por_pagina?: number;
};

function mapExpense(row: Record<string, unknown>): Expense {
  const monto = Number(row.monto) || 0;
  return { ...(row as unknown as Expense), monto };
}

export const expenseService = {
  async getAll(filtros: FiltrosGastos): Promise<{ data: Expense[]; count: number }> {
    const supabase = crearClienteSupabase();
    const porPagina = filtros.por_pagina ?? 10;
    const pagina = filtros.pagina ?? 1;
    const desde = (pagina - 1) * porPagina;
    const hasta = desde + porPagina - 1;

    let query = supabase
      .from('gastos')
      .select('*', { count: 'exact' })
      .eq('gimnasio_id', filtros.gimnasio_id)
      .is('deleted_at', null)
      .order('fecha', { ascending: false });

    if (filtros.metodo && filtros.metodo !== 'todos') {
      query = query.eq('metodo_pago', filtros.metodo);
    }
    if (filtros.fechaDesde) {
      query = query.gte('fecha', filtros.fechaDesde);
    }
    if (filtros.fechaHasta) {
      query = query.lte('fecha', filtros.fechaHasta);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    let lista = (data ?? []).map((r: Record<string, unknown>) => mapExpense(r));

    if (filtros.categoria && filtros.categoria !== 'todos') {
      lista = lista.filter((g: Expense) => slugCategoria(g.categoria) === filtros.categoria);
    }

    const q = filtros.busqueda?.trim().toLowerCase();
    if (q) {
      lista = lista.filter(
        (g: Expense) =>
          g.descripcion?.toLowerCase().includes(q) ||
          g.categoria?.toLowerCase().includes(q) ||
          g.metodo_pago?.toLowerCase().includes(q)
      );
    }

    const totalFiltrado = lista.length;
    const paginados = lista.slice(desde, hasta + 1);

    return { data: paginados, count: totalFiltrado };
  },

  async getAllForExport(gimnasio_id: string, filtros: Omit<FiltrosGastos, 'pagina' | 'por_pagina'>) {
    const { data } = await this.getAll({
      ...filtros,
      gimnasio_id,
      pagina: 1,
      por_pagina: 10000,
    });
    return data;
  },

  async getMetricas(gimnasio_id: string): Promise<GastosMetricas> {
    const supabase = crearClienteSupabase();
    const ahora = new Date();
    const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1)
      .toISOString()
      .slice(0, 10);

    const { data, error } = await supabase
      .from('gastos')
      .select('monto, categoria, fecha')
      .eq('gimnasio_id', gimnasio_id)
      .is('deleted_at', null);

    if (error) throw error;

    const gastos = (data ?? []).map((r: Record<string, unknown>) => mapExpense(r));
    const delMes = gastos.filter((g: Expense) => g.fecha && g.fecha >= inicioMes);

    const totalMes = delMes.reduce((s: number, g: Expense) => s + g.monto, 0);
    const totalHistorico = gastos.reduce((s: number, g: Expense) => s + g.monto, 0);

    const porCategoria: Record<string, number> = {};
    for (const g of delMes) {
      const slug = slugCategoria(g.categoria);
      porCategoria[slug] = (porCategoria[slug] || 0) + g.monto;
    }

    const top3 = Object.entries(porCategoria)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([categoria, monto]) => ({ categoria, monto }));

    while (top3.length < 3) {
      top3.push({ categoria: '—', monto: 0 });
    }

    return {
      totalMes,
      totalHistorico,
      cantidadMes: delMes.length,
      topCategorias: top3 as [
        { categoria: string; monto: number },
        { categoria: string; monto: number },
        { categoria: string; monto: number },
      ],
    };
  },

  async getAllByGym(gimnasio_id: string): Promise<Expense[]> {
    const { data } = await this.getAll({ gimnasio_id, por_pagina: 500, pagina: 1 });
    return data;
  },

  async create(expense: CreateExpenseDTO): Promise<Expense> {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase.from('gastos').insert(expense).select().single();

    if (error) throw error;
    return mapExpense(data as Record<string, unknown>);
  },

  async softDelete(id: string): Promise<void> {
    const supabase = crearClienteSupabase();
    const { error } = await supabase
      .from('gastos')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw error;
  },
};
