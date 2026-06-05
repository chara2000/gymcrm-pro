export interface Routine {
  id: string;
  miembro_id: string;
  entrenador_id: string;
  nombre: string;
  descripcion?: string;
  objetivo?: string;
  semanas: number;
  estado: 'borrador' | 'activo' | 'completado' | 'archivado';
  fecha_inicio?: string;
  fecha_fin?: string;
  creado_en: string;
}

export interface RoutineExercise {
  id: string;
  plan_id: string;
  ejercicio_id: string;
  series: number;
  repeticiones: number;
  peso?: string;
  descanso?: string;
  orden: number;
}

export type CreateRoutineDTO = Omit<Routine, 'id' | 'creado_en'>;
