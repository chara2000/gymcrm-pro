import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { Routine, RoutineExercise, CreateRoutineDTO } from '../types';

const supabase = crearClienteSupabase();

export const routineService = {
  async getByMember(miembro_id: string): Promise<Routine[]> {
    const { data, error } = await supabase
      .from('planes_entrenamiento')
      .select('*')
      .eq('miembro_id', miembro_id)
      .order('creado_en', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async create(routine: CreateRoutineDTO): Promise<Routine> {
    const { data, error } = await supabase
      .from('planes_entrenamiento')
      .insert(routine)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async addExercise(exercise: Omit<RoutineExercise, 'id'>): Promise<RoutineExercise> {
    const { data, error } = await supabase
      .from('rutina_ejercicios')
      .insert(exercise)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getExercises(plan_id: string): Promise<RoutineExercise[]> {
    const { data, error } = await supabase
      .from('rutina_ejercicios')
      .select('*, ejercicio:ejercicios(*)')
      .eq('plan_id', plan_id)
      .order('orden', { ascending: true });

    if (error) throw error;
    return data || [];
  }
};
