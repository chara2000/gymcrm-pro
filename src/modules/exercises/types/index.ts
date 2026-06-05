export interface Exercise {
  id: string;
  gimnasio_id?: string;
  nombre: string;
  grupo_muscular: string[];
  equipo: string[];
  dificultad: 'principiante' | 'intermedio' | 'avanzado';
  url_video?: string;
  miniatura?: string;
  instrucciones?: string;
  es_global: boolean;
}

export type CreateExerciseDTO = Omit<Exercise, 'id'>;
