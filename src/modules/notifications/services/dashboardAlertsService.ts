import { crearClienteSupabase } from '@/lib/supabase/cliente';

const supabase = crearClienteSupabase();

export type AlertaDashboard = {
  id: string;
  tipo: string;
  titulo: string;
  detalle: string;
  href: string;
  color: 'amber' | 'rose' | 'primario' | 'blue';
};

export const dashboardAlertsService = {
  async getAlertas(gimnasio_id: string): Promise<AlertaDashboard[]> {
    const alertas: AlertaDashboard[] = [];
    const hoy = new Date();
    const en3Dias = new Date(hoy);
    en3Dias.setDate(en3Dias.getDate() + 3);

    const { data: miembrosGym } = await supabase
      .from('miembros')
      .select('id')
      .eq('gimnasio_id', gimnasio_id)
      .is('deleted_at', null);
    const miembroIds = (miembrosGym ?? []).map((m: { id: string }) => m.id);

    let porVencer = 0;
    if (miembroIds.length > 0) {
      const { count } = await supabase
        .from('membresias')
        .select('id', { count: 'exact', head: true })
        .in('miembro_id', miembroIds)
        .is('deleted_at', null)
        .eq('estado', 'activo')
        .gte('fecha_fin', hoy.toISOString().slice(0, 10))
        .lte('fecha_fin', en3Dias.toISOString().slice(0, 10));
      porVencer = count ?? 0;
    }

    if (porVencer > 0) {
      alertas.push({
        id: 'membresias-vencer',
        tipo: 'vencimiento',
        titulo: 'Membresías por vencer',
        detalle: `${porVencer} vencen en los próximos 3 días`,
        href: '/miembros',
        color: 'amber',
      });
    }

    let morosos = 0;
    if (miembroIds.length > 0) {
      const { count } = await supabase
        .from('membresias')
        .select('id', { count: 'exact', head: true })
        .in('miembro_id', miembroIds)
        .is('deleted_at', null)
        .eq('estado', 'vencido');
      morosos = count ?? 0;
    }

    if (morosos > 0) {
      alertas.push({
        id: 'mora',
        tipo: 'mora',
        titulo: 'Membresías vencidas',
        detalle: `${morosos} en mora — revisar cobros`,
        href: '/reportes',
        color: 'rose',
      });
    }

    const { data: stockBajo } = await supabase
      .from('productos')
      .select('id, nombre, stock_actual, stock_minimo')
      .eq('gimnasio_id', gimnasio_id)
      .eq('esta_activo', true)
      .is('deleted_at', null)
      .limit(20);

    const bajo = (stockBajo ?? []).filter(
      (p: { stock_actual: number | null; stock_minimo: number | null }) =>
        (p.stock_actual ?? 0) <= (p.stock_minimo ?? 5)
    );
    if (bajo.length > 0) {
      alertas.push({
        id: 'stock',
        tipo: 'stock',
        titulo: 'Stock bajo',
        detalle: `${bajo[0].nombre} (${bajo[0].stock_actual ?? 0} uds)`,
        href: '/inventario',
        color: 'rose',
      });
    }

    const { count: leadsNuevos } = await supabase
      .from('leads')
      .select('id', { count: 'exact', head: true })
      .eq('gimnasio_id', gimnasio_id)
      .is('deleted_at', null)
      .eq('estado', 'nuevo');

    if (leadsNuevos && leadsNuevos > 0) {
      alertas.push({
        id: 'leads',
        tipo: 'lead',
        titulo: 'Leads nuevos',
        detalle: `${leadsNuevos} sin contactar`,
        href: '/leads',
        color: 'primario',
      });
    }

    return alertas.slice(0, 5);
  },
};
