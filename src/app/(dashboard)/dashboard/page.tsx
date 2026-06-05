'use client'

import { motion } from 'framer-motion'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { 
  Users, Activity, DollarSign, Wallet, RefreshCw, 
  LayoutGrid, Clock, Bell, Search, Zap, UserPlus, Plus,
  Calculator, TrendingUp, TrendingDown, Settings, Package,
  Target, ShoppingCart, MessageSquare, Trophy
} from 'lucide-react'
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  BarChart, Bar, Cell
} from 'recharts'
import { SafeResponsiveContainer } from '@/components/shared/SafeResponsiveContainer'
import { KpiCardPremium } from '@/components/shared/KpiCardPremium'
import { AlertsPanel } from '@/components/dashboard/AlertsPanel'
import { PremiumCard } from '@/components/shared/PremiumCard'
import { SEO } from '@/components/shared/SEO'
import { cn } from '@/lib/utils'
import { useQueryClient } from '@tanstack/react-query'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { formatearMoneda } from '@/lib/utils'
import { ClasesHoyWidget } from '@/components/dashboard/ClasesHoyWidget'
import { UltimosPagosWidget } from '@/components/dashboard/UltimosPagosWidget'
import { QuickActionsModal } from '@/components/dashboard/QuickActionsModal'
import { CommandPalette } from '@/components/dashboard/CommandPalette'
import { useDashboardStats } from '@/hooks/useDashboardData'
import { useAuthStore } from '@/store/useAuthStore'

export default function PaginaDashboard() {
  const [mounted, setMounted] = useState(false)
  const [showQuickActions, setShowQuickActions] = useState(false)
  const [showCommandPalette, setShowCommandPalette] = useState(false)

  const queryClient = useQueryClient()
  
  useEffect(() => {
    setMounted(true)
    
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setShowCommandPalette((prev) => !prev)
      }
    }
    document.addEventListener('keydown', down)
    return () => document.removeEventListener('keydown', down)
  }, [])

  const gimnasioId = useAuthStore((s) => s.perfil?.gimnasio_id ?? null)

  useEffect(() => {
    if (!gimnasioId) return;
    const supabase = crearClienteSupabase();
    const channel = supabase
      .channel('dashboard_aforo_sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'asistencias', filter: `gimnasio_id=eq.${gimnasioId}` },
        () => {
          queryClient.invalidateQueries({ queryKey: ['dashboard-stats', gimnasioId] })
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel) };
  }, [gimnasioId, queryClient])

  const { data: stats, isLoading: statsLoading } = useDashboardStats(gimnasioId)

  const formatMonto = (monto: number) => {
    if (monto >= 1000000) return `$${(monto / 1000000).toFixed(1)}M`
    if (monto >= 1000) return `$${(monto / 1000).toFixed(1)}k`
    return `$${monto}`
  }

  const mainStats: Array<{
    label: string;
    value: string;
    trend?: string;
    icon: any;
    color: "cyan" | "lime" | "purple" | "rose";
    sparkline?: number[];
    href: string;
  }> = [
    { label: 'Ingresos Mensuales', value: statsLoading ? '...' : formatMonto(stats?.totalIngresos || 0), icon: DollarSign, color: 'lime', href: '/pagos' },
    { label: 'Miembros Activos', value: statsLoading ? '...' : `${stats?.totalMiembros || 0}`, icon: Users, color: 'cyan', href: '/miembros' },
    { label: 'Aforo Actual', value: statsLoading ? '...' : `${stats?.aforoActual || 0}/100`, icon: Activity, color: 'purple', href: '/asistencia/panel' },
    { label: 'Nuevos Leads', value: statsLoading ? '...' : `${stats?.leadsCount || 0}`, icon: UserPlus, color: 'rose', href: '/leads' }
  ]

  const [periodo, setPeriodo] = useState<'7D' | '30D' | '90D'>('7D')
  const [revenueData, setRevenueData] = useState<any[]>([])
  const [distribucionData, setDistribucionData] = useState<any[]>([])

  useEffect(() => {
    // No ejecutar hasta que tengamos el gimnasio_id
    if (!gimnasioId) return

    async function fetchRevenue() {
      const supabase = crearClienteSupabase()
      const today = new Date()
      let days = 7
      if (periodo === '30D') days = 30
      if (periodo === '90D') days = 90
      
      const pastDate = new Date(today)
      pastDate.setDate(today.getDate() - days)
      const pastISO = pastDate.toISOString()

      // Obtener pagos (membresías) y ventas (POS) en paralelo
      const [pagosRes, ventasRes] = await Promise.all([
        supabase
          .from('pagos')
          .select('monto, creado_en')
          .eq('gimnasio_id', gimnasioId)
          .eq('estado', 'completado')
          .gte('creado_en', pastISO)
          .order('creado_en', { ascending: true }),
        supabase
          .from('ventas')
          .select('total, creado_en')
          .eq('gimnasio_id', gimnasioId)
          .eq('estado', 'completada')
          .gte('creado_en', pastISO)
          .order('creado_en', { ascending: true }),
      ])

      if (pagosRes.error) {
        console.error('Error fetching pagos:', pagosRes.error)
      }

      const getKey = (fechaStr: string) => {
        const d = new Date(fechaStr)
        if (periodo === '7D') {
          const dias = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab']
          return dias[d.getDay()]
        } else if (periodo === '30D') {
          return `${d.getDate()}/${d.getMonth()+1}`
        } else {
          const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
          return meses[d.getMonth()]
        }
      }

      // Construir mapa de series temporales inicializado en 0
      const grouped: Record<string, number> = {}
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date()
        d.setDate(today.getDate() - i)
        const key = getKey(d.toISOString())
        if (grouped[key] === undefined) grouped[key] = 0
      }

      // Acumular pagos y ventas en la serie temporal
      ;(pagosRes.data ?? []).forEach((p: any) => {
        const key = getKey(p.creado_en)
        if (grouped[key] !== undefined) grouped[key] += Number(p.monto)
      })
      ;(ventasRes.data ?? []).forEach((v: any) => {
        const key = getKey(v.creado_en)
        if (grouped[key] !== undefined) grouped[key] += Number(v.total)
      })

      setRevenueData(Object.entries(grouped).map(([name, value]) => ({ name, value })))

      // Calcular distribución por categoría (Membresías vs Ventas POS)
      const totalMembresias = (pagosRes.data ?? []).reduce((s: number, p: any) => s + Number(p.monto), 0)
      const totalVentas = (ventasRes.data ?? []).reduce((s: number, v: any) => s + Number(v.total), 0)
      const totalGlobal = totalMembresias + totalVentas || 1

      setDistribucionData([
        { name: 'Membresías', value: totalMembresias, pct: Math.round((totalMembresias / totalGlobal) * 100) },
        { name: 'Ventas POS', value: totalVentas, pct: Math.round((totalVentas / totalGlobal) * 100) },
      ])
    }
    
    fetchRevenue()
  }, [periodo, gimnasioId])

  return (
    <div className="space-y-10 pb-20">
      <SEO title="Dashboard — Admin HQ" description="Centro de mando de GymCRM Pro" />

      {/* Modales Globales */}
      <QuickActionsModal abierto={showQuickActions} onCerrar={() => setShowQuickActions(false)} />
      <CommandPalette abierto={showCommandPalette} onCerrar={() => setShowCommandPalette(false)} />

      {/* Hero Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-[#C1F429]/10 flex items-center justify-center border border-[#C1F429]/20 shadow-[0_0_20px_rgba(193,244,41,0.1)]">
              <Zap size={24} className="text-[#C1F429]" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">Zenith Command Center</p>
              <h2 className="text-xs font-bold text-[#C1F429]/60 uppercase tracking-widest">Admin HQ Dashboard</h2>
            </div>
          </div>
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-black italic uppercase tracking-tighter leading-[0.8] text-white">
            ELITE <span className="text-[#C1F429]">CORE</span>
          </h1>
        </motion.div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full lg:w-auto">
          <button 
            onClick={() => setShowCommandPalette(true)}
            className="flex items-center gap-3 px-6 py-4 rounded-3xl bg-white/[0.03] border border-white/5 backdrop-blur-md group text-left hover:border-white/20 transition-all min-w-[200px] flex-1 lg:flex-none"
          >
            <Search size={18} className="text-white/20 group-hover:text-[#C1F429] transition-colors" />
            <span className="text-[10px] font-black uppercase tracking-widest text-white/20 group-hover:text-white/60 transition-colors">Buscar comando...</span>
            <div className="ml-auto flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 border border-white/5 text-[9px] font-black opacity-30">
              <span className="text-[12px] leading-none">⌘</span>K
            </div>
          </button>
          
          <button 
            onClick={() => setShowQuickActions(true)}
            className="btn-zenith px-10 h-14 w-full sm:w-auto"
          >
            <Plus size={20} />
            NUEVA OPERACIÓN
          </button>
        </div>
      </div>

      {/* KPI Grid Exacto */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {mainStats.map((kpi, idx) => (
          <KpiCardPremium
            key={idx}
            {...kpi}
            delay={idx * 0.1}
          />
        ))}
      </div>

      {/* Middle Bento Section */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Large Chart Container */}
        <div className="xl:col-span-2 space-y-8">
          <div className="p-8 rounded-[40px] bg-[#0A0A0A]/60 border border-white/5 backdrop-blur-xl relative overflow-hidden">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
              <div>
                <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white">Performance Metrics</h3>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 mt-1">Análisis de flujo y rentabilidad semanal</p>
              </div>
              <div className="flex gap-2 p-1.5 bg-black/40 rounded-2xl border border-white/5">
                {(['7D', '30D', '90D'] as const).map(p => (
                  <button 
                    key={p} 
                    onClick={() => setPeriodo(p)}
                    className={cn(
                      "px-5 py-2 rounded-xl text-[10px] font-black transition-all uppercase tracking-widest",
                      p === periodo ? "bg-[#C1F429] text-black" : "text-white/30 hover:text-white"
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[400px] w-full">
              {mounted && (
                <SafeResponsiveContainer height="100%">
                  <AreaChart data={revenueData}>
                    <defs>
                      <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C1F429" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#C1F429" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'rgba(255,255,255,0.2)', fontSize: 10, fontWeight: 900 }} 
                      dy={10} 
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'rgba(255,255,255,0.2)', fontSize: 10, fontWeight: 900 }} 
                    />
                    <Tooltip 
                      contentStyle={{ 
                        background: 'rgba(10,10,10,0.9)', 
                        borderRadius: '24px', 
                        border: '1px solid rgba(255,255,255,0.1)', 
                        backdropFilter: 'blur(20px)',
                        padding: '16px'
                      }}
                      labelStyle={{ fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', color: '#C1F429', marginBottom: '8px' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="value" 
                      stroke="#C1F429" 
                      strokeWidth={4} 
                      fill="url(#chartGradient)" 
                      animationDuration={2000}
                    />
                  </AreaChart>
                </SafeResponsiveContainer>
              )}
            </div>
          </div>

          {/* Quick Actions Exactas */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Caja Reg.', icon: Calculator, color: 'lime', href: '/finanzas' },
              { label: 'Stock Ops.', icon: ShoppingCart, color: 'cyan', href: '/inventario' },
              { label: 'CRM Leads', icon: Target, color: 'purple', href: '/leads' },
              { label: 'Mensajes', icon: MessageSquare, color: 'rose', href: '/comunicaciones' }
            ].map((action, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -4, scale: 1.05 }}
              >
                <Link
                  href={action.href}
                  className="p-6 rounded-3xl bg-white/[0.02] border border-white/5 flex flex-col items-center gap-3 hover:border-white/20 transition-all group block h-full w-full"
                >
                  <action.icon size={24} className="text-white/20 group-hover:text-white transition-colors" />
                  <span className="text-[9px] font-black uppercase tracking-widest text-white/30 group-hover:text-white">{action.label}</span>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Right Sidebar: Alertas Inteligentes */}
        <div className="p-8 rounded-[40px] bg-[#0A0A0A]/60 border border-white/5 backdrop-blur-xl">
          <AlertsPanel />
        </div>
      </div>

      {/* Bottom Section: Recents, Progress & Classes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Clases de Hoy Widget */}
        <ClasesHoyWidget />

        {/* Últimos Pagos Realtime */}
        <UltimosPagosWidget />

        <div className="p-8 rounded-[40px] bg-[#0A0A0A]/60 border border-white/5 backdrop-blur-xl overflow-hidden">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-sm font-black uppercase tracking-[0.3em] text-white/30 flex items-center gap-3">
              <Activity size={16} /> Distribución de Ingresos
            </h3>
          </div>
          <div className="h-[250px] w-full">
            {mounted && (
              <SafeResponsiveContainer height="100%">
                <BarChart data={distribucionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fill: '#ffffff60' }} 
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fill: '#ffffff60' }}
                    tickFormatter={(val) => `$${(val/1000).toFixed(0)}k`}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0A0A0B', border: '1px solid #ffffff10', borderRadius: '12px' }}
                    cursor={{ fill: '#ffffff05' }}
                    formatter={(val, name, props) => [`${formatearMoneda(val as number)} (${props.payload.pct}%)`, name]}
                  />
                  <Bar dataKey="value" fill="#00D1FF" radius={[4, 4, 0, 0]} />
                </BarChart>
              </SafeResponsiveContainer>
            )}
          </div>
          {distribucionData.length === 0 && (
              <div className="flex justify-center items-center text-[10px] uppercase opacity-30 mt-4">
                Sin ingresos en este periodo
              </div>
          )}
          
          <div className="grid grid-cols-2 gap-6 mt-8">
            <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/5">
              <p className="text-[10px] font-black uppercase tracking-widest text-white/20 mb-2">Ticket Promedio</p>
              <p className="text-2xl font-black italic text-white">{statsLoading ? '...' : formatMonto(stats?.ticketPromedio || 0)}</p>
            </div>
            <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/5">
              <p className="text-[10px] font-black uppercase tracking-widest text-white/20 mb-2">Churn Rate</p>
              <p className="text-2xl font-black italic text-rose-500">{statsLoading ? '...' : `${(stats?.churnRate || 0).toFixed(1)}%`}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
