import { useQuery } from '@tanstack/react-query';
import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { attendanceService } from '@/modules/attendance/services/attendanceService';

export function useDashboardStats(gimnasioId?: string | null) {
  const supabase = crearClienteSupabase();

  return useQuery({
    queryKey: ['dashboard-stats', gimnasioId],
    queryFn: async () => {
      if (!gimnasioId) {
        return {
          totalMiembros: 0,
          totalIngresos: 0,
          aforoActual: 0,
          leadsCount: 0,
          ticketPromedio: 0,
          churnRate: 0,
        };
      }

      const { count: miembrosCount } = await supabase
        .from('miembros')
        .select('*', { count: 'exact', head: true })
        .eq('gimnasio_id', gimnasioId)
        .eq('estado', 'activo');

      const { data: pagosSum } = await supabase
        .from('pagos')
        .select('monto')
        .eq('gimnasio_id', gimnasioId)
        .eq('estado', 'completado');

      const { count: leadsCount } = await supabase
        .from('leads')
        .select('*', { count: 'exact', head: true })
        .eq('gimnasio_id', gimnasioId);

      const { data: membresiasEstados } = await supabase
        .from('membresias')
        .select('estado')
        .eq('gimnasio_id', gimnasioId);

      const totalIngresos = pagosSum?.reduce((acc: number, curr: { monto: number }) => acc + Number(curr.monto), 0) || 0;
      const ticketPromedio = pagosSum && pagosSum.length > 0 ? totalIngresos / pagosSum.length : 0;

      let churnRate = 0;
      if (membresiasEstados && membresiasEstados.length > 0) {
        const total = membresiasEstados.length;
        const churned = membresiasEstados.filter((m: { estado: string }) => m.estado === 'vencido' || m.estado === 'cancelado').length;
        churnRate = (churned / total) * 100;
      }

      // ✅ Usa la misma fuente de verdad que el Panel y CapacidadLocalPanel
      // attendanceService.getStats() aplica auto-checkout de sesiones antiguas antes de contar
      const attendanceStats = await attendanceService.getStats(gimnasioId);
      const aforoActual = attendanceStats.activosAhora;

      return {
        totalMiembros: miembrosCount || 0,
        totalIngresos,
        aforoActual,
        leadsCount: leadsCount || 0,
        ticketPromedio,
        churnRate,
      };
    },
    enabled: !!gimnasioId,
    staleTime: 30 * 1000, // 30s — más fresco para reflejar cambios de aforo rápido
  });
}


export function useRecentLeads(gimnasioId?: string | null) {
  const supabase = crearClienteSupabase();

  return useQuery({
    queryKey: ['recent-leads', gimnasioId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .eq('gimnasio_id', gimnasioId!)
        .order('creado_en', { ascending: false })
        .limit(5);

      if (error) throw error;
      return data;
    },
    enabled: !!gimnasioId,
  });
}
