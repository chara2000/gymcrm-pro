import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { Exercise, CreateExerciseDTO } from '../types';

const supabase = crearClienteSupabase();

export const exerciseService = {
  async getAll(gimnasio_id: string): Promise<Exercise[]> {
    const { data, error } = await supabase
      .from('ejercicios')
      .select('*')
      .or(`gimnasio_id.eq.${gimnasio_id},es_global.eq.true`)
      .order('nombre', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  async create(exercise: CreateExerciseDTO): Promise<Exercise> {
    const { data, error } = await supabase
      .from('ejercicios')
      .insert(exercise)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};
