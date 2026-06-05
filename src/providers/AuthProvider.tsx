'use client';

import { useEffect } from 'react';
import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { useAuthStore, Perfil } from '@/store/useAuthStore';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setAuth, setLoading, logout } = useAuthStore();

  useEffect(() => {
    const supabase = crearClienteSupabase();

    async function cargarPerfil(userId: string) {
      const { data: perfil } = await supabase
        .from('perfiles')
        .select('id, nombre_completo, email, rol, gimnasio_id, url_avatar')
        .eq('id', userId)
        .single();
      return perfil as Perfil | null;
    }

    // Load initial session
    supabase.auth.getUser().then(async (response: any) => {
      const user = response?.data?.user;
      if (user) {
        const perfil = await cargarPerfil(user.id);
        setAuth(user, perfil);
      } else {
        setLoading(false);
      }
    });

    // Escuchar cambios de autenticación (login/logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event: any, session: any) => {
      if (event === 'SIGNED_OUT') {
        logout();
      } else if (session?.user) {
        const perfil = await cargarPerfil(session.user.id);
        setAuth(session.user, perfil);
      }
    });

    return () => subscription.unsubscribe();
  }, [setAuth, setLoading, logout]);

  return <>{children}</>;
}
