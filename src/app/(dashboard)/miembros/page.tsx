'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  Users, Search, UserPlus, Filter, LayoutGrid, List, 
  MoreHorizontal, Download, ChevronRight, TrendingUp,
  Clock, Zap, CreditCard, Activity, Calendar, Edit3, Trash2, X
} from 'lucide-react'
import { useMiembros } from '@/hooks/useMiembros'
import { PremiumCard } from '@/components/shared/PremiumCard'
import { SEO } from '@/components/shared/SEO'
import { cn } from '@/lib/utils'
import { ModalEditarPerfil } from '@/components/modals/ModalEditarPerfil'
import { ModalEliminarMiembro } from '@/components/modals/ModalEliminarMiembro'
import { ModalFiltrosMiembros } from '@/components/modals/ModalFiltrosMiembros'
import { toast } from 'sonner'

export default function PaginaMiembros() {
  const { data: miembros, isLoading, mutate } = useMiembros()
  const router = useRouter()
  
  const [busqueda, setBusqueda] = useState('')
  const [vistaGrid, setVistaGrid] = useState(true)
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false)
  const [filtrosAvanzados, setFiltrosAvanzados] = useState({
    tier: 'todos',
    pago: 'todos',
    actividad: 'todos',
    objetivo: 'todos'
  })

  const [miembroAEditar, setMiembroAEditar] = useState<any | null>(null)
  const [miembroAEliminar, setMiembroAEliminar] = useState<any | null>(null)

  const handleExportar = () => {
    if (!filtrados || filtrados.length === 0) {
      toast.error('No hay datos para exportar')
      return
    }

    const headers = ['Nombre', 'DNI', 'Código', 'Estado', 'Plan', 'Email', 'Teléfono']
    const csvContent = [
      headers.join(','),
      ...filtrados.map((m: any) => [
        `"${m.nombre_completo}"`,
        `"${m.documento_identidad || ''}"`,
        `"${m.codigo_miembro || ''}"`,
        `"${m.estado}"`,
        `"${m.nombre_plan || ''}"`,
        `"${m.email || ''}"`,
        `"${m.telefono || ''}"`
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `miembros_zenith_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Directorio exportado correctamente')
  }

  const filtrados = useMemo(() => {
    if (!miembros) return []
    return miembros.filter((m: any) => {
      const matchBusqueda = m.nombre_completo?.toLowerCase().includes(busqueda.toLowerCase()) ||
                            m.documento_identidad?.includes(busqueda)
      const matchEstado =
        filtroEstado === 'todos' ||
        (filtroEstado === 'mora' ? m.estado === 'inactivo' : m.estado === filtroEstado)
      
      // Aplicar filtros avanzados si no son "todos"
      const matchTier = filtrosAvanzados.tier === 'todos' || m.tier === filtrosAvanzados.tier
      // Nota: En un sistema real, los campos de pago y actividad se calcularían de la DB
      // Aquí simulamos que pasan si el filtro es 'todos'
      
      return matchBusqueda && matchEstado && matchTier
    })
  }, [miembros, busqueda, filtroEstado, filtrosAvanzados])

  return (
    <div className="space-y-12">
      <SEO title="Directorio de Miembros — Admin HQ" description="Gestión avanzada de miembros" />

      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20 shadow-[0_0_20px_rgba(193,244,41,0.1)]">
              <Users size={24} className="text-brand-primario" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">Member ecosystem</p>
              <h2 className="text-xs font-bold text-brand-primario/60 uppercase tracking-widest">Active Directory</h2>
            </div>
          </div>
          <h1 className="text-7xl lg:text-8xl font-black italic uppercase tracking-tighter leading-[0.8] text-white">
            MEMBER <span className="text-brand-primario">BASE</span>
          </h1>
        </motion.div>

        <div className="flex flex-wrap items-center gap-4">
          <button 
            onClick={handleExportar}
            className="w-14 h-14 rounded-3xl bg-white/[0.03] border border-white/5 flex items-center justify-center hover:border-white/20 transition-all text-white/40 hover:text-white group"
          >
            <Download size={20} className="group-hover:translate-y-0.5 transition-transform" />
          </button>
          <Link href="/miembros/nuevo">
            <button className="btn-zenith px-10 h-14 bg-brand-primario text-black">
              <UserPlus size={20} />
              REGISTRAR MIEMBRO
            </button>
          </Link>
        </div>
      </div>

      {/* Advanced Toolbar */}
      <PremiumCard className="p-4" accent="primario">
        <div className="flex flex-col lg:flex-row items-center gap-4">
          <div className="relative flex-1 group w-full">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-brand-primario transition-colors" size={18} />
            <input 
              placeholder="BUSCAR POR NOMBRE, DNI O CÓDIGO..." 
              className="w-full h-16 pl-16 pr-8 bg-white/[0.02] border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 transition-all text-xs font-black uppercase tracking-widest text-white placeholder:text-white/10"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2 bg-black/40 p-1.5 rounded-[20px] border border-white/5 overflow-x-auto no-scrollbar w-full lg:w-auto">
            {['todos', 'activo', 'mora', 'inactivo'].map(est => (
              <button 
                key={est}
                onClick={() => setFiltroEstado(est)}
                className={cn(
                  "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap",
                  filtroEstado === est ? "bg-white/10 text-white shadow-xl" : "text-white/20 hover:text-white/40"
                )}
              >
                {est}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button 
              onClick={() => setVistaGrid(!vistaGrid)}
              className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center text-white/20 hover:text-brand-primario transition-all"
            >
              {vistaGrid ? <List size={22} /> : <LayoutGrid size={22} />}
            </button>
            <button 
              onClick={() => setIsFilterModalOpen(true)}
              className="btn-zenith-outline px-6 h-16 gap-3 group relative"
            >
              <Filter size={18} className="group-hover:rotate-12 transition-transform" />
              <span>FILTROS</span>
              {Object.values(filtrosAvanzados).filter(v => v !== 'todos').length > 0 && (
                <span className="flex items-center justify-center bg-brand-primario text-black font-black text-[9px] w-5 h-5 rounded-full shadow-[0_0_10px_rgba(193,244,41,0.5)]">
                  {Object.values(filtrosAvanzados).filter(v => v !== 'todos').length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Active Filter Chips */}
        {Object.entries(filtrosAvanzados).some(([_, val]) => val !== 'todos') && (
          <div className="mt-4 pt-4 border-t border-white/5 flex flex-wrap items-center gap-2">
            <span className="text-[9px] font-black uppercase tracking-widest text-white/30 mr-2">Filtros Activos:</span>
            {Object.entries(filtrosAvanzados).map(([key, val]) => {
              if (val === 'todos') return null
              
              let label = val
              if (key === 'tier') {
                const map: Record<string, string> = { bronce: 'Bronze', plata: 'Plata', oro: 'Oro', elite: 'Elite' }
                label = `Tier: ${map[val] || val}`
              } else if (key === 'pago') {
                const map: Record<string, string> = { al_dia: 'Al Día', por_vencer: 'Por Vencer', mora: 'En Mora' }
                label = `Pago: ${map[val] || val}`
              } else if (key === 'actividad') {
                const map: Record<string, string> = { alta: 'Actividad Alta', media: 'Actividad Media', baja: 'Actividad Baja' }
                label = map[val] || val
              } else if (key === 'objetivo') {
                const map: Record<string, string> = { hipertrofia: 'Hipertrofia', perdida_peso: 'Pérdida Peso', salud: 'Salud General', rendimiento: 'Rendimiento' }
                label = `Objetivo: ${map[val] || val}`
              }

              return (
                <span 
                  key={key} 
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-primario/10 border border-brand-primario/20 text-[9px] font-black uppercase tracking-widest text-brand-primario"
                >
                  {label}
                  <button 
                    onClick={() => setFiltrosAvanzados(prev => ({ ...prev, [key]: 'todos' }))}
                    className="hover:bg-brand-primario/20 p-0.5 rounded-full transition-colors"
                  >
                    <X size={10} />
                  </button>
                </span>
              )
            })}
            <button 
              onClick={() => setFiltrosAvanzados({ tier: 'todos', pago: 'todos', actividad: 'todos', objetivo: 'todos' })}
              className="text-[9px] font-black uppercase tracking-widest text-white/40 hover:text-brand-primario transition-colors ml-2"
            >
              Limpiar Todo
            </button>
          </div>
        )}

        {/* Results Counter */}
        <div className="mt-4 text-[9px] font-black uppercase tracking-[0.2em] text-white/30">
          Mostrando {filtrados.length} de {miembros?.length || 0} miembros
        </div>
      </PremiumCard>

      {/* Results Section */}
      <div className="min-h-[400px]">
        <AnimatePresence mode="wait">
          {isLoading ? (
            <div key="loading" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {Array(8).fill(0).map((_, i) => (
                <div key={i} className="h-72 rounded-[32px] bg-white/[0.03] animate-pulse border border-white/5" />
              ))}
            </div>
          ) : filtrados.length > 0 ? (
            <motion.div 
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={cn(
                vistaGrid 
                  ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8"
                  : "space-y-4"
              )}
            >
              {filtrados.map((m: any, idx: number) => (
                vistaGrid ? (
                  <CardMiembroElite 
                    key={m.id} 
                    miembro={m} 
                    index={idx} 
                    onClick={() => router.push(`/miembros/${m.id}`)} 
                    onEdit={() => setMiembroAEditar(m)}
                    onDelete={() => setMiembroAEliminar(m)}
                  />
                ) : (
                  <FilaMiembroElite 
                    key={m.id} 
                    miembro={m} 
                    index={idx} 
                    onClick={() => router.push(`/miembros/${m.id}`)} 
                    onEdit={() => setMiembroAEditar(m)}
                    onDelete={() => setMiembroAEliminar(m)}
                  />
                )
              ))}
            </motion.div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="h-96 flex flex-col items-center justify-center bg-white/[0.02] rounded-[40px] border border-white/5 border-dashed"
            >
              <Users size={48} className="text-white/10 mb-4" />
              <p className="text-sm font-black uppercase tracking-[0.4em] text-white/20">No se encontraron miembros</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ModalEditarPerfil
        isOpen={!!miembroAEditar}
        onClose={() => setMiembroAEditar(null)}
        miembro={miembroAEditar}
        onSuccess={() => mutate()}
      />

      <ModalEliminarMiembro
        isOpen={!!miembroAEliminar}
        onClose={() => setMiembroAEliminar(null)}
        miembro={miembroAEliminar}
        onSuccess={() => mutate()}
      />

      <ModalFiltrosMiembros
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={setFiltrosAvanzados}
        filtros={filtrosAvanzados}
      />
    </div>
  )
}

function CardMiembroElite({ miembro, index, onClick, onEdit, onDelete }: any) {
  const iniciales = miembro.nombre_completo?.split(' ').map((n: string) => n[0]).join('').substring(0, 2) || '?'
  const diasRestantes = miembro.fin_membresia 
    ? Math.ceil((new Date(miembro.fin_membresia).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) 
    : 0
  const diasStr = diasRestantes > 0 ? `${diasRestantes}d` : 'Vencido'
  const riesgo = diasRestantes <= 0 ? 100 : diasRestantes > 30 ? 5 : Math.max(5, 100 - (diasRestantes * 3))
  const colorRiesgo = riesgo > 75 ? 'bg-red-500' : riesgo > 40 ? 'bg-yellow-500' : 'bg-green-500'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="group relative cursor-pointer"
      onClick={onClick}
    >
      <PremiumCard className="p-6 h-full flex flex-col relative overflow-hidden" innerClassName="h-full flex flex-col flex-1" accent={miembro.estado === 'activo' ? 'primario' : 'terciario'} hover={false}>
        {/* Glow de fondo para darle un look premium */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-[#C1F429]/5 rounded-full blur-[50px] pointer-events-none group-hover:bg-[#C1F429]/10 transition-colors duration-500" />
        
        {/* Encabezado: Avatar, Tier y Estado */}
        <div className="flex items-start justify-between mb-6 relative z-10">
          <div className="relative">
            <div className="w-16 h-16 rounded-[20px] bg-black/40 border border-white/10 overflow-hidden flex items-center justify-center group-hover:border-[#C1F429]/50 transition-all shadow-xl">
              {miembro.url_avatar ? (
                <img src={miembro.url_avatar} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700" alt="" />
              ) : (
                <span className="text-xl font-black italic text-[#C1F429]">{iniciales}</span>
              )}
            </div>
            <div className={cn(
              "absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-black",
              miembro.estado === 'activo' ? "bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]" : "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]"
            )} />
          </div>
          <div className="text-right">
            <span className="inline-block px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/60 mb-2">
              {miembro.tier || 'Bronze'}
            </span>
            <p className={cn(
              "text-[10px] font-black uppercase tracking-widest",
              miembro.estado === 'activo' ? "text-green-500" : "text-red-500"
            )}>{miembro.estado}</p>
          </div>
        </div>

        {/* Info Personal */}
        <div className="space-y-1 mb-8 relative z-10 text-center">
          <h3 className="text-lg font-black italic uppercase tracking-tighter text-white group-hover:text-[#C1F429] transition-colors truncate">
            {miembro.nombre_completo}
          </h3>
          <p className="text-[10px] font-mono font-bold text-[#C1F429]/80 truncate tracking-widest mb-1">
            {miembro.codigo_miembro || 'GYM-N/A'}
          </p>
          <p className="text-[9px] font-bold text-white/30 truncate">{miembro.email || 'Sin correo registrado'}</p>
        </div>

        {/* Métricas: Visitas, Plan, Días */}
        <div className="grid grid-cols-3 mb-8 relative z-10 border border-white/10 rounded-2xl overflow-hidden bg-black/40 backdrop-blur-md">
          <div className="p-3 border-r border-white/10 flex flex-col items-center justify-center text-center">
            <span className="text-[8px] font-black uppercase tracking-widest text-white/30 mb-1">Visitas</span>
            <span className="text-sm font-black italic text-white">{miembro.total_visitas || 0}</span>
          </div>
          <div className="p-3 border-r border-white/10 flex flex-col items-center justify-center text-center">
            <span className="text-[8px] font-black uppercase tracking-widest text-white/30 mb-1">Plan</span>
            <span className="text-xs font-black italic text-white truncate max-w-full">{miembro.nombre_plan || 'Básico'}</span>
          </div>
          <div className="p-3 flex flex-col items-center justify-center text-center">
            <span className="text-[8px] font-black uppercase tracking-widest text-white/30 mb-1">Días</span>
            <span className={cn("text-sm font-black italic truncate", diasRestantes > 0 ? "text-white" : "text-red-500")}>
              {diasStr}
            </span>
          </div>
        </div>

        {/* Nivel de Riesgo (Progress Bar) */}
        <div className="mb-8 relative z-10">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[9px] font-black uppercase tracking-widest text-white/50">Nivel de Riesgo</span>
            <span className="text-[10px] font-black italic text-white">{riesgo}%</span>
          </div>
          <div className="h-1.5 w-full bg-black/50 rounded-full overflow-hidden border border-white/5">
            <motion.div 
              initial={{ width: 0 }}
              whileInView={{ width: `${riesgo}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className={cn("h-full rounded-full shadow-[0_0_10px_currentColor]", colorRiesgo)} 
            />
          </div>
        </div>

        {/* Acciones */}
        <div className="mt-auto flex items-center gap-2 relative z-10 pt-4 border-t border-white/5">
          <button 
            className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-[#C1F429] text-white/60 hover:text-black text-[10px] font-black uppercase tracking-widest transition-all border border-white/10 hover:border-[#C1F429] hover:shadow-[0_0_20px_rgba(193,244,41,0.3)]"
          >
            Ver Perfil
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            className="w-11 h-11 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all text-white/50 hover:text-white"
          >
            <Edit3 size={14} />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="w-11 h-11 flex items-center justify-center rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition-all text-red-500"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </PremiumCard>
    </motion.div>
  )
}

function FilaMiembroElite({ miembro, index, onClick, onEdit, onDelete }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.03 }}
      onClick={onClick}
      className="group cursor-pointer"
    >
      <PremiumCard className="p-4" hover={false}>
        <div className="flex items-center gap-6">
          <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-white/10 shrink-0 overflow-hidden">
            {miembro.url_avatar ? (
              <img src={miembro.url_avatar} className="w-full h-full object-cover" alt="" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-white/5">
                <span className="text-sm font-black italic">{miembro.nombre_completo?.[0] || '?'}</span>
              </div>
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-black uppercase tracking-tight text-white group-hover:text-brand-primario transition-colors truncate">
              {miembro.nombre_completo}
            </h3>
            <p className="text-[9px] font-mono text-white/20 uppercase tracking-widest">{miembro.codigo_miembro}</p>
          </div>

          <div className="hidden lg:block w-48">
            <p className="text-[9px] font-black text-white/20 uppercase tracking-widest mb-1">Membresía</p>
            <p className="text-[10px] font-black text-brand-terciario uppercase">Black Elite Plan</p>
          </div>

          <div className="hidden sm:block w-32 text-center">
            <div className={cn(
              "inline-flex px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border",
              miembro.estado === 'activo' ? "bg-green-500/10 text-green-500 border-green-500/20" : "bg-red-500/10 text-red-500 border-red-500/20"
            )}>
              {miembro.estado}
            </div>
          </div>

          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
            <button 
              onClick={(e) => { e.stopPropagation(); onEdit(); }}
              className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-white/50 hover:text-white transition-all"
            >
              <Edit3 size={16} />
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              className="w-10 h-10 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 flex items-center justify-center text-red-500 transition-all"
            >
              <Trash2 size={16} />
            </button>
            <div className="w-10 h-10 rounded-xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center text-brand-primario ml-2">
              <ChevronRight size={18} />
            </div>
          </div>
        </div>
      </PremiumCard>
    </motion.div>
  )
}
