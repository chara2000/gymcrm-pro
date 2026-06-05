import { useQuery } from '@tanstack/react-query';
import { financeService } from '@/modules/finance/services/financeService';
import { financialService } from '@/modules/finance/services/financialService';

export function useCajaActiva(gimnasioId: string) {
  return useQuery({
    queryKey: ['caja-activa', gimnasioId],
    queryFn: () => financeService.getCajaActiva(gimnasioId),
    enabled: !!gimnasioId,
    refetchInterval: 60_000,
  });
}

export function useResumenFinanciero(gimnasioId: string) {
  return useQuery({
    queryKey: ['resumen-financiero', gimnasioId],
    queryFn: () => financeService.getResumenFinanciero(gimnasioId),
    enabled: !!gimnasioId,
  });
}

export function useFinanzasAnalytics(gimnasioId: string) {
  return useQuery({
    queryKey: ['finanzas-analytics', gimnasioId],
    queryFn: () => financialService.getFinanzasAnalytics(gimnasioId),
    enabled: !!gimnasioId,
  });
}
