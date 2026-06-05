'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { Package, ShoppingCart, LayoutGrid, Plus } from 'lucide-react'

type InventarioPageHeaderProps = {
  vistaActiva: 'inventario' | 'pos'
  onNuevoProducto?: () => void
  mostrarNuevo?: boolean
}

export function InventarioPageHeader({
  vistaActiva,
  onNuevoProducto,
  mostrarNuevo = true,
}: InventarioPageHeaderProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-brand-terciario/10 flex items-center justify-center border border-brand-terciario/20">
            <Package size={24} className="text-brand-terciario" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">
              Inventario y comercio
            </p>
            <h2 className="text-xs font-bold text-brand-terciario/60 uppercase tracking-widest">
              Smart Store Hub
            </h2>
          </div>
        </div>
        <h1 className="text-5xl sm:text-7xl lg:text-8xl font-black italic uppercase tracking-tighter leading-[0.85] text-white">
          STOCK <span className="text-brand-terciario">PRO</span>
        </h1>
      </motion.div>

      <div className="flex flex-col gap-4 items-stretch lg:items-end">
        <div className="flex items-center bg-black/40 p-1.5 rounded-[24px] border border-white/5 backdrop-blur-xl w-full lg:w-auto">
          <Link
            href="/inventario/pos"
            className={`flex flex-1 lg:flex-none items-center justify-center gap-3 px-6 lg:px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              vistaActiva === 'pos'
                ? 'bg-brand-terciario text-black shadow-2xl'
                : 'text-white/20 hover:text-white/40'
            }`}
          >
            <ShoppingCart size={16} />
            Terminal POS
          </Link>
          <Link
            href="/inventario"
            className={`flex flex-1 lg:flex-none items-center justify-center gap-3 px-6 lg:px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              vistaActiva === 'inventario'
                ? 'bg-brand-terciario text-black shadow-2xl'
                : 'text-white/20 hover:text-white/40'
            }`}
          >
            <LayoutGrid size={16} />
            Inventario
          </Link>
        </div>
        {mostrarNuevo && onNuevoProducto && (
          <button
            type="button"
            onClick={onNuevoProducto}
            className="btn-zenith h-12 text-[10px] bg-white text-black hover:bg-white/90 w-full lg:w-auto"
          >
            <Plus size={16} />
            Nuevo producto
          </button>
        )}
      </div>
    </div>
  )
}
