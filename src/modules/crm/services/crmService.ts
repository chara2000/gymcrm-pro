import { crearClienteSupabase } from '@/lib/supabase/cliente';

export type LeadStatus = 'nuevo' | 'contactado' | 'visita_agendada' | 'visito' | 'convertido' | 'perdido';

export interface Lead {
  id: string;
  nombre_completo: string;
  email?: string;
  telefono: string;
  fuente: string;
  estado: LeadStatus;
  interesado_en?: string;
  notas?: string;
  ultimo_contacto?: string;
  creado_en: string;
}

export const crmService = {
  async getLeads(gimnasio_id: string) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .eq('gimnasio_id', gimnasio_id)
      .order('creado_en', { ascending: false });
    
    if (error) throw error;
    return data as Lead[];
  },

  async upsertLead(lead: Partial<Lead> & { gimnasio_id: string }) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('leads')
      .upsert(lead)
      .select()
      .single();
    
    if (error) throw error;
    return data as Lead;
  },

  async cambiarEstado(lead_id: string, nuevo_estado: LeadStatus) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('leads')
      .update({ 
        estado: nuevo_estado,
        ultimo_contacto: new Date().toISOString()
      })
      .eq('id', lead_id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async getConversionMetrics(gimnasio_id: string) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('leads')
      .select('estado, creado_en')
      .eq('gimnasio_id', gimnasio_id);
    
    if (error) throw error;
    
    const total = data.length;
    const convertidos = data.filter((l: any) => l.estado === 'convertido').length;
    const perdidos = data.filter((l: any) => l.estado === 'perdido').length;
    const activos = total - convertidos - perdidos;

    return {
      total,
      convertidos,
      perdidos,
      activos,
      tasaConversion: total > 0 ? (convertidos / total) * 100 : 0
    };
  }
};
