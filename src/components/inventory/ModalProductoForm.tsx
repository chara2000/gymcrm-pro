'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Save } from 'lucide-react'
import { CATEGORIAS_PRODUCTO } from '@/modules/inventory/constants'
import type { Producto } from '@/modules/inventory/services/inventoryService'
import { InputMonto } from '@/components/shared/InputMonto'
import { toast } from 'sonner'
import {
  useCrearProducto,
  useActualizarProducto,
} from '@/hooks/useInventory'

type ModalProductoFormProps = {
  abierto: boolean
  onCerrar: () => void
  gimnasioId: string
  producto?: Producto | null
  onExito?: () => void
}

const vacio: {
  nombre: string
  categoria: string
  precio_venta: string
  precio_costo: string
  stock_actual: string
  stock_minimo: string
  sku: string
  url_imagen: string
  descripcion: string
} = {
  nombre: '',
  categoria: CATEGORIAS_PRODUCTO[0],
  precio_venta: '',
  precio_costo: '',
  stock_actual: '',
  stock_minimo: '5',
  sku: '',
  url_imagen: '',
  descripcion: '',
}

export function ModalProductoForm({
  abierto,
  onCerrar,
  gimnasioId,
  producto,
  onExito,
}: ModalProductoFormProps) {
  const esEdicion = Boolean(producto?.id)
  const crear = useCrearProducto(gimnasioId)
  const actualizar = useActualizarProducto(gimnasioId)
  const [datos, setDatos] = useState(vacio)

  useEffect(() => {
    if (!abierto) return
    if (producto) {
      setDatos({
        nombre: producto.nombre,
        categoria: producto.categoria || CATEGORIAS_PRODUCTO[0],
        precio_venta: String(producto.precio_venta),
        precio_costo: String(producto.precio_costo || 0),
        stock_actual: String(producto.stock_actual),
        stock_minimo: String(producto.stock_minimo),
        sku: producto.sku || '',
        url_imagen: producto.url_imagen || '',
        descripcion: producto.descripcion || '',
      })
    } else {
      setDatos(vacio)
    }
  }, [abierto, producto])

  async function manejarEnvio(e: React.FormEvent) {
    e.preventDefault()
    if (!gimnasioId) {
      toast.error('No se encontró el gimnasio de la sesión')
      return
    }
    if (!datos.nombre.trim()) {
      toast.error('El nombre del producto es obligatorio')
      return
    }
    if (!esEdicion && (parseFloat(datos.precio_venta) || 0) <= 0) {
      toast.error('Indica un precio de venta válido')
      return
    }

    const payload = {
      nombre: datos.nombre.trim(),
      categoria: datos.categoria,
      precio_venta: parseFloat(datos.precio_venta) || 0,
      precio_costo: parseFloat(datos.precio_costo) || 0,
      stock_actual: esEdicion ? producto!.stock_actual : parseInt(datos.stock_actual, 10) || 0,
      stock_minimo: parseInt(datos.stock_minimo, 10) || 0,
      sku: datos.sku.trim() || undefined,
      url_imagen: datos.url_imagen.trim() || undefined,
      descripcion: datos.descripcion.trim() || undefined,
    }

    try {
      if (esEdicion && producto) {
        await actualizar.mutateAsync({
          id: producto.id,
          nombre: payload.nombre,
          categoria: payload.categoria,
          precio_venta: payload.precio_venta,
          precio_costo: payload.precio_costo,
          stock_minimo: payload.stock_minimo,
          sku: payload.sku,
          url_imagen: payload.url_imagen,
          descripcion: payload.descripcion,
        })
      } else {
        await crear.mutateAsync({
          ...payload,
          stock_actual: parseInt(datos.stock_actual, 10) || 0,
        })
      }
      onExito?.()
      onCerrar()
    } catch {
      /* toast en hook */
    }
  }

  const pendiente = crear.isPending || actualizar.isPending

  return (
    <AnimatePresence>
      {abierto && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 backdrop-blur-md"
            onClick={onCerrar}
          />
          <motion.div
            key="modal-producto-form"
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#0A0A0B] border border-white/10 p-6 md:p-10 rounded-[40px] shadow-2xl"
          >
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white">
                {esEdicion ? 'Editar' : 'Nuevo'}{' '}
                <span className="text-brand-terciario">producto</span>
              </h2>
              <button
                type="button"
                onClick={onCerrar}
                className="w-11 h-11 rounded-2xl bg-white/5 hover:bg-white/10 flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={manejarEnvio} className="space-y-5">
              <div>
                <label className="text-[9px] font-black uppercase text-white/40 tracking-widest mb-2 block">
                  Nombre
                </label>
                <input
                  required
                  value={datos.nombre}
                  onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
                  className="input-base w-full h-14"
                  placeholder="Nombre del producto"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-widest mb-2 block">
                    Categoría
                  </label>
                  <select
                    value={datos.categoria}
                    onChange={(e) => setDatos({ ...datos, categoria: e.target.value })}
                    className="input-base w-full h-14"
                  >
                    {CATEGORIAS_PRODUCTO.map((c) => (
                      <option key={c} value={c} className="bg-[#0A0A0B]">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-widest mb-2 block">
                    SKU
                  </label>
                  <input
                    value={datos.sku}
                    onChange={(e) => setDatos({ ...datos, sku: e.target.value })}
                    className="input-base w-full h-14"
                    placeholder="Opcional"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-widest mb-2 block">
                    Precio venta
                  </label>
                  <InputMonto
                    value={datos.precio_venta}
                    onChange={(v) => setDatos({ ...datos, precio_venta: v })}
                    accent="terciario"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-widest mb-2 block">
                    Costo
                  </label>
                  <InputMonto
                    value={datos.precio_costo}
                    onChange={(v) => setDatos({ ...datos, precio_costo: v })}
                    accent="primario"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {!esEdicion && (
                  <div>
                    <label className="text-[9px] font-black uppercase text-white/40 tracking-widest mb-2 block">
                      Stock inicial
                    </label>
                    <input
                      type="number"
                      min={0}
                      required={!esEdicion}
                      value={datos.stock_actual}
                      onChange={(e) => setDatos({ ...datos, stock_actual: e.target.value })}
                      className="input-base w-full h-14 text-center font-black"
                    />
                  </div>
                )}
                <div className={esEdicion ? 'col-span-2' : ''}>
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-widest mb-2 block">
                    Stock mínimo (alerta)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={datos.stock_minimo}
                    onChange={(e) => setDatos({ ...datos, stock_minimo: e.target.value })}
                    className="input-base w-full h-14 text-center font-black"
                  />
                </div>
              </div>

              {esEdicion && (
                <p className="text-[9px] text-white/30 uppercase tracking-widest">
                  Stock actual: {producto?.stock_actual} uds — usa Entradas/Salidas para ajustar
                </p>
              )}

              <div>
                <label className="text-[9px] font-black uppercase text-white/40 tracking-widest mb-2 block">
                  URL imagen
                </label>
                <input
                  value={datos.url_imagen}
                  onChange={(e) => setDatos({ ...datos, url_imagen: e.target.value })}
                  className="input-base w-full h-14"
                  placeholder="https://..."
                />
              </div>

              <div>
                <label className="text-[9px] font-black uppercase text-white/40 tracking-widest mb-2 block">
                  Descripción
                </label>
                <textarea
                  value={datos.descripcion}
                  onChange={(e) => setDatos({ ...datos, descripcion: e.target.value })}
                  className="input-base w-full p-4 h-24 resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onCerrar}
                  className="flex-1 h-14 rounded-2xl border border-white/10 text-[10px] font-black uppercase text-white/50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={pendiente}
                  className="flex-[2] h-14 rounded-2xl bg-brand-terciario text-black text-[10px] font-black uppercase flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Save size={16} />
                  {pendiente ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear producto'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
