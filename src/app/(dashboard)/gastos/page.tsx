'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import {
  TrendingDown,
  Plus,
  Download,
  RefreshCw,
  Wallet,
  ArrowDownRight,
} from 'lucide-react'
import GlassCard from '@/components/shared/GlassCard'
import { SEO } from '@/components/shared/SEO'
import { GastosToolbar } from '@/components/expenses/GastosToolbar'
import { GastosTabla } from '@/components/expenses/GastosTabla'
import { ModalFiltrosGastos } from '@/components/modals/ModalFiltrosGastos'
import { ModalDetalleGasto } from '@/components/modals/ModalDetalleGasto'
import { ExpenseModal } from '@/modules/finance/components/ExpenseModal'
import { expenseService } from '@/modules/expenses/services/expenseService'
import { useCajaActiva } from '@/hooks/useFinance'
import { etiquetaCategoria } from '@/modules/expenses/constants'
import type { Expense, GastosMetricas } from '@/modules/expenses/types'
import { useAuthStore } from '@/store/useAuthStore'
import { cn, formatearMoneda } from '@/lib/utils'
import { toast } from 'sonner'
import { format } from 'date-fns'

const POR_PAGINA = 10

const KPI_BORDES = ['border-peligro', 'border-brand-terciario', 'border-info'] as const

function exportarCSV(gastos: Expense[]) {
  const headers = ['Fecha', 'Categoria', 'Concepto', 'Metodo', 'Monto']
  const filas = gastos.map((g) => [
    g.fecha || '',
    etiquetaCategoria(g.categoria),
    g.descripcion || '',
    g.metodo_pago || '',
    String(g.monto),
  ])
  const csv = [headers, ...filas]
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\n')
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `egresos-${format(new Date(), 'yyyy-MM-dd')}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function PaginaGastos() {
  const { perfil } = useAuthStore()
  const gimnasioId = perfil?.gimnasio_id

  const [gastos, setGastos] = useState<Expense[]>([])
  const [metricas, setMetricas] = useState<GastosMetricas | null>(null)
  const [cargando, setCargando] = useState(true)
  const [exportando, setExportando] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(1)
  const [total, setTotal] = useState(0)
  const [filtros, setFiltros] = useState({
    categoria: 'todos',
    metodo: 'todos',
    fechaDesde: '',
    fechaHasta: '',
  })
  const [modalGasto, setModalGasto] = useState(false)
  const [modalFiltros, setModalFiltros] = useState(false)
  const [modalDetalle, setModalDetalle] = useState(false)
  const [gastoSeleccionado, setGastoSeleccionado] = useState<Expense | null>(null)
  const [solicitarApertura, setSolicitarApertura] = useState(false)

  const { data: cajaActiva, refetch: refetchCaja } = useCajaActiva(gimnasioId || '')
  const cajaActivaId = cajaActiva?.id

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
        expenseService.getAll({
          gimnasio_id: gimnasioId,
          busqueda,
          categoria: filtros.categoria,
          metodo: filtros.metodo,
          fechaDesde: filtros.fechaDesde,
          fechaHasta: filtros.fechaHasta,
          pagina,
          por_pagina: POR_PAGINA,
        }),
        expenseService.getMetricas(gimnasioId),
      ])
      setGastos(res.data)
      setTotal(res.count)
      setMetricas(met)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error al cargar egresos')
    } finally {
      setCargando(false)
    }
  }, [gimnasioId, busqueda, filtros, pagina])

  useEffect(() => {
    const t = setTimeout(cargar, busqueda ? 350 : 0)
    return () => clearTimeout(t)
  }, [cargar, busqueda])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        refetchCaja()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refetchCaja])

  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA))

  function abrirModalGasto() {
    if (!cajaActivaId) {
      toast.error('Caja cerrada', {
        description: 'Abre un turno de caja para registrar egresos vinculados a la sesión.',
        duration: 6000,
      })
      setSolicitarApertura(true)
      return
    }
    setModalGasto(true)
  }

  async function handleExportar() {
    if (!gimnasioId) return
    setExportando(true)
    try {
      const todos = await expenseService.getAllForExport(gimnasioId, {
        gimnasio_id: gimnasioId,
        busqueda,
        categoria: filtros.categoria,
        metodo: filtros.metodo,
        fechaDesde: filtros.fechaDesde,
        fechaHasta: filtros.fechaHasta,
      })
      if (todos.length === 0) {
        toast.info('No hay egresos para exportar con los filtros actuales')
        return
      }
      exportarCSV(todos)
      toast.success(`${todos.length} egresos exportados`)
    } catch {
      toast.error('No se pudo exportar el reporte')
    } finally {
      setExportando(false)
    }
  }

  async function handleEliminar(gasto: Expense) {
    if (!confirm(`¿Eliminar el egreso "${gasto.descripcion || etiquetaCategoria(gasto.categoria)}"?`)) {
      return
    }
    try {
      await expenseService.softDelete(gasto.id)
      toast.success('Egreso eliminado')
      if (gastoSeleccionado?.id === gasto.id) {
        setGastoSeleccionado(null)
        setModalDetalle(false)
      }
      cargar()
    } catch {
      toast.error('No se pudo eliminar el egreso')
    }
  }

  function handleExitoRegistro() {
    cargar()
    refetchCaja()
  }

  const kpis = metricas?.topCategorias ?? [
    { categoria: 'servicios', monto: 0 },
    { categoria: 'nomina', monto: 0 },
    { categoria: 'mantenimiento', monto: 0 },
  ]

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto pb-24">
      <SEO title="Control de Egresos | GymCRM Pro" description="Registro y seguimiento de gastos operativos" />

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-2xl bg-peligro/10 border border-peligro/20 flex items-center justify-center text-peligro">
              <TrendingDown size={20} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">Finanzas</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter leading-none text-white">
            Control de <span className="text-peligro">Egresos</span>
          </h1>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/30 mt-2">
            {total.toLocaleString('es-CO')} registros ·{' '}
            {cajaActivaId ? 'Caja abierta' : 'Sin caja activa'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/pagos/caja"
            className="h-11 px-5 rounded-xl border border-white/10 bg-white/5 text-[10px] font-black uppercase tracking-widest text-white/70 hover:text-white hover:bg-white/10 flex items-center gap-2 transition-all"
          >
            <Wallet size={16} /> Caja
          </Link>
          <button
            type="button"
            onClick={() => {
              refetchCaja()
              cargar()
            }}
            className="w-11 h-11 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center hover:bg-white/10"
            title="Refrescar"
          >
            <RefreshCw size={16} className={cargando ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={handleExportar}
            disabled={exportando}
            className="h-11 px-5 rounded-xl border border-white/10 bg-white/5 text-[10px] font-black uppercase tracking-widest text-white/70 hover:text-white flex items-center gap-2 disabled:opacity-40"
          >
            <Download size={16} /> {exportando ? 'Exportando...' : 'Exportar'}
          </button>
          <button
            type="button"
            onClick={abrirModalGasto}
            className="h-11 px-6 rounded-xl bg-peligro/10 text-peligro border border-peligro/25 hover:bg-peligro hover:text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all"
          >
            <Plus size={18} /> Registrar gasto
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard className="p-6 border-l-4 border-peligro">
          <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-2">Egresos del mes</p>
          <p className="text-2xl font-black italic text-peligro">
            {cargando ? '—' : formatearMoneda(metricas?.totalMes ?? 0)}
          </p>
          <p className="text-[8px] font-black uppercase text-white/25 mt-1">
            {metricas?.cantidadMes ?? 0} movimientos
          </p>
        </GlassCard>
        {kpis.map((k, i) => (
          <GlassCard key={i} className={cn('p-6 border-l-4', KPI_BORDES[i])}>
            <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-2 truncate">
              {k.categoria === '—' ? 'Sin datos' : etiquetaCategoria(k.categoria)}
            </p>
            <p className="text-2xl font-black italic">{formatearMoneda(k.monto)}</p>
          </GlassCard>
        ))}
      </div>

      <GastosToolbar
        busqueda={busqueda}
        onBusqueda={(v) => {
          setBusqueda(v)
          setPagina(1)
        }}
        categoria={filtros.categoria}
        onCategoria={(c) => {
          setFiltros((f) => ({ ...f, categoria: c }))
          setPagina(1)
        }}
        onFiltrosAvanzados={() => setModalFiltros(true)}
        filtrosActivos={filtrosAvanzadosActivos}
      />

      <GastosTabla
        gastos={gastos}
        total={total}
        isLoading={cargando}
        onNuevo={abrirModalGasto}
        onVerDetalle={(g) => {
          setGastoSeleccionado(g)
          setModalDetalle(true)
        }}
        onEliminar={handleEliminar}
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
                  pagina === p ? 'bg-peligro text-white' : 'bg-white/5 text-white/40'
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

      <ExpenseModal
        isOpen={modalGasto}
        onClose={() => setModalGasto(false)}
        cajaId={cajaActivaId}
        onSuccess={handleExitoRegistro}
        onSolicitarApertura={() => setSolicitarApertura(true)}
      />

      <ModalFiltrosGastos
        abierto={modalFiltros}
        onCerrar={() => setModalFiltros(false)}
        valoresIniciales={filtros}
        onAplicar={(f) => {
          setFiltros((prev) => ({
            ...prev,
            metodo: f.metodo,
            fechaDesde: f.fechaDesde,
            fechaHasta: f.fechaHasta,
          }))
          setPagina(1)
        }}
      />

      <ModalDetalleGasto
        abierto={modalDetalle}
        gasto={gastoSeleccionado}
        onCerrar={() => setModalDetalle(false)}
        onEliminar={handleEliminar}
      />

      {solicitarApertura && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm rounded-2xl border border-amber-500/30 bg-[#0A0A0B]/95 p-4 shadow-2xl backdrop-blur-xl">
          <div className="flex items-start gap-3">
            <ArrowDownRight className="text-amber-400 shrink-0" size={20} />
            <div className="space-y-2">
              <p className="text-[10px] font-black uppercase text-amber-200">Caja requerida</p>
              <p className="text-[11px] text-white/60">
                Abre un turno en Caja para registrar egresos con movimiento de sesión.
              </p>
              <div className="flex gap-2">
                <Link
                  href="/pagos/caja"
                  className="text-[9px] font-black uppercase text-peligro hover:underline"
                  onClick={() => setSolicitarApertura(false)}
                >
                  Ir a caja
                </Link>
                <button
                  type="button"
                  onClick={() => setSolicitarApertura(false)}
                  className="text-[9px] font-black uppercase text-white/40 hover:text-white"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
