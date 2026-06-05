'use client'

import { useState, useRef, useEffect } from 'react'
import { MoreVertical, Pencil, ArrowRightLeft, Trash2, ShoppingCart } from 'lucide-react'
import Link from 'next/link'
import type { Producto } from '@/modules/inventory/services/inventoryService'

type Props = {
  producto: Producto
  onEditar: (p: Producto) => void
  onAjustar: (p: Producto) => void
  onEliminar: (p: Producto) => void
}

export function ProductoAccionesMenu({ producto, onEditar, onAjustar, onEliminar }: Props) {
  const [abierto, setAbierto] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function cerrar(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false)
    }
    if (abierto) document.addEventListener('mousedown', cerrar)
    return () => document.removeEventListener('mousedown', cerrar)
  }, [abierto])

  const items = [
    { icon: Pencil, label: 'Editar', onClick: () => { onEditar(producto); setAbierto(false) } },
    { icon: ArrowRightLeft, label: 'Entrada / Salida', onClick: () => { onAjustar(producto); setAbierto(false) } },
    {
      icon: ShoppingCart,
      label: 'Vender en POS',
      href: `/inventario/pos?producto=${producto.id}`,
    },
    { icon: Trash2, label: 'Eliminar', onClick: () => { onEliminar(producto); setAbierto(false) }, danger: true },
  ]

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        className="p-2 rounded-lg hover:bg-white/10 text-white/30 hover:text-white transition-all"
        aria-label="Acciones"
      >
        <MoreVertical size={16} />
      </button>

      {abierto && (
        <div className="absolute right-0 top-full mt-2 z-50 min-w-[200px] rounded-2xl border border-white/10 bg-[#0A0A0B] shadow-2xl py-2 overflow-hidden">
          {items.map((item) =>
            item.href ? (
              <Link
                key={item.label}
                href={item.href}
                className="flex items-center gap-3 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-white/70 hover:bg-white/5 hover:text-white"
                onClick={() => setAbierto(false)}
              >
                <item.icon size={14} className="text-brand-terciario" />
                {item.label}
              </Link>
            ) : (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`w-full flex items-center gap-3 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-left transition-colors ${
                  item.danger
                    ? 'text-peligro hover:bg-peligro/10'
                    : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                <item.icon size={14} />
                {item.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  )
}
