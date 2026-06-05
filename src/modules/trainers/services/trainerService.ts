import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { Trainer, CreateTrainerDTO } from '../types';

const supabase = crearClienteSupabase();

export interface UpdateTrainerInput {
  especialidad?: string;
  certificaciones?: string[];
  bio?: string;
  nombre_completo?: string;
  email?: string;
  telefono?: string | null;
  esta_activo?: boolean;
}

export const trainerService = {
  async getAllByGym(gimnasio_id: string): Promise<Trainer[]> {
    const { data, error } = await supabase
      .from('trainers')
      .select('*, perfil:perfiles(nombre_completo, url_avatar, email, telefono, esta_activo)')
      .is('deleted_at', null)
      .eq('gimnasio_id', gimnasio_id);

    if (error) throw error;
    return data || [];
  },

  async getById(id: string): Promise<Trainer> {
    const { data, error } = await supabase
      .from('trainers')
      .select('*, perfil:perfiles(nombre_completo, url_avatar, email, telefono, esta_activo)')
      .eq('id', id)
      .is('deleted_at', null)
      .single();

    if (error) throw error;
    return data;
  },

  async update(id: string, updates: UpdateTrainerInput): Promise<Trainer> {
    // 1. Separar campos de trainers y perfiles
    const trainerUpdates: Record<string, unknown> = {};
    if (updates.especialidad !== undefined) trainerUpdates.especialidad = updates.especialidad;
    if (updates.certificaciones !== undefined) trainerUpdates.certificaciones = updates.certificaciones;
    if (updates.bio !== undefined) trainerUpdates.bio = updates.bio;

    const perfilUpdates: Record<string, unknown> = {};
    if (updates.nombre_completo !== undefined) perfilUpdates.nombre_completo = updates.nombre_completo.toUpperCase();
    if (updates.email !== undefined) perfilUpdates.email = updates.email.toLowerCase();
    if (updates.telefono !== undefined) perfilUpdates.telefono = updates.telefono || null;
    if (updates.esta_activo !== undefined) perfilUpdates.esta_activo = updates.esta_activo;

    // 2. Obtener el perfil_id del entrenador
    const { data: trainerData, error: tFetchError } = await supabase
      .from('trainers')
      .select('perfil_id')
      .eq('id', id)
      .single();

    if (tFetchError) throw tFetchError;
    const perfilId = trainerData?.perfil_id;

    // 3. Actualizar la tabla perfiles si hay cambios
    if (Object.keys(perfilUpdates).length > 0 && perfilId) {
      const { error: pError } = await supabase
        .from('perfiles')
        .update(perfilUpdates)
        .eq('id', perfilId);
      if (pError) throw pError;
    }

    // 4. Actualizar la tabla trainers si hay cambios
    if (Object.keys(trainerUpdates).length > 0) {
      const { error: tError } = await supabase
        .from('trainers')
        .update(trainerUpdates)
        .eq('id', id);
      if (tError) throw tError;
    }

    // 5. Retornar el trainer actualizado con su perfil
    return this.getById(id);
  },

  async create(trainer: CreateTrainerDTO): Promise<Trainer> {
    const { data, error } = await supabase
      .from('trainers')
      .insert(trainer)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async softDelete(id: string): Promise<void> {
    const { error } = await supabase
      .from('trainers')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw error;
  },

  async getMiembrosAsignados(perfilId: string, gimnasioId: string): Promise<Record<string, unknown>[]> {
    const { data, error } = await supabase
      .from('miembros')
      .select('id, codigo_miembro, estado, creado_en, perfiles!miembros_perfil_id_fkey(nombre_completo, email, url_avatar, telefono)')
      .eq('gimnasio_id', gimnasioId)
      .eq('entrenador_asignado', perfilId);

    if (error) throw error;
    return (data || []) as unknown as Record<string, unknown>[];
  },

  async getClasesImpartidas(entrenadorPerfilId: string): Promise<Record<string, unknown>[]> {
    const { data, error } = await supabase
      .from('sesiones_clase')
      .select(`
        *,
        horario:horarios_clase!inner(
          *,
          tipo:tipos_clase(*)
        )
      `)
      .eq('horario.entrenador_id', entrenadorPerfilId)
      .order('fecha', { ascending: false });

    if (error) throw error;
    return (data || []) as unknown as Record<string, unknown>[];
  },

  async getRutinasCreadas(gimnasioId: string): Promise<Record<string, unknown>[]> {
    const { data, error } = await supabase
      .from('planes_entrenamiento')
      .select('*')
      .eq('gimnasio_id', gimnasioId)
      .eq('es_plantilla', true)
      .order('creado_en', { ascending: false });

    if (error) throw error;
    return (data || []) as unknown as Record<string, unknown>[];
  },
};
