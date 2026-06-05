import { crearClienteSupabase } from '@/lib/supabase/cliente'
import type { Perfil } from '@/lib/tipos'

const supabase = crearClienteSupabase()

export const profileService = {
  async getByGym(gimnasio_id: string, filtro?: { rol?: string }) {
    let query = supabase
      .from('perfiles')
      .select('*')
      .eq('gimnasio_id', gimnasio_id)
      .eq('esta_activo', true)

    if (filtro?.rol && filtro.rol !== 'todos') {
      query = query.eq('rol', filtro.rol)
    }

    const { data, error } = await query.order('creado_en', { ascending: false })
    if (error) throw error
    return (data ?? []) as Perfil[]
  },
}
