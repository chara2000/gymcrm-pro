import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cashRegisterService } from '../services/cashRegisterService';
import { OpenCashRegisterDTO, CloseCashRegisterDTO, CashMovement } from '../types';
import { toast } from 'sonner';

export const useCashRegister = (gimnasio_id?: string) => {
  const queryClient = useQueryClient();

  const activeSessionQuery = useQuery({
    queryKey: ['active-session', gimnasio_id],
    queryFn: () => cashRegisterService.getActiveSession(gimnasio_id!),
    enabled: !!gimnasio_id,
  });

  const openRegister = useMutation({
    mutationFn: (dto: OpenCashRegisterDTO) => cashRegisterService.open(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['active-session'] });
      toast.success('Caja abierta correctamente');
    },
    onError: () => toast.error('Error al abrir caja'),
  });

  const closeRegister = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: CloseCashRegisterDTO }) => 
      cashRegisterService.close(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['active-session'] });
      toast.success('Caja cerrada correctamente');
    },
    onError: () => toast.error('Error al cerrar caja'),
  });

  const addMovement = useMutation({
    mutationFn: (movement: Omit<CashMovement, 'id' | 'creado_en'>) => 
      cashRegisterService.addMovement(movement),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cash-movements'] });
      toast.success('Movimiento registrado');
    },
    onError: () => toast.error('Error al registrar movimiento'),
  });

  const useMovements = (caja_id?: string) => useQuery({
    queryKey: ['cash-movements', caja_id],
    queryFn: () => cashRegisterService.getMovements(caja_id!),
    enabled: !!caja_id,
  });

  return {
    activeSession: activeSessionQuery.data,
    isLoading: activeSessionQuery.isLoading,
    openRegister,
    closeRegister,
    addMovement,
    useMovements,
  };
};
