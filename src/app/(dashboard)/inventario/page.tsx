'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Package,
  ArrowRightLeft,
  Tag,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react'
import Link from 'next/link'
import { useAuthStore } from '@/store/useAuthStore'
import {
  useProductos,
  useMetricasInventario,
  useCategoriasInventario,
  useHistorialMovimientos,
  useDesactivarProducto,
} from '@/hooks/useInventory'
import { PremiumCard } from '@/components/shared/PremiumCard'
import { InventarioFiltrosBar } from '@/components/inventory/InventarioFiltrosBar'
import { InventarioTablaProductos } from '@/components/inventory/InventarioTablaProductos'
import { InventarioPageHeader } from '@/components/inventory/InventarioPageHeader'
import { InventarioKPIs } from '@/components/inventory/InventarioKPIs'
import { ModalProductoForm } from '@/components/inventory/ModalProductoForm'
import { ModalAjusteStock } from '@/components/inventory/ModalAjusteStock'
import { ModalFiltrosInventario } from '@/components/modals/ModalFiltrosInventario'
import { SEO } from '@/components/shared/SEO'
import { cn, formatearMoneda } from '@/lib/utils'
import type { Producto } from '@/modules/inventory/services/inventoryService'
import type { FiltrosInventario } from '@/modules/inventory/constants'
export default function PaginaInventario() {
  const { perfil } = useAuthStore()
  const gimnasioId = perfil?.gimnasio_id || ''

  const [busqueda, setBusqueda] = useState('')
  const [tabActiva, setTabActiva] = useState<'stock' | 'movimientos' | 'categorias'>('stock')
  const [modalProducto, setModalProducto] = useState(false)
  const [modalFiltros, setModalFiltros] = useState(false)
  const [modalAjuste, setModalAjuste] = useState(false)
  const [productoSel, setProductoSel] = useState<Producto | null>(null)
  const [productoEditar, setProductoEditar] = useState<Producto | null>(null)
  const [filtrosAvanzados, setFiltrosAvanzados] = useState<FiltrosInventario>({
    categoria: 'todas',
    stock: 'todos',
  })

  const filtrosQuery = useMemo(
    (): FiltrosInventario => ({
      ...filtrosAvanzados,
      busqueda: busqueda.trim() || undefined,
    }),
    [filtrosAvanzados, busqueda]
  )

  const { data: productos, isLoading } = useProductos(gimnasioId, filtrosQuery)
  const { data: metricas, isLoading: cargandoMetricas } = useMetricasInventario(gimnasioId)
  const { data: categorias, isLoading: cargandoCats } = useCategoriasInventario(gimnasioId)
  const { data: movimientos, isLoading: cargandoMovs } = useHistorialMovimientos(gimnasioId)
  const desactivar = useDesactivarProducto(gimnasioId)

  const filtrosActivos =
    (filtrosAvanzados.categoria !== 'todas' ? 1 : 0) +
    (filtrosAvanzados.stock !== 'todos' ? 1 : 0)

  function abrirNuevo() {
    setProductoEditar(null)
    setModalProducto(true)
  }

  function abrirEditar(p: Producto) {
    setProductoEditar(p)
    setModalProducto(true)
  }

  function abrirAjuste(p: Producto) {
    setProductoSel(p)
    setModalAjuste(true)
  }

  async function confirmarEliminar(p: Producto) {
    if (!confirm(`¿Eliminar "${p.nombre}" del catálogo?`)) return
    await desactivar.mutateAsync(p.id)
  }

  return (
    <div className="space-y-8 pb-24">
      <SEO title="Inventario — Stock Pro" description="Gestión de stock premium" />

      <InventarioPageHeader vistaActiva="inventario" onNuevoProducto={abrirNuevo} />

      <InventarioKPIs metricas={metricas} cargando={cargandoMetricas} />

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            { id: 'stock' as const, label: 'Stock actual', icon: Package },
            { id: 'movimientos' as const, label: 'Entradas / Salidas', icon: ArrowRightLeft },
            { id: 'categorias' as const, label: 'Categorías', icon: Tag },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTabActiva(tab.id)}
            className={cn(
              'flex items-center justify-center gap-2 py-3.5 px-5 rounded-[20px] text-[10px] font-black uppercase tracking-widest transition-all border shrink-0',
              tabActiva === tab.id
                ? 'bg-brand-terciario/10 border-brand-terciario/20 text-brand-terciario'
                : 'bg-white/[0.02] border-white/5 text-white/30 hover:text-white'
            )}
          >
            <tab.icon size={14} />
            {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tabActiva === 'stock' && (
          <motion.div
            key="stock"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            <InventarioFiltrosBar
              busqueda={busqueda}
              onBusqueda={setBusqueda}
              categorias={[
                'Todas',
                ...Array.from(
                  new Set(
                    (productos || [])
                      .map((p) => p.categoria)
                      .filter((c): c is string => Boolean(c))
                  )
                ),
              ]}
              categoriaActiva={
                filtrosAvanzados.categoria === 'todas'
                  ? 'Todas'
                  : filtrosAvanzados.categoria
              }
              onCategoria={(c) =>
                setFiltrosAvanzados((f) => ({
                  ...f,
                  categoria: c === 'Todas' ? 'todas' : c,
                }))
              }
              onFiltrosAvanzados={() => setModalFiltros(true)}
              filtrosActivos={filtrosActivos}
            />

            <InventarioTablaProductos
              productos={productos ?? []}
              isLoading={isLoading}
              onNuevo={abrirNuevo}
              onEditar={abrirEditar}
              onAjustar={abrirAjuste}
              onEliminar={confirmarEliminar}
            />
          </motion.div>
        )}

        {tabActiva === 'movimientos' && (
          <motion.div
            key="movimientos"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <PremiumCard className="p-6 md:p-8" accent="secundario">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xs font-black uppercase tracking-widest text-white">
                  Historial de movimientos
                </h3>
                <Link
                  href="/inventario/pos"
                  className="text-[9px] font-black uppercase text-brand-terciario hover:underline"
                >
                  Ir al POS
                </Link>
              </div>
              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1 scrollbar-hide">
                {cargandoMovs ? (
                  Array(6)
                    .fill(0)
                    .map((_, i) => (
                      <div key={i} className="h-14 rounded-2xl bg-white/5 animate-pulse" />
                    ))
                ) : !movimientos?.length ? (
                  <p className="text-center py-12 text-[10px] font-black uppercase text-white/25">
                    Sin movimientos registrados
                  </p>
                ) : (
                  movimientos.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white/[0.03] border border-white/5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                            m.tipo === 'entrada'
                              ? 'bg-exito/10 text-exito'
                              : m.tipo === 'venta'
                                ? 'bg-brand-terciario/10 text-brand-terciario'
                                : 'bg-peligro/10 text-peligro'
                          )}
                        >
                          {m.tipo === 'entrada' ? (
                            <ArrowUpRight size={16} />
                          ) : (
                            <ArrowDownRight size={16} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{m.producto}</p>
                          <p className="text-[9px] text-white/30 uppercase tracking-widest truncate">
                            {m.tipo} · {m.motivo}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-black text-white">±{m.cantidad}</p>
                        <p className="text-[9px] text-white/25">
                          {new Date(m.fecha).toLocaleString('es-CO', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </PremiumCard>
          </motion.div>
        )}

        {tabActiva === 'categorias' && (
          <motion.div
            key="categorias"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {cargandoCats ? (
              Array(3)
                .fill(0)
                .map((_, i) => (
                  <div key={i} className="h-32 rounded-[28px] bg-white/5 animate-pulse" />
                ))
            ) : !categorias?.length ? (
              <PremiumCard className="p-12 col-span-full text-center" accent="terciario">
                <p className="text-[10px] font-black uppercase text-white/30">
                  Aún no hay categorías con productos
                </p>
              </PremiumCard>
            ) : (
              categorias.map((cat) => (
                <PremiumCard key={cat.nombre} className="p-6" accent="terciario">
                  <p className="text-[10px] font-black uppercase tracking-widest text-brand-terciario mb-2">
                    {cat.nombre}
                  </p>
                  <p className="text-3xl font-black italic text-white mb-4">
                    {formatearMoneda(cat.valor)}
                  </p>
                  <div className="flex justify-between text-[9px] font-black uppercase text-white/35">
                    <span>{cat.count} productos</span>
                    <span>{cat.stock} unidades</span>
                  </div>
                </PremiumCard>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <ModalProductoForm
        abierto={modalProducto}
        onCerrar={() => {
          setModalProducto(false)
          setProductoEditar(null)
        }}
        gimnasioId={gimnasioId}
        producto={productoEditar}
      />

      <ModalAjusteStock
        abierto={modalAjuste}
        onCerrar={() => {
          setModalAjuste(false)
          setProductoSel(null)
        }}
        producto={productoSel}
        gimnasioId={gimnasioId}
        usuarioId={perfil?.id}
      />

      <ModalFiltrosInventario
        abierto={modalFiltros}
        onCerrar={() => setModalFiltros(false)}
        filtrosIniciales={filtrosAvanzados}
        onAplicar={(f) => setFiltrosAvanzados(f)}
      />
    </div>
  )
}
