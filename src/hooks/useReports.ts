import { useQuery } from '@tanstack/react-query';
import { reportsService, type RangoReporte } from '@/modules/reports/services/reportsService';

export function useReportesKPIs(gimnasioId: string) {
  return useQuery({
    queryKey: ['reportes-kpis', gimnasioId],
    queryFn: () => reportsService.getKPIsOperativos(gimnasioId),
    enabled: !!gimnasioId,
  });
}

export function useIngresosMensuales(gimnasioId: string) {
  return useQuery({
    queryKey: ['reportes-ingresos-mes', gimnasioId],
    queryFn: () => reportsService.getIngresosMensuales(gimnasioId),
    enabled: !!gimnasioId,
  });
}

export function useMixMembresias(gimnasioId: string) {
  return useQuery({
    queryKey: ['reportes-mix-membresias', gimnasioId],
    queryFn: () => reportsService.getMixMembresias(gimnasioId),
    enabled: !!gimnasioId,
  });
}

export function useReportesFinancieros(gimnasioId: string, rango: RangoReporte) {
  return useQuery({
    queryKey: ['reportes-financieros', gimnasioId, rango],
    refetchOnWindowFocus: true,
    staleTime: 30_000,
    queryFn: async () => {
      const [ingresosSemana, metodos, morosos, metricas] = await Promise.all([
        reportsService.getIngresosPorDiaSemana(gimnasioId, rango),
        reportsService.getDistribucionMetodos(gimnasioId, rango),
        reportsService.getMorosos(gimnasioId),
        reportsService.getKPIsOperativos(gimnasioId),
      ]);
      return { ingresosSemana, metodos, morosos, metricas };
    },
    enabled: !!gimnasioId,
  });
}

export function useReportesAsistencia(gimnasioId: string, rango: RangoReporte) {
  return useQuery({
    queryKey: ['reportes-asistencia', gimnasioId, rango],
    queryFn: () => reportsService.getAsistenciaPorDia(gimnasioId, rango),
    enabled: !!gimnasioId,
  });
}

export function useReportesMarketing(gimnasioId: string) {
  return useQuery({
    queryKey: ['reportes-marketing', gimnasioId],
    queryFn: () => reportsService.getMarketingResumen(gimnasioId),
    enabled: !!gimnasioId,
  });
}

export function useRetencionCohorte(gimnasioId: string) {
  return useQuery({
    queryKey: ['reportes-cohorte', gimnasioId],
    queryFn: () => reportsService.getRetencionCohorte(gimnasioId),
    enabled: !!gimnasioId,
  });
}
