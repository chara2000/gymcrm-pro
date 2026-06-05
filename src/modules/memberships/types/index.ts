export type MembershipStatus = 'activo' | 'vencido' | 'cancelado' | 'congelado' | 'pendiente';
export type MembershipPaymentStatus = 'pendiente' | 'pagado' | 'completado';

export interface Membership {
  id: string;
  miembro_id: string;
  plan_id: string;
  gimnasio_id: string;
  estado: MembershipStatus;
  fecha_inicio: string;
  fecha_fin: string;
  precio_pagado: number;
  descuento_pct: number;
  dias_congelados: number;
  renovacion_automatica: boolean;
  estado_pago: MembershipPaymentStatus;
  creado_en: string;
  actualizado_en: string;
  deleted_at?: string;
}

export type CreateMembershipDTO = Omit<Membership, 'id' | 'creado_en' | 'actualizado_en' | 'deleted_at' | 'dias_congelados'>;
export interface UpdateMembershipDTO extends Partial<CreateMembershipDTO> {
  estado?: MembershipStatus;
  dias_congelados?: number;
}
