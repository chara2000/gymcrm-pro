import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { MembershipPlan, CreatePlanDTO, UpdatePlanDTO } from '../types';

const supabase = crearClienteSupabase();

export const planService = {
  async getAllByGym(gimnasio_id: string): Promise<MembershipPlan[]> {
    const { data, error } = await supabase
      .from('planes')
      .select('*')
      .eq('gimnasio_id', gimnasio_id)
      .is('deleted_at', null)
      .order('orden', { ascending: true });

    if (error) throw error;
    // Supabase returns numeric columns as strings; parse to numbers
    return (data || []).map((p: Record<string, unknown>) => ({
      ...p,
      precio: parseFloat(p.precio as string) || 0,
      duracion_dias: parseInt(p.duracion_dias as string) || 0,
    })) as MembershipPlan[];
  },

  async create(plan: CreatePlanDTO): Promise<MembershipPlan> {
    const { data, error } = await supabase
      .from('planes')
      .insert(plan)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(id: string, updates: UpdatePlanDTO): Promise<MembershipPlan> {
    const { data, error } = await supabase
      .from('planes')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async softDelete(id: string): Promise<void> {
    const { error } = await supabase
      .from('planes')
      .update({ deleted_at: new Date().toISOString(), esta_activo: false })
      .eq('id', id);

    if (error) throw error;
  },

  async getCommercialStats(gimnasio_id: string) {
    const { data: pagos } = await supabase
      .from('pagos')
      .select('monto, membresia:membresias(plan_id, planes(nombre))')
      .eq('gimnasio_id', gimnasio_id)
      .eq('estado', 'completado')
      .is('deleted_at', null)
      .order('creado_en', { ascending: false })
      .limit(200)

    const lista = pagos || []
    const ticketPromedio =
      lista.length > 0
        ? lista.reduce((s: number, p: Record<string, unknown>) => s + Number(p.monto), 0) / lista.length
        : 0

    const conteo: Record<string, { nombre: string; count: number }> = {}
    lista.forEach((p: Record<string, unknown>) => {
      const membresia = p.membresia as { planes?: { nombre?: string } | { nombre?: string }[] } | null
      const planRow = Array.isArray(membresia?.planes) ? membresia.planes[0] : membresia?.planes
      const nombre = planRow?.nombre || 'Sin plan'
      const id = planRow?.nombre || nombre
      if (!conteo[id]) conteo[id] = { nombre, count: 0 }
      conteo[id].count += 1
    })
    const top = Object.values(conteo).sort((a, b) => b.count - a.count)[0]

    return {
      planMasVendido: top?.nombre || '—',
      ticketPromedio,
      totalVentas: lista.length,
    }
  },
};

