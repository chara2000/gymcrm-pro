import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { CashRegisterSession, OpenCashRegisterDTO, CloseCashRegisterDTO, CashMovement } from '../types';

const supabase = crearClienteSupabase();

export const cashRegisterService = {
  async getActiveSession(gimnasio_id: string): Promise<CashRegisterSession | null> {
    const { data, error } = await supabase
      .from('cajas')
      .select('*')
      .eq('gimnasio_id', gimnasio_id)
      .eq('estado', 'abierta')
      .is('deleted_at', null)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async open(dto: OpenCashRegisterDTO): Promise<CashRegisterSession> {
    const { data, error } = await supabase
      .from('cajas')
      .insert(dto)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async close(id: string, dto: CloseCashRegisterDTO): Promise<CashRegisterSession> {
    const { data, error } = await supabase
      .from('cajas')
      .update({
        ...dto,
        estado: 'cerrada',
        fecha_cierre: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async addMovement(movement: Omit<CashMovement, 'id' | 'creado_en'>): Promise<CashMovement> {
    const { data, error } = await supabase
      .from('movimientos_caja')
      .insert(movement)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getMovements(caja_id: string): Promise<CashMovement[]> {
    const { data, error } = await supabase
      .from('movimientos_caja')
      .select('*')
      .eq('caja_id', caja_id)
      .order('creado_en', { ascending: false });

    if (error) throw error;
    return data || [];
  }
};
