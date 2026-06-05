'use client'

import { Package, AlertTriangle, Boxes, TrendingUp } from 'lucide-react'
import { PremiumCard } from '@/components/shared/PremiumCard'
import { formatearMoneda } from '@/lib/utils'

type Props = {
  metricas?: {
    totalProductos: number
    bajoStock: number
    agotados: number
    valorInventario: number
    unidadesTotales: number
  }
  cargando?: boolean
}

export function InventarioKPIs({ metricas, cargando }: Props) {
  const items = [
    {
      label: 'Productos activos',
      value: cargando ? '—' : String(metricas?.totalProductos ?? 0),
      icon: Package,
      accent: 'terciario' as const,
    },
    {
      label: 'Bajo stock',
      value: cargando ? '—' : String(metricas?.bajoStock ?? 0),
      icon: AlertTriangle,
      accent: 'primario' as const,
    },
    {
      label: 'Unidades en bodega',
      value: cargando ? '—' : String(metricas?.unidadesTotales ?? 0),
      icon: Boxes,
      accent: 'secundario' as const,
    },
    {
      label: 'Valor inventario',
      value: cargando ? '—' : formatearMoneda(metricas?.valorInventario ?? 0),
      icon: TrendingUp,
      accent: 'cuaternario' as const,
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item) => (
        <PremiumCard key={item.label} className="p-5" accent={item.accent}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-white/35 mb-2">
                {item.label}
              </p>
              <p className="text-xl lg:text-2xl font-black italic text-white tracking-tight">
                {item.value}
              </p>
            </div>
            <item.icon size={18} className="text-white/20 shrink-0" />
          </div>
        </PremiumCard>
      ))}
    </div>
  )
}
