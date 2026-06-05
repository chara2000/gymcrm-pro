import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import { memberService } from '@/modules/memberships/services/memberService';
import { sincronizarMoraGimnasio } from '@/modules/memberships/services/moraService';

export function useMiembros(filtros: any = {}) {
  const gimnasio_id = useAuthStore(state => state.perfil?.gimnasio_id);

  const queryResult = useQuery({
    queryKey: ['miembros', gimnasio_id, filtros],
    enabled: !!gimnasio_id,
    queryFn: async () => {
      if (!gimnasio_id) return [];
      await sincronizarMoraGimnasio(gimnasio_id);
      const res = await memberService.getAll(gimnasio_id, filtros);
      return res.data;
    }
  });

  return {
    ...queryResult,
    mutate: queryResult.refetch
  };
}
