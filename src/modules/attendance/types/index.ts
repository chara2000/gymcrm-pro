import { MiembroCompleto } from '@/lib/tipos';

export type AttendanceMethod = 'qr' | 'biometric' | 'fingerprint' | 'facial' | 'manual';

export interface Attendance {
  id: string;
  miembro_id: string;
  gimnasio_id: string;
  entrada: string;
  salida?: string;
  metodo: AttendanceMethod;
  registrado_por?: string;
  creado_en: string;
}

export interface AttendanceWithMember extends Attendance {
  miembro: {
    nombres: string;
    apellidos: string;
    url_avatar?: string;
    codigo_miembro?: string;
    estado: string;
    membresias: any[];
  };
}

export interface AttendanceStats {
  totalHoy: number;
  activosAhora: number;
  promedioPermanencia: number;
  horaPico: string;
  comparativoAyer: number;
  visitantesRecurrentes: number;
  tendenciaRecurrentes: string;
  tendenciaPermanencia: string;
}
