import { crearClienteSupabase } from '@/lib/supabase/cliente';

export type Rol = 'super_admin' | 'admin' | 'entrenador' | 'recepcionista' | 'miembro';

export interface Permiso {
  slug: string;
  modulo: string;
}

export const rbacService = {
  /**
   * Verifica si un usuario tiene un permiso específico
   */
  async hasPermission(usuarioId: string, permisoSlug: string): Promise<boolean> {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase.rpc('check_permission', {
      p_usuario_id: usuarioId,
      p_permiso_slug: permisoSlug
    });

    if (error) {
      console.error('Error verificando permiso:', error);
      return false;
    }

    return !!data;
  },

  /**
   * Obtiene todos los permisos de un rol específico
   */
  async getPermissionsByRole(rol: Rol): Promise<string[]> {
    const supabase = crearClienteSupabase();
    // Map DB role names to roles_permisos table values
    const rolQuery = rol === 'admin' || rol === 'super_admin' ? 'administrador' : rol;
    const { data, error } = await supabase
      .from('roles_permisos')
      .select('permisos(slug)')
      .eq('rol', rolQuery);

    if (error) return [];
    return data.map((p: any) => p.permisos?.slug).filter(Boolean);
  },

  /**
   * Mapa de rutas protegidas y permisos requeridos
   */
  routeConfig: {
    '/miembros': 'miembros:ver',
    '/pagos': 'pagos:ver',
    '/pagos/caja': 'caja:gestionar',
    '/inventario': 'inventario:gestionar',
    '/reportes': 'reportes:ver',
    '/configuracion': 'configuracion:editar',
    '/entrenamiento': 'entrenamiento:gestionar',
    '/clases': 'clases:gestionar',
  } as Record<string, string>
};
