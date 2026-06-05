'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Users, Shield, RefreshCw, UserPlus } from 'lucide-react'
import { PremiumCard } from '@/components/shared/PremiumCard'
import { SEO } from '@/components/shared/SEO'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/useAuthStore'
import { profileService } from '@/modules/profiles/services/profileService'
import type { Perfil } from '@/lib/tipos'

const ROLE_LABEL: Record<string, string> = {
  super_admin: 'Super Admin',
  admin: 'Administrador',
  entrenador: 'Entrenador',
  recepcionista: 'Recepcionista',
  miembro: 'Cliente',
}

export default function PaginaPerfiles() {
  return (
    <Suspense fallback={null}>
      <PaginaPerfilesInner />
    </Suspense>
  )
}

function PaginaPerfilesInner() {
  const searchParams = useSearchParams()
  const gimnasio_id = useAuthStore((state) => state.perfil?.gimnasio_id ?? '')
  const rol = searchParams.get('rol') ?? 'todos'

  const { data: perfiles = [], isLoading, refetch } = useQuery({
    queryKey: ['perfiles', gimnasio_id, rol],
    queryFn: () => profileService.getByGym(gimnasio_id, { rol }),
    enabled: !!gimnasio_id,
    staleTime: 20_000,
  })

  const headerLabel = rol === 'todos' ? 'Perfiles de usuario' : `Perfiles · ${ROLE_LABEL[rol] ?? rol}`
  const subtitle = rol === 'todos' ? 'Listado de perfiles activos en el gimnasio' : `Mostrando perfiles con rol ${ROLE_LABEL[rol] ?? rol}`

  return (
    <div className="space-y-10 max-w-6xl mx-auto pb-24">
      <SEO title="Perfiles — GymCRM Pro" description="Gestión de perfiles por rol" />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20">
              <Users size={24} className="text-brand-primario" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">Gestión de cuentas</p>
              <h1 className="text-5xl font-black uppercase tracking-tighter text-white">{headerLabel}</h1>
            </div>
          </div>
          <p className="text-[10px] uppercase text-white/40">{subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <Link href="/perfiles/nuevo" className="btn-zenith px-6 h-14 bg-brand-primario text-black flex items-center gap-2">
            <UserPlus size={16} /> NUEVO ROL
          </Link>
          <button
            type="button"
            onClick={() => refetch()}
            className="h-14 px-6 rounded-xl border border-white/10 bg-white/5 text-[10px] font-black uppercase tracking-widest text-white/70 hover:text-white flex items-center gap-2"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} /> REFRESCAR
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {(['admin', 'recepcionista', 'entrenador', 'miembro', 'super_admin'] as const).map((rolId) => (
          <Link
            key={rolId}
            href={`/perfiles?rol=${rolId}`}
            className={cn(
              'p-6 rounded-3xl border border-white/10 bg-white/5 hover:bg-white/10 transition-all',
              rol === rolId && 'border-brand-primario/30 bg-brand-primario/10'
            )}
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-black/40 flex items-center justify-center border border-white/10">
                <Shield size={20} className="text-brand-primario" />
              </div>
              <div>
                <p className="text-sm font-black uppercase tracking-[0.3em] text-white/60">{ROLE_LABEL[rolId]}</p>
                <p className="text-xs uppercase text-white/30">{perfiles.filter((profile) => profile.rol === rolId).length} perfiles</p>
              </div>
            </div>
            <p className="text-[10px] uppercase text-white/40">Ver todos los usuarios con este rol</p>
          </Link>
        ))}
      </div>

      <PremiumCard className="p-8">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.35em] text-brand-primario">Resultados</p>
            <h2 className="text-xl font-black uppercase text-white">{perfiles.length} perfil(es) encontrados</h2>
          </div>
          <span className="text-[10px] font-black uppercase text-white/30">{rol === 'todos' ? 'Todos los roles' : ROLE_LABEL[rol] ?? rol}</span>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-24 rounded-3xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : perfiles.length === 0 ? (
          <div className="text-center py-16 text-[10px] uppercase text-white/30">
            No hay perfiles activos para este filtro.
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {perfiles.map((perfil) => (
              <div key={perfil.id} className="p-6 rounded-3xl bg-black/40 border border-white/5">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div>
                    <p className="text-lg font-black uppercase text-white">{perfil.nombre_completo}</p>
                    <p className="text-[10px] uppercase text-white/40 tracking-widest">{perfil.email}</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white/5 text-[10px] font-black uppercase text-white/60">
                    {ROLE_LABEL[perfil.rol] ?? perfil.rol}
                  </span>
                </div>
                <div className="space-y-2 text-[10px] text-white/40">
                  <p>Teléfono: {perfil.telefono ?? 'No asignado'}</p>
                  <p>Creado: {new Date(perfil.creado_en).toLocaleDateString('es-CO')}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </PremiumCard>
    </div>
  )
}
