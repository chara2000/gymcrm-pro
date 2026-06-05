import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { membershipService } from '../services/membershipService';
import { CreateMembershipDTO, UpdateMembershipDTO } from '../types';
import { toast } from 'sonner';

export const useMemberships = (gimnasio_id?: string) => {
  const queryClient = useQueryClient();

  const membershipsQuery = useQuery({
    queryKey: ['memberships', gimnasio_id],
    queryFn: () => membershipService.getAllByGym(gimnasio_id!),
    enabled: !!gimnasio_id,
  });

  const createMembership = useMutation({
    mutationFn: (dto: CreateMembershipDTO) => membershipService.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['memberships'] });
      toast.success('Membresía creada con éxito');
    },
    onError: () => toast.error('Error al crear membresía'),
  });

  const updateMembership = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: UpdateMembershipDTO }) => 
      membershipService.update(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['memberships'] });
      toast.success('Membresía actualizada');
    },
    onError: () => toast.error('Error al actualizar membresía'),
  });

  const deleteMembership = useMutation({
    mutationFn: (id: string) => membershipService.softDelete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['memberships'] });
      toast.success('Membresía eliminada');
    },
    onError: () => toast.error('Error al eliminar membresía'),
  });

  return {
    memberships: membershipsQuery.data || [],
    isLoading: membershipsQuery.isLoading,
    createMembership,
    updateMembership,
    deleteMembership,
  };
};
