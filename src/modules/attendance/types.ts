// src/modules/attendance/types.ts
export interface AttendanceStats {
  totalHoy: number;
  activosAhora: number;
  promedioPermanencia: number; // minutes
  horaPico: string; // e.g. "14:00 PM"
  comparativoAyer: number; // percentage change
  visitantesRecurrentes: number; // percentage
  tendenciaRecurrentes: string; // e.g. "+12%"
  tendenciaPermanencia: string; // e.g. "Estable"
}
