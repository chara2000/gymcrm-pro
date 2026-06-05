'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Package,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  DollarSign,
  Zap,
  Box,
} from 'lucide-react'
import {
  useProductos,
  useRegistrarVenta,
  useMetricasInventario,
} from '@/hooks/useInventory'
import { useCajaActiva } from '@/hooks/useFinance'
import { useAuthStore } from '@/store/useAuthStore'
import { PremiumCard } from '@/components/shared/PremiumCard'
import { InventarioFiltrosBar } from '@/components/inventory/InventarioFiltrosBar'
import { InventarioPageHeader } from '@/components/inventory/InventarioPageHeader'
import { InventarioKPIs } from '@/components/inventory/InventarioKPIs'
import { ModalProductoForm } from '@/components/inventory/ModalProductoForm'
import { SEO } from '@/components/shared/SEO'
import { formatearMoneda } from '@/lib/utils'
import { clasesBadgeStock } from '@/modules/inventory/stockBadge'
import { toast } from 'sonner'
import type { Producto } from '@/modules/inventory/services/inventoryService'

type ItemCarrito = { producto: Producto; cantidad: number }

export default function PaginaInventarioPOS() {
  return (
    <Suspense
      fallback={
        <div className="space-y-8 pb-24 animate-pulse">
          <div className="h-24 rounded-3xl bg-white/5" />
          <div className="grid grid-cols-4 gap-4">
            {Array(4)
              .fill(0)
              .map((_, i) => (
                <div key={i} className="h-24 rounded-3xl bg-white/5" />
              ))}
          </div>
        </div>
      }
    >
      <PaginaInventarioPOSContent />
    </Suspense>
  )
}

function PaginaInventarioPOSContent() {
  const searchParams = useSearchParams()
  const { perfil } = useAuthStore()
  const gimnasioId = perfil?.gimnasio_id || ''
  const { data: productos, isLoading } = useProductos(gimnasioId)
  const { data: metricas } = useMetricasInventario(gimnasioId)
  const { data: cajaActiva } = useCajaActiva(gimnasioId)
  const registrarVenta = useRegistrarVenta()

  const [carrito, setCarrito] = useState<ItemCarrito[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [categoriaSel, setCategoriaSel] = useState('Todas')
  const [modalProducto, setModalProducto] = useState(false)

  const categorias = useMemo(() => {
    if (!productos) return ['Todas']
    const cats = productos
      .map((p) => p.categoria)
      .filter((c): c is string => Boolean(c && c.trim()))
    return ['Todas', ...Array.from(new Set(cats))]
  }, [productos])

  const productosFiltrados = useMemo(() => {
    if (!productos) return []
    return productos.filter((p) => {
      const matchesSearch = p.nombre.toLowerCase().includes(busqueda.toLowerCase())
      const matchesCat = categoriaSel === 'Todas' || p.categoria === categoriaSel
      return matchesSearch && matchesCat && p.stock_actual > 0
    })
  }, [productos, busqueda, categoriaSel])

  useEffect(() => {
    const id = searchParams.get('producto')
    if (!id || !productos?.length) return
    const prod = productos.find((p) => p.id === id)
    if (prod && prod.stock_actual > 0) {
      setCarrito((prev) => {
        if (prev.some((i) => i.producto.id === prod.id)) return prev
        return [...prev, { producto: prod, cantidad: 1 }]
      })
    }
  }, [searchParams, productos])

  const agregarAlCarrito = (prod: Producto) => {
    if (prod.stock_actual <= 0) {
      toast.error('Stock agotado')
      return
    }
    setCarrito((prev) => {
      const existe = prev.find((item) => item.producto.id === prod.id)
      if (existe) {
        return prev.map((item) =>
          item.producto.id === prod.id
            ? { ...item, cantidad: Math.min(item.cantidad + 1, prod.stock_actual) }
            : item
        )
      }
      return [...prev, { producto: prod, cantidad: 1 }]
    })
  }

  const cambiarCantidad = (id: string, delta: number) => {
    setCarrito((prev) =>
      prev
        .map((item) => {
          if (item.producto.id !== id) return item
          const nueva = item.cantidad + delta
          if (nueva <= 0) return null
          return {
            ...item,
            cantidad: Math.min(nueva, item.producto.stock_actual),
          }
        })
        .filter(Boolean) as ItemCarrito[]
    )
  }

  const removerDelCarrito = (id: string) => {
    setCarrito((prev) => prev.filter((item) => item.producto.id !== id))
  }

  const total = carrito.reduce((s, item) => s + item.producto.precio_venta * item.cantidad, 0)

  const handleCheckout = (metodo: string) => {
    if (carrito.length === 0 || !gimnasioId) return
    if (!cajaActiva) {
      toast.warning('Sin caja abierta: la venta se guardará sin movimiento de caja', {
        duration: 5000,
      })
    }
    registrarVenta.mutate(
      {
        gimnasio_id: gimnasioId,
        items: carrito.map((i) => ({
          producto_id: i.producto.id,
          cantidad: i.cantidad,
          precio_unitario: i.producto.precio_venta,
        })),
        metodo_pago: metodo,
        total,
        caja_id: cajaActiva?.id,
      },
      { onSuccess: () => setCarrito([]) }
    )
  }

  return (
    <div className="space-y-8 pb-24">
      <SEO title="Terminal POS — Stock Pro" description="Punto de venta" />

      <InventarioPageHeader
        vistaActiva="pos"
        onNuevoProducto={() => setModalProducto(true)}
      />

      <InventarioKPIs metricas={metricas} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          <InventarioFiltrosBar
            busqueda={busqueda}
            onBusqueda={setBusqueda}
            categorias={categorias}
            categoriaActiva={categoriaSel}
            onCategoria={setCategoriaSel}
          />

          {cajaActiva ? (
            <p className="text-[9px] font-black uppercase tracking-widest text-exito/80 px-1">
              Caja activa — ventas registradas en movimientos
            </p>
          ) : (
            <p className="text-[9px] font-black uppercase tracking-widest text-amber-400/80 px-1">
              Sin caja abierta —{' '}
              <Link href="/pagos/caja" className="underline hover:text-amber-300">
                abrir sesión en Caja Hub
              </Link>
            </p>
          )}

          <AnimatePresence mode="wait">
            {isLoading ? (
              <div key="loading" className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {Array(6)
                  .fill(0)
                  .map((_, i) => (
                    <div key={i} className="h-56 rounded-[28px] bg-white/[0.03] animate-pulse" />
                  ))}
              </div>
            ) : productosFiltrados.length === 0 ? (
              <PremiumCard key="empty" className="p-12 text-center" accent="terciario">
                <Package size={48} className="mx-auto mb-4 text-white/10" />
                <p className="text-[10px] font-black uppercase tracking-widest text-white/30 mb-4">
                  No hay productos disponibles para vender
                </p>
                <button
                  type="button"
                  onClick={() => setModalProducto(true)}
                  className="btn-zenith text-[10px]"
                >
                  Agregar producto
                </button>
              </PremiumCard>
            ) : (
              <motion.div
                key="products"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-2 md:grid-cols-3 gap-4"
              >
                {productosFiltrados.map((prod, idx) => (
                  <ProductCardElite
                    key={prod.id}
                    product={prod}
                    index={idx}
                    onClick={() => agregarAlCarrito(prod)}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="lg:col-span-4">
          <PremiumCard className="p-6 md:p-8 flex flex-col min-h-[520px] lg:min-h-[600px] sticky top-24" accent="terciario">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <ShoppingCart className="text-brand-terciario" size={20} />
                <h3 className="text-sm font-black uppercase tracking-widest text-white">
                  Pedido actual
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {carrito.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCarrito([])}
                    className="text-[9px] font-black uppercase text-white/30 hover:text-peligro"
                  >
                    Vaciar
                  </button>
                )}
                <span className="px-2.5 py-1 rounded-lg bg-brand-terciario/10 text-brand-terciario text-[9px] font-black">
                  {carrito.reduce((s, i) => s + i.cantidad, 0)} uds
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto pr-1 scrollbar-hide">
              {carrito.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center opacity-15 text-center py-12">
                  <Box size={56} />
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] mt-4">
                    Carrito vacío
                  </p>
                </div>
              ) : (
                carrito.map((item) => (
                  <div
                    key={item.producto.id}
                    className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-black uppercase text-white truncate">
                        {item.producto.nombre}
                      </p>
                      <p className="text-xs font-black italic text-brand-terciario">
                        {formatearMoneda(item.producto.precio_venta)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => cambiarCantidad(item.producto.id, -1)}
                        className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-white/50 hover:text-white"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-6 text-center text-xs font-black">{item.cantidad}</span>
                      <button
                        type="button"
                        onClick={() => cambiarCantidad(item.producto.id, 1)}
                        className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-brand-terciario"
                      >
                        <Plus size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removerDelCarrito(item.producto.id)}
                        className="w-8 h-8 rounded-lg bg-red-500/10 text-red-400 flex items-center justify-center ml-1"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-6 pt-6 border-t border-white/5 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black uppercase text-white/30">Total</span>
                <span className="text-3xl font-black italic text-white">
                  {formatearMoneda(total)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={carrito.length === 0 || registrarVenta.isPending}
                  onClick={() => handleCheckout('efectivo')}
                  className="h-14 rounded-2xl bg-white/5 border border-white/5 flex flex-col items-center justify-center gap-1 text-[10px] font-black uppercase text-white disabled:opacity-25"
                >
                  <DollarSign size={18} /> Efectivo
                </button>
                <button
                  type="button"
                  disabled={carrito.length === 0 || registrarVenta.isPending}
                  onClick={() => handleCheckout('transferencia')}
                  className="h-14 rounded-2xl bg-brand-terciario text-black flex flex-col items-center justify-center gap-1 text-[10px] font-black uppercase disabled:opacity-25"
                >
                  {registrarVenta.isPending ? (
                    <Zap className="animate-spin" size={18} />
                  ) : (
                    <CreditCard size={18} />
                  )}
                  Digital
                </button>
              </div>
            </div>
          </PremiumCard>
        </div>
      </div>

      <ModalProductoForm
        abierto={modalProducto}
        onCerrar={() => setModalProducto(false)}
        gimnasioId={gimnasioId}
      />
    </div>
  )
}

function ProductCardElite({
  product,
  index,
  onClick,
}: {
  product: Producto
  index: number
  onClick: () => void
}) {
  const isLowStock =
    product.stock_actual > 0 && product.stock_actual <= product.stock_minimo

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      onClick={onClick}
      className="text-left w-full group"
    >
      <PremiumCard className="p-4 h-full" accent={isLowStock ? 'primario' : 'terciario'}>
        <div className="aspect-[4/3] rounded-xl bg-zinc-900/80 border border-white/5 mb-4 flex items-center justify-center relative overflow-hidden group-hover:border-brand-terciario/30 transition-colors">
          {product.url_imagen ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.url_imagen}
              alt=""
              className="w-full h-full object-cover opacity-80"
            />
          ) : (
            <Package size={40} className="text-white/10" />
          )}
          <span className={clasesBadgeStock(product.stock_actual, product.stock_minimo, true)}>
            {product.stock_actual} uds
          </span>
        </div>
        <p className="text-[9px] font-black uppercase text-white/30">{product.categoria}</p>
        <h3 className="text-xs font-black uppercase text-white line-clamp-2 mt-1 group-hover:text-brand-terciario transition-colors">
          {product.nombre}
        </h3>
        <p className="text-xl font-black italic text-white mt-3">
          {formatearMoneda(product.precio_venta)}
        </p>
      </PremiumCard>
    </motion.button>
  )
}
