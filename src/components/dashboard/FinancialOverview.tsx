'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  PieChart, Pie, Cell, 
  Tooltip, Legend 
} from 'recharts'
import { SafeResponsiveContainer } from '@/components/shared/SafeResponsiveContainer'
import { PremiumCard } from '@/components/shared/PremiumCard'

interface FinancialOverviewProps {
  data: {
    name: string
    value: number
    color: string
  }[]
  loading?: boolean
}

export function FinancialOverview({ data, loading = false }: FinancialOverviewProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (loading) {
    return (
      <div className="h-[300px] w-full rounded-3xl bg-white/5 animate-pulse" />
    )
  }

  const total = data.reduce((acc, curr) => acc + curr.value, 0)

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
      <div className="h-[250px] relative">
        {mounted && (
          <SafeResponsiveContainer height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={8}
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.color}
                    className="hover:opacity-80 transition-opacity cursor-pointer outline-none"
                  />
                ))}
              </Pie>
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="tarjeta-glass p-3 border-white/10 shadow-2xl">
                        <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">
                          {payload[0].name}
                        </p>
                        <p className="text-sm font-black italic text-[var(--brand-primario)]">
                          ${payload[0].value?.toLocaleString()}
                        </p>
                      </div>
                    )
                  }
                  return null
                }}
              />
            </PieChart>
          </SafeResponsiveContainer>
        )}
        
        {/* Central Label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <p className="text-[10px] font-black uppercase tracking-widest opacity-30">Total</p>
          <p className="text-xl font-black italic">${(total / 1000000).toFixed(1)}M</p>
        </div>
      </div>

      <div className="space-y-4">
        {data.map((item, index) => (
          <div key={index} className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.05] transition-all group">
            <div className="flex items-center gap-4">
              <div 
                className="w-3 h-3 rounded-full shadow-[0_0_10px_rgba(255,255,255,0.1)]"
                style={{ backgroundColor: item.color }}
              />
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-white/40 group-hover:text-white/60">{item.name}</p>
                <p className="text-sm font-black italic">${item.value.toLocaleString()}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs font-black text-[var(--brand-primario)]">
                {((item.value / total) * 100).toFixed(0)}%
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
