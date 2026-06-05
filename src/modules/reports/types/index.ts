export interface ReportMetadata {
  id: string;
  gimnasio_id: string;
  tipo: 'financiero' | 'asistencia' | 'membresias';
  parametros: Record<string, unknown>;
  resultado_url?: string;
  creado_por: string;
  creado_en: string;
}

export type CreateReportDTO = Omit<ReportMetadata, 'id' | 'creado_en'>;
