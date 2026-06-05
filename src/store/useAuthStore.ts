import { create } from 'zustand'
import { User } from '@supabase/supabase-js'

export type RolUsuario = 'super_admin' | 'admin' | 'entrenador' | 'recepcionista' | 'miembro'

export interface Perfil {
  id: string
  nombre_completo: string
  email: string
  rol: RolUsuario
  gimnasio_id: string | null
  url_avatar: string | null
}

interface AuthState {
  user: User | null
  perfil: Perfil | null
  cargando: boolean
  
  // Acciones
  setAuth: (user: User | null, perfil: Perfil | null) => void
  setLoading: (loading: boolean) => void
  logout: () => void
  
  // Helpers de permisos
  esAdmin: () => boolean
  esEntrenador: () => boolean
  esRecepcionista: () => boolean
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  perfil: null,
  cargando: true,

  setAuth: (user, perfil) => set({ user, perfil, cargando: false }),
  setLoading: (cargando) => set({ cargando }),
  logout: () => set({ user: null, perfil: null, cargando: false }),

  esAdmin: () => ['admin', 'super_admin'].includes(get().perfil?.rol ?? ''),
  esEntrenador: () => get().perfil?.rol === 'entrenador',
  esRecepcionista: () => get().perfil?.rol === 'recepcionista',
}))

