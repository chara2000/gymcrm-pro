'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowDownRight,
  FileText,
  DollarSign,
  Calculator,
  TrendingUp,
  ShoppingCart,
} from 'lucide-react'
import { useAuthStore } from '@/store/useAuthStore'
import { SEO } from '@/components/shared/SEO'
import { CashSessionManager } from '@/modules/finance/components/CashSessionManager'
import { ExpenseModal } from '@/modules/finance/components/ExpenseModal'
import GlassCard from '@/components/shared/GlassCard'
import { useResumenFinanciero } from '@/hooks/useFinance'
import { formatearMoneda } from '@/lib/utils'
import { financeService } from '@/modules/finance/services/financeService'
import { toast } from 'sonner'

export default function PaginaCaja() {
  const { perfil } = useAuthStore()
  const gimnasioId = perfil?.gimnasio_id || ''
  const [showExpenseModal, setShowExpenseModal] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [cajaActivaId, setCajaActivaId] = useState<string | undefined>()
  const [solicitarApertura, setSolicitarApertura] = useState(false)

  const { data: resumen, isLoading: cargandoResumen } = useResumenFinanciero(gimnasioId)

  function abrirModalGasto() {
    if (!cajaActivaId) {
      toast.error('Caja cerrada', {
        description:
          'Debes realizar la apertura de caja antes de registrar un egreso. Los gastos se vinculan al turno activo.',
        duration: 6000,
      })
      setSolicitarApertura(true)
      return
    }
    setShowExpenseModal(true)
  }

  async function exportarMovimientos() {
    if (!cajaActivaId) {
      toast.error('Abre una caja para exportar movimientos de la sesión')
      return
    }
    try {
      const movs = await financeService.getMovimientosCaja(cajaActivaId)
      const filas = [
        ['Fecha', 'Tipo', 'Concepto', 'Monto', 'Método'].join(','),
        ...movs.map((m: { creado_en: string; tipo: string; concepto: string; monto: number; metodo_pago: string }) =>
          [
            new Date(m.creado_en).toISOString(),
            m.tipo,
            `"${String(m.concepto).replace(/"/g, '""')}"`,
            m.monto,
            m.metodo_pago,
          ].join(',')
        ),
      ]
      const blob = new Blob([filas.join('\n')], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `movimientos-caja-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Movimientos exportados')
    } catch {
      toast.error('No se pudo exportar el reporte')
    }
  }

  return (
    <div className="space-y-8 pb-24">
      <SEO title="Caja y Finanzas | GymCRM Pro" description="Gestión de flujo de caja, ingresos y egresos" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-5xl font-black italic uppercase tracking-tighter text-white">
            Caja <span className="text-brand-primario">Hub</span>
          </h1>
          <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/30 mt-1">
            Sesiones, movimientos y control de liquidez
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={abrirModalGasto}
            className="px-6 py-3 rounded-xl bg-peligro/10 text-peligro border border-peligro/20 text-[10px] font-black uppercase tracking-widest hover:bg-peligro hover:text-white transition-all flex items-center gap-3"
          >
            <ArrowDownRight size={16} /> Registrar gasto
          </button>
          <button
            type="button"
            onClick={exportarMovimientos}
            className="px-6 py-3 rounded-xl bg-white/5 text-white border border-white/10 text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all flex items-center gap-3"
          >
            <FileText size={16} /> Exportar CSV
          </button>
          <Link
            href="/inventario/pos"
            className="px-6 py-3 rounded-xl bg-brand-terciario/10 text-brand-terciario border border-brand-terciario/20 text-[10px] font-black uppercase tracking-widest hover:bg-brand-terciario hover:text-black transition-all flex items-center gap-3"
          >
            <ShoppingCart size={16} /> Terminal POS
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        <CashSessionManager
          key={refreshKey}
          onCajaChange={(caja) => setCajaActivaId(caja?.id)}
          abrirModalApertura={solicitarApertura}
          onAbrirModalAperturaHandled={() => setSolicitarApertura(false)}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <GlassCard className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-10 h-10 rounded-xl bg-brand-primario/10 text-brand-primario flex items-center justify-center border border-brand-primario/20">
                <TrendingUp size={20} />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase text-white/40">Ingresos del mes</p>
                <p className="text-lg font-black italic uppercase text-white">
                  {cargandoResumen ? '—' : formatearMoneda(resumen?.ingresosMes ?? 0)}
                </p>
              </div>
            </div>
            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-brand-primario h-full transition-all"
                style={{ width: `${resumen?.progresoMeta ?? 0}%` }}
              />
            </div>
            <p className="text-[9px] font-bold text-white/30 mt-2">
              {resumen?.progresoMeta ?? 0}% vs meta estimada
            </p>
          </GlassCard>

          <GlassCard className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-10 h-10 rounded-xl bg-exito/10 text-exito flex items-center justify-center border border-exito/20">
                <DollarSign size={20} />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase text-white/40">Ticket promedio</p>
                <p className="text-lg font-black italic uppercase text-white">
                  {cargandoResumen ? '—' : formatearMoneda(resumen?.ticketPromedio ?? 0)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[9px] font-bold text-exito">
              <TrendingUp size={12} />
              {(resumen?.tendencia ?? 0) >= 0 ? '+' : ''}
              {resumen?.tendencia ?? 0}% vs mes anterior
            </div>
            <p className="text-[9px] text-white/25 mt-1">
              {resumen?.transacciones ?? 0} transacciones este mes
            </p>
          </GlassCard>

          <GlassCard className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-10 h-10 rounded-xl bg-info/10 text-info flex items-center justify-center border border-info/20">
                <Calculator size={20} />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase text-white/40">Efectivo vs digital</p>
                <p className="text-lg font-black italic uppercase text-white">
                  {cargandoResumen
                    ? '—'
                    : `${resumen?.pctEfectivo ?? 0}% / ${resumen?.pctDigital ?? 0}%`}
                </p>
              </div>
            </div>
            <div className="flex gap-1 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-brand-terciario transition-all"
                style={{ width: `${resumen?.pctEfectivo ?? 0}%` }}
              />
              <div
                className="bg-info transition-all"
                style={{ width: `${resumen?.pctDigital ?? 0}%` }}
              />
            </div>
          </GlassCard>
        </div>
      </div>

      <ExpenseModal
        isOpen={showExpenseModal}
        onClose={() => setShowExpenseModal(false)}
        cajaId={cajaActivaId}
        onSuccess={() => setRefreshKey((prev) => prev + 1)}
        onSolicitarApertura={() => {
          setShowExpenseModal(false)
          setSolicitarApertura(true)
        }}
      />
    </div>
  )
}
