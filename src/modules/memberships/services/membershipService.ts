import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { Membership, CreateMembershipDTO, UpdateMembershipDTO } from '../types';

const supabase = crearClienteSupabase();

export const membershipService = {
  async getAllByGym(gimnasio_id: string): Promise<Membership[]> {
    const { data, error } = await supabase
      .from('membresias')
      .select('*')
      .eq('gimnasio_id', gimnasio_id)
      .is('deleted_at', null);

    if (error) throw error;
    return data || [];
  },

  async getByMember(miembro_id: string): Promise<Membership | null> {
    const { data, error } = await supabase
      .from('membresias')
      .select('*')
      .eq('miembro_id', miembro_id)
      .is('deleted_at', null)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async create(membership: CreateMembershipDTO): Promise<Membership> {
    const { data, error } = await supabase
      .from('membresias')
      .insert(membership)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(id: string, updates: UpdateMembershipDTO): Promise<Membership> {
    const { data, error } = await supabase
      .from('membresias')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async softDelete(id: string): Promise<void> {
    const { error } = await supabase
      .from('membresias')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw error;
  }
};
