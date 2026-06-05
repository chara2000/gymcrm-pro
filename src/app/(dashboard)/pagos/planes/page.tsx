'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Plus, Search, CreditCard, Sparkles, ChevronLeft, TrendingUp } from 'lucide-react'
import GlassCard from '@/components/shared/GlassCard'
import { PlanCard } from '@/modules/membership_plans/components/PlanCard'
import { planService } from '@/modules/membership_plans/services/planService'
import { MembershipPlan } from '@/modules/membership_plans/types'
import { useAuthStore } from '@/store/useAuthStore'
import { toast } from 'sonner'
import { SEO } from '@/components/shared/SEO'
import { ModalPlanForm } from '@/components/modals/ModalPlanForm'
import { ModalConfirmacionEliminar } from '@/components/modals/ModalConfirmacionEliminar'
import { formatearMoneda } from '@/lib/utils'

export default function PaginaPlanes() {
  const { perfil } = useAuthStore()
  const gimnasio_id = perfil?.gimnasio_id
  const [planes, setPlanes] = useState<MembershipPlan[]>([])
  const [cargando, setCargando] = useState(true)
  const [filtro, setFiltro] = useState('')
  const [stats, setStats] = useState({ planMasVendido: '—', ticketPromedio: 0, totalVentas: 0 })
  const [modalAbierto, setModalAbierto] = useState(false)
  const [planEditar, setPlanEditar] = useState<MembershipPlan | null>(null)
  const [planEliminar, setPlanEliminar] = useState<string | null>(null)

  const cargarPlanes = useCallback(async () => {
    if (!gimnasio_id) return
    setCargando(true)
    try {
      const [data, st] = await Promise.all([
        planService.getAllByGym(gimnasio_id),
        planService.getCommercialStats(gimnasio_id),
      ])
      setPlanes(data)
      setStats(st)
    } catch {
      toast.error('Error al cargar planes')
    } finally {
      setCargando(false)
    }
  }, [gimnasio_id])

  useEffect(() => {
    cargarPlanes()
  }, [cargarPlanes])

  const filtered = planes.filter((p) => p.nombre.toLowerCase().includes(filtro.toLowerCase()))

  const abrirCrear = () => {
    setPlanEditar(null)
    setModalAbierto(true)
  }

  const abrirEditar = (plan: MembershipPlan) => {
    setPlanEditar(plan)
    setModalAbierto(true)
  }

  const confirmarEliminar = async () => {
    if (!planEliminar) return
    try {
      await planService.softDelete(planEliminar)
      toast.success('Plan desactivado')
      cargarPlanes()
    } catch {
      toast.error('No se pudo eliminar el plan')
    } finally {
      setPlanEliminar(null)
    }
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-20">
      <SEO title="Planes de Membresía" description="Configuración de planes comerciales" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <Link
            href="/pagos"
            className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/30 hover:text-white mb-3"
          >
            <ChevronLeft size={14} /> Volver a pagos
          </Link>
          <h1 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-white">
            Planes <span className="text-brand-primario">Comerciales</span>
          </h1>
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/30 mt-1">
            {planes.length} planes activos en tu gimnasio
          </p>
        </div>
        <button
          type="button"
          onClick={abrirCrear}
          className="h-12 px-6 rounded-xl bg-brand-primario text-black text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] transition-transform flex items-center gap-2"
        >
          <Plus size={18} /> Crear plan
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <GlassCard className="lg:col-span-1 p-6 bg-gradient-to-br from-brand-primario/10 to-transparent">
          <div className="flex items-center gap-3 mb-6">
            <Sparkles className="text-brand-primario" size={22} />
            <h3 className="font-black italic uppercase text-white">Métricas reales</h3>
          </div>
          <p className="text-[10px] text-white/40 uppercase tracking-widest leading-relaxed mb-6">
            Basado en pagos completados de tu gimnasio en Supabase.
          </p>
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-[9px] font-black uppercase text-white/30 mb-1">Plan más vendido</p>
              <p className="text-sm font-bold uppercase text-white">{stats.planMasVendido}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-[9px] font-black uppercase text-white/30 mb-1 flex items-center gap-1">
                <TrendingUp size={10} /> Ticket promedio
              </p>
              <p className="text-sm font-bold text-brand-primario">{formatearMoneda(stats.ticketPromedio)}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-[9px] font-black uppercase text-white/30 mb-1">Ventas registradas</p>
              <p className="text-sm font-bold uppercase text-white">{stats.totalVentas}</p>
            </div>
          </div>
        </GlassCard>

        <div className="lg:col-span-2 space-y-5">
          <div className="rounded-[24px] border border-white/[0.06] bg-white/[0.02] p-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/25" size={18} />
              <input
                placeholder="Buscar plan por nombre..."
                className="w-full h-12 pl-12 pr-4 rounded-2xl bg-black/30 border border-white/10 text-white text-xs font-bold tracking-wide placeholder:text-white/20 focus:border-brand-primario/40 outline-none"
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {cargando ? (
              Array(4)
                .fill(0)
                .map((_, i) => <div key={i} className="h-[280px] rounded-[28px] bg-white/5 animate-pulse" />)
            ) : (
              filtered.map((plan, i) => (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                >
                  <PlanCard plan={plan} onEdit={abrirEditar} onDelete={setPlanEliminar} />
                </motion.div>
              ))
            )}
          </div>

          {!cargando && filtered.length === 0 && (
            <div className="text-center py-16 opacity-30">
              <CreditCard size={56} className="mx-auto mb-4" />
              <p className="text-sm font-black uppercase tracking-widest">No hay planes</p>
              <button
                type="button"
                onClick={abrirCrear}
                className="mt-4 h-10 px-5 rounded-xl bg-brand-primario/10 text-brand-primario text-[10px] font-black uppercase border border-brand-primario/25"
              >
                Crear primer plan
              </button>
            </div>
          )}
        </div>
      </div>

      {gimnasio_id && (
        <ModalPlanForm
          abierto={modalAbierto}
          onCerrar={() => setModalAbierto(false)}
          gimnasioId={gimnasio_id}
          plan={planEditar}
          onExito={cargarPlanes}
        />
      )}

      <ModalConfirmacionEliminar
        isOpen={!!planEliminar}
        onClose={() => setPlanEliminar(null)}
        titulo="Desactivar plan"
        mensaje="¿Desactivar este plan? No se mostrará al registrar nuevos pagos."
        onConfirm={confirmarEliminar}
        botonConfirmarText="Desactivar"
      />
    </div>
  )
}
