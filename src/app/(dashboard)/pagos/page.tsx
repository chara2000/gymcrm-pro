'use client'

import { Suspense, useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  DollarSign, Download, Plus, TrendingUp, TrendingDown, Clock,
  Wallet, RefreshCw, LayoutGrid,
} from 'lucide-react'
import { paymentService } from '@/modules/payments/services/paymentService'
import { ModalNuevoPago } from '@/components/modals/ModalNuevoPago'
import { ModalFiltrosPagos } from '@/components/modals/ModalFiltrosPagos'
import { ReceiptModal } from '@/modules/payments/components/ReceiptModal'
import { PagosToolbar } from '@/components/payments/PagosToolbar'
import { PagosTabla } from '@/components/payments/PagosTabla'
import { cn, formatearMoneda } from '@/lib/utils'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import GlassCard from '@/components/shared/GlassCard'
import { SEO } from '@/components/shared/SEO'
import { useAuthStore } from '@/store/useAuthStore'

const POR_PAGINA = 10

function exportarCSV(pagos: any[]) {
  const headers = ['Factura', 'Miembro', 'Plan', 'Monto', 'Metodo', 'Estado', 'Fecha']
  const filas = pagos.map((p) => [
    p.numero_factura || '',
    p.miembro?.perfiles?.nombre_completo || '',
    p.membresia?.planes?.nombre || '',
    String(p.monto),
    p.metodo || '',
    p.estado || '',
    p.creado_en ? format(new Date(p.creado_en), 'yyyy-MM-dd HH:mm') : '',
  ])
  const csv = [headers, ...filas].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `pagos-${format(new Date(), 'yyyy-MM-dd')}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function PaginaPagos() {
  return (
    <Suspense fallback={null}>
      <PaginaPagosInner />
    </Suspense>
  )
}

function PaginaPagosInner() {
  const { perfil } = useAuthStore()
  const gimnasioId = perfil?.gimnasio_id
  const searchParams = useSearchParams()

  const [pagos, setPagos] = useState<any[]>([])
  const [metricas, setMetricas] = useState({
    ingresosMes: 0,
    tendencia: 0,
    pendientesCount: 0,
    totalHistorico: 0,
  })
  const [cargando, setCargando] = useState(true)
  const [modalPago, setModalPago] = useState(false)
  const [pagoCobrarId, setPagoCobrarId] = useState<string | null>(null)
  const [membresiaCobrarId, setMembresiaCobrarId] = useState<string | null>(null)
  const [modalFiltros, setModalFiltros] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [filtros, setFiltros] = useState({
    estado: 'todos',
    metodo: 'todos',
    fechaDesde: '',
    fechaHasta: '',
  })
  const [pagina, setPagina] = useState(1)
  const [total, setTotal] = useState(0)
  const [pagoSeleccionado, setPagoSeleccionado] = useState<any>(null)
  const [modalRecibo, setModalRecibo] = useState(false)

  const filtrosAvanzadosActivos = useMemo(() => {
    let n = 0
    if (filtros.metodo !== 'todos') n++
    if (filtros.fechaDesde) n++
    if (filtros.fechaHasta) n++
    return n
  }, [filtros])

  const cargar = useCallback(async () => {
    if (!gimnasioId) {
      setCargando(false)
      return
    }
    setCargando(true)
    try {
      const [res, met] = await Promise.all([
        paymentService.getAll({
          ...filtros,
          busqueda,
          pagina,
          por_pagina: POR_PAGINA,
          gimnasio_id: gimnasioId,
        }),
        paymentService.getMetricas(gimnasioId),
      ])
      setPagos(res.data)
      setTotal(res.count)
      setMetricas(met)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error al cargar pagos')
    } finally {
      setCargando(false)
    }
  }, [filtros, busqueda, pagina, gimnasioId])

  useEffect(() => {
    const t = setTimeout(cargar, busqueda ? 350 : 0)
    return () => clearTimeout(t)
  }, [cargar, busqueda])

  useEffect(() => {
    const cobrarId = searchParams.get('cobrar')
    const cobrarMembresiaId = searchParams.get('cobrarMembresia')
    if (cobrarId) {
      setPagoCobrarId(cobrarId)
      setMembresiaCobrarId(null)
      setFiltros((f) => ({ ...f, estado: 'pendiente' }))
      setModalPago(true)
      toast.info('Confirma el cobro para quitar al miembro de mora')
    } else if (cobrarMembresiaId) {
      setMembresiaCobrarId(cobrarMembresiaId)
      setPagoCobrarId(null)
      setModalPago(true)
      toast.info('Confirma la renovación para saldar la mora')
    }
  }, [searchParams])

  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA))

  const handleExportar = () => {
    if (pagos.length === 0) {
      toast.info('No hay datos para exportar en esta página')
      return
    }
    exportarCSV(pagos)
    toast.success('CSV exportado')
  }

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto pb-24">
      <SEO title="Pagos y Membresías | GymCRM Pro" description="Control de ingresos y membresías." />

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-2xl bg-brand-terciario/10 border border-brand-terciario/20 flex items-center justify-center text-brand-terciario">
              <DollarSign size={20} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">Finanzas</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter leading-none text-white">
            Pagos y <span className="text-brand-terciario">Membresías</span>
          </h1>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/30 mt-2">
            {total.toLocaleString('es-CO')} transacciones · datos en tiempo real
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/pagos/planes"
            className="h-11 px-5 rounded-xl border border-white/10 bg-white/5 text-[10px] font-black uppercase tracking-widest text-white/70 hover:text-white hover:bg-white/10 flex items-center gap-2 transition-all"
          >
            <LayoutGrid size={16} /> Planes
          </Link>
          <Link
            href="/pagos/caja"
            className="h-11 px-5 rounded-xl border border-white/10 bg-white/5 text-[10px] font-black uppercase tracking-widest text-white/70 hover:text-white flex items-center gap-2"
          >
            <Wallet size={16} /> Caja
          </Link>
          <button
            type="button"
            onClick={cargar}
            className="w-11 h-11 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center hover:bg-white/10"
            title="Refrescar"
          >
            <RefreshCw size={16} className={cargando ? 'animate-spin opacity-50' : ''} />
          </button>
          <button
            type="button"
            onClick={handleExportar}
            className="h-11 px-5 rounded-xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/70 hover:text-white flex items-center gap-2"
          >
            <Download size={16} /> Exportar
          </button>
          <button
            type="button"
            onClick={() => setModalPago(true)}
            className="h-12 px-6 rounded-xl bg-brand-primario text-black text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] transition-transform flex items-center gap-2 shadow-[0_0_24px_rgba(193,244,41,0.25)]"
          >
            <Plus size={16} /> Registrar pago
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {[
          { label: 'Ingresos del mes', value: formatearMoneda(metricas.ingresosMes), trend: metricas.tendencia, icon: DollarSign, accent: 'var(--brand-terciario)' },
          { label: 'Histórico total', value: formatearMoneda(metricas.totalHistorico), trend: null, icon: TrendingUp, accent: 'var(--brand-primario)' },
          { label: 'Pendientes', value: String(metricas.pendientesCount), trend: null, icon: Clock, accent: 'var(--advertencia)' },
          {
            label: 'Crecimiento M/M',
            value: `${metricas.tendencia > 0 ? '+' : ''}${metricas.tendencia}%`,
            trend: metricas.tendencia,
            icon: metricas.tendencia >= 0 ? TrendingUp : TrendingDown,
            accent: metricas.tendencia >= 0 ? 'var(--exito)' : 'var(--peligro)',
          },
        ].map((k) => (
          <GlassCard key={k.label} className="p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-black uppercase tracking-widest text-white/30">{k.label}</span>
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${k.accent}18`, color: k.accent }}>
                <k.icon size={16} />
              </div>
            </div>
            <p className="text-2xl font-black italic tracking-tighter" style={{ color: k.accent }}>
              {k.value}
            </p>
            {k.trend !== null && (
              <p className="text-[8px] font-black uppercase" style={{ color: k.trend >= 0 ? 'var(--exito)' : 'var(--peligro)' }}>
                {k.trend >= 0 ? '▲' : '▼'} {Math.abs(k.trend)}% vs mes anterior
              </p>
            )}
          </GlassCard>
        ))}
      </div>

      <PagosToolbar
        busqueda={busqueda}
        onBusqueda={(v) => {
          setBusqueda(v)
          setPagina(1)
        }}
        estado={filtros.estado}
        onEstado={(e) => {
          setFiltros((f) => ({ ...f, estado: e }))
          setPagina(1)
        }}
        onFiltrosAvanzados={() => setModalFiltros(true)}
        filtrosActivos={filtrosAvanzadosActivos}
      />

      <PagosTabla
        pagos={pagos}
        total={total}
        cargando={cargando}
        onNuevoPago={() => setModalPago(true)}
        onVerRecibo={(pago) => {
          setPagoSeleccionado(pago)
          setModalRecibo(true)
        }}
      />

      {!cargando && totalPaginas > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={pagina === 1}
            onClick={() => setPagina((p) => p - 1)}
            className="w-10 h-10 rounded-xl bg-white/5 border border-white/5 disabled:opacity-20"
          >
            ←
          </button>
          {Array.from({ length: Math.min(totalPaginas, 7) }, (_, i) => {
            const start = Math.max(1, Math.min(pagina - 3, totalPaginas - 6))
            return start + i
          })
            .filter((p) => p >= 1 && p <= totalPaginas)
            .map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPagina(p)}
                className={cn(
                  'w-9 h-9 rounded-xl text-[10px] font-black',
                  pagina === p ? 'bg-brand-primario text-black' : 'bg-white/5 text-white/40'
                )}
              >
                {p}
              </button>
            ))}
          <button
            type="button"
            disabled={pagina >= totalPaginas}
            onClick={() => setPagina((p) => p + 1)}
            className="w-10 h-10 rounded-xl bg-white/5 border border-white/5 disabled:opacity-20"
          >
            →
          </button>
        </div>
      )}

      <ModalNuevoPago
        abierto={modalPago}
        onCerrar={() => {
          setModalPago(false)
          setPagoCobrarId(null)
          setMembresiaCobrarId(null)
        }}
        onExito={cargar}
        pagoPendienteId={pagoCobrarId}
        membresiaMoraId={membresiaCobrarId}
      />
      <ModalFiltrosPagos
        abierto={modalFiltros}
        onCerrar={() => setModalFiltros(false)}
        valoresIniciales={filtros}
        onAplicar={(f) => {
          setFiltros(f)
          setPagina(1)
        }}
      />
      <ReceiptModal isOpen={modalRecibo} onClose={() => setModalRecibo(false)} pago={pagoSeleccionado} />
    </div>
  )
}
