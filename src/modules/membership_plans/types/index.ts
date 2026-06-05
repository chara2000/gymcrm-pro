export type PlanStatus = 'activo' | 'inactivo';

export interface MembershipPlan {
  id: string;
  gimnasio_id: string;
  nombre: string;
  descripcion?: string;
  precio: number;
  moneda: string;
  duracion_dias: number;
  max_clases?: number;
  esta_activo: boolean;
  color?: string;
  acceso_sedes: boolean;
  acceso_clases: boolean;
  acceso_piscina: boolean;
  creado_en: string;
  actualizado_en: string;
  deleted_at?: string;
}

export type CreatePlanDTO = Omit<MembershipPlan, 'id' | 'creado_en' | 'actualizado_en' | 'deleted_at'>;
export type UpdatePlanDTO = Partial<CreatePlanDTO>;
