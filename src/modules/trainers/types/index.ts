export interface Trainer {
  id: string;
  perfil_id: string;
  especialidad?: string;
  certificaciones: string[];
  bio?: string;
  creado_en: string;
  actualizado_en: string;
  deleted_at?: string;
  // Perfil data joined
  esta_activo: boolean;
  perfil?: {
    nombre_completo: string;
    url_avatar?: string;
    email: string;
    telefono?: string;
    esta_activo?: boolean;
  };
}

export interface CreateTrainerDTO {
  perfil_id: string;
  especialidad?: string;
  certificaciones: string[];
  bio?: string;
}
