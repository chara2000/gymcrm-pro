export interface Notification {
  id: string;
  usuario_id: string;
  titulo: string;
  cuerpo?: string;
  tipo: string;
  leida: boolean;
  url_accion?: string;
  creado_en: string;
  prioridad?: string;
}

export type CreateNotificationDTO = Omit<Notification, 'id' | 'creado_en' | 'leida'>;
