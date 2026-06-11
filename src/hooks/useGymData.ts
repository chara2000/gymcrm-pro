'use client'

/**
 * 🚀 Hooks de datos con caché optimizado
 *
 * Estos hooks son el punto de entrada único para los datos que se
 * repiten en múltiples páginas y modales. React Query garantiza que
 * solo se haga UNA llamada a la DB por sesión (hasta que vence el staleTime).
 *
 * TTLs configurados según frecuencia de cambio:
 *  - gym config   → 10 min (cambia solo cuando admin edita configuración)
 *  - planes       → 10 min (catálogo estable)
 *  - trainers     → 5 min  (lista relativamente estable)
 *  - tipos_clase  → 15 min (catálogo muy estable)
 */

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { settingsService } from '@/modules/settings/services/settingsService'

const supabase = crearClienteSupabase()

// ─────────────────────────────────────────────────────────────────────────────
// 🏋️ Gimnasio / Configuración
// ─────────────────────────────────────────────────────────────────────────────
export function useGym(gimnasioId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.gym.byId(gimnasioId ?? ''),
    queryFn: () => settingsService.getGym(gimnasioId!),
    enabled: !!gimnasioId,
    staleTime: 1000 * 60 * 10,  // 10 minutos
    gcTime: 1000 * 60 * 30,     // 30 minutos en memoria
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// 📋 Planes de membresía
// ─────────────────────────────────────────────────────────────────────────────
export function usePlanes(gimnasioId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.planes.byGym(gimnasioId ?? ''),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('planes')
        .select('*')
        .eq('gimnasio_id', gimnasioId!)
        .eq('esta_activo', true)
        .is('deleted_at', null)
        .order('orden', { ascending: true })

      if (error) throw error
      return (data || []).map((p: Record<string, unknown>) => ({
        ...p,
        precio: parseFloat(p.precio as string) || 0,
        duracion_dias: parseInt(p.duracion_dias as string) || 0,
      }))
    },
    enabled: !!gimnasioId,
    staleTime: 1000 * 60 * 10,  // 10 minutos
    gcTime: 1000 * 60 * 30,
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// 👨‍🏫 Entrenadores
// ─────────────────────────────────────────────────────────────────────────────
export function useTrainers(gimnasioId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.trainers.byGym(gimnasioId ?? ''),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('trainers')
        .select('id, perfil_id, gimnasio_id, especialidad, perfil:perfiles(nombre_completo, url_avatar, email, telefono, esta_activo)')
        .eq('gimnasio_id', gimnasioId!)
        .is('deleted_at', null)

      if (error) throw error
      return data || []
    },
    enabled: !!gimnasioId,
    staleTime: 1000 * 60 * 5,   // 5 minutos
    gcTime: 1000 * 60 * 20,
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// 🎯 Tipos de clase
// ─────────────────────────────────────────────────────────────────────────────
export function useTiposClase(gimnasioId?: string | null) {
  return useQuery({
    queryKey: gimnasioId
      ? queryKeys.tiposClase.byGym(gimnasioId)
      : queryKeys.tiposClase.activos(),
    queryFn: async () => {
      let query = supabase
        .from('tipos_clase')
        .select('*')
        .eq('esta_activo', true)
        .order('nombre', { ascending: true })

      if (gimnasioId) {
        query = query.eq('gimnasio_id', gimnasioId)
      }

      const { data, error } = await query
      if (error) throw error
      return data || []
    },
    staleTime: 1000 * 60 * 15,  // 15 minutos (catálogo muy estable)
    gcTime: 1000 * 60 * 60,     // 1 hora en memoria
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// 🔄 Hook utilitario: invalidar datos tras mutaciones
// ─────────────────────────────────────────────────────────────────────────────
export function useInvalidateGymData() {
  const queryClient = useQueryClient()

  return {
    invalidarPlanes: (gimnasioId: string) =>
      queryClient.invalidateQueries({ queryKey: queryKeys.planes.byGym(gimnasioId) }),

    invalidarTrainers: (gimnasioId: string) =>
      queryClient.invalidateQueries({ queryKey: queryKeys.trainers.byGym(gimnasioId) }),

    invalidarGym: (gimnasioId: string) =>
      queryClient.invalidateQueries({ queryKey: queryKeys.gym.byId(gimnasioId) }),

    invalidarTiposClase: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.tiposClase.all }),

    invalidarReportes: (gimnasioId: string) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reportes.financieros(gimnasioId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.reportes.kpis(gimnasioId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.reportes.ingresosMes(gimnasioId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.facturas.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.facturas.metricas })
    },

    invalidarMiembros: (gimnasioId: string) =>
      queryClient.invalidateQueries({ queryKey: queryKeys.miembros.byGym(gimnasioId) }),
  }
}
