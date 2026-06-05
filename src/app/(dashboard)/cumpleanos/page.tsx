'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Cake, Calendar, PartyPopper, Star, Users, Bell, Search, Filter, ChevronRight } from 'lucide-react'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { useAuthStore } from '@/store/useAuthStore'
import { SEO } from '@/components/shared/SEO'
import { PremiumCard } from '@/components/shared/PremiumCard'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

interface CumpleaneroItem {
  id: string
  nombre_completo: string
  email: string
  telefono?: string
  rol: string
  fecha_nacimiento: string
  url_avatar?: string
  color_perfil?: string
  dias_para_cumpleanos: number
  edad?: number
}

const FILTROS = ['hoy', 'semana', 'mes'] as const
type Filtro = typeof FILTROS[number]

const LABEL_FILTRO: Record<Filtro, string> = {
  hoy: 'Hoy',
  semana: 'Esta semana',
  mes: 'Este mes'
}

const ROL_LABEL: Record<string, string> = {
  miembro: 'MIEMBRO',
  entrenador: 'ENTRENADOR',
  admin: 'ADMIN',
  recepcionista: 'RECEPCIONISTA',
  super_admin: 'SUPER ADMIN'
}

const ROL_COLOR: Record<string, string> = {
  miembro: 'text-[#C1F429] bg-[#C1F429]/10 border-[#C1F429]/20',
  entrenador: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  admin: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
  recepcionista: 'text-orange-400 bg-orange-400/10 border-orange-400/20',
  super_admin: 'text-red-400 bg-red-400/10 border-red-400/20',
}

function calcularDiasParaCumpleanos(fechaNacimiento: string): number {
  const hoy = new Date()
  const nacimiento = new Date(fechaNacimiento)
  const estéAño = new Date(hoy.getFullYear(), nacimiento.getMonth(), nacimiento.getDate())
  const proximoAño = new Date(hoy.getFullYear() + 1, nacimiento.getMonth(), nacimiento.getDate())
  
  if (estéAño < hoy) {
    return Math.ceil((proximoAño.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24))
  }
  return Math.ceil((estéAño.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24))
}

function calcularEdad(fechaNacimiento: string): number {
  const hoy = new Date()
  const nacimiento = new Date(fechaNacimiento)
  let edad = hoy.getFullYear() - nacimiento.getFullYear()
  const m = hoy.getMonth() - nacimiento.getMonth()
  if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) edad--
  return edad
}

function esCumpleanos(fechaNacimiento: string, dias: number): boolean {
  const d = calcularDiasParaCumpleanos(fechaNacimiento)
  return d <= dias
}

export default function PaginaCumpleanos() {
  const { perfil } = useAuthStore()
  const gimnasio_id = perfil?.gimnasio_id

  const [todos, setTodos] = useState<CumpleaneroItem[]>([])
  const [cargando, setCargando] = useState(true)
  const [filtro, setFiltro] = useState<Filtro>('mes')
  const [busqueda, setBusqueda] = useState('')

  useEffect(() => {
    if (gimnasio_id) cargarCumpleaneros()
  }, [gimnasio_id])

  async function cargarCumpleaneros() {
    setCargando(true)
    try {
      const supabase = crearClienteSupabase()

      // Traer perfiles con fecha_nacimiento (todos los roles del gimnasio)
      const { data: perfilesData, error: perfilesError } = await supabase
        .from('perfiles')
        .select('id, nombre_completo, email, telefono, rol, fecha_nacimiento, url_avatar, color_perfil')
        .eq('gimnasio_id', gimnasio_id!)
        .eq('esta_activo', true)
        .not('fecha_nacimiento', 'is', null)

      if (perfilesError) throw perfilesError

      // También buscar en tabla miembros (fecha_nacimiento)
      const { data: miembrosData, error: miembrosError } = await supabase
        .from('miembros')
        .select(`
          id,
          fecha_nacimiento,
          perfil_id,
          perfiles!miembros_perfil_id_fkey (id, nombre_completo, email, telefono, rol, url_avatar, color_perfil)
        `)
        .eq('gimnasio_id', gimnasio_id!)
        .not('fecha_nacimiento', 'is', null)

      if (miembrosError) throw miembrosError

      const items: CumpleaneroItem[] = []
      const idsAgregados = new Set<string>()

      // Procesar perfiles con fecha_nacimiento directa
      for (const p of (perfilesData || [])) {
        if (!p.fecha_nacimiento) continue
        idsAgregados.add(p.id)
        items.push({
          id: p.id,
          nombre_completo: p.nombre_completo,
          email: p.email,
          telefono: p.telefono,
          rol: p.rol,
          fecha_nacimiento: p.fecha_nacimiento,
          url_avatar: p.url_avatar,
          color_perfil: p.color_perfil,
          dias_para_cumpleanos: calcularDiasParaCumpleanos(p.fecha_nacimiento),
          edad: calcularEdad(p.fecha_nacimiento) + 1 // próxima edad
        })
      }

      // Agregar miembros con fecha_nacimiento en tabla miembros (si no están ya)
      for (const m of (miembrosData || [])) {
        if (!m.fecha_nacimiento) continue
        const perfil = Array.isArray(m.perfiles) ? m.perfiles[0] : m.perfiles
        if (!perfil || idsAgregados.has(perfil.id)) continue
        idsAgregados.add(perfil.id)
        items.push({
          id: perfil.id,
          nombre_completo: perfil.nombre_completo,
          email: perfil.email,
          telefono: perfil.telefono,
          rol: perfil.rol,
          fecha_nacimiento: m.fecha_nacimiento,
          url_avatar: perfil.url_avatar,
          color_perfil: perfil.color_perfil,
          dias_para_cumpleanos: calcularDiasParaCumpleanos(m.fecha_nacimiento),
          edad: calcularEdad(m.fecha_nacimiento) + 1
        })
      }

      // Ordenar por días restantes
      items.sort((a, b) => a.dias_para_cumpleanos - b.dias_para_cumpleanos)
      setTodos(items)
    } catch (err: any) {
      toast.error('Error al cargar cumpleaños: ' + err.message)
    } finally {
      setCargando(false)
    }
  }

  const diasLimite = filtro === 'hoy' ? 0 : filtro === 'semana' ? 7 : 31

  const filtrados = todos.filter(item => {
    const dentroDeRango = item.dias_para_cumpleanos <= diasLimite
    const coincideBusqueda = !busqueda || item.nombre_completo.toLowerCase().includes(busqueda.toLowerCase())
    return dentroDeRango && coincideBusqueda
  })

  const hoy = filtrados.filter(i => i.dias_para_cumpleanos === 0)
  const proximos = filtrados.filter(i => i.dias_para_cumpleanos > 0)

  return (
    <div className="space-y-10 max-w-7xl mx-auto pb-20">
      <SEO
        title="Cumpleaños — Zenith CRM"
        description="Módulo de cumpleaños: miembros, entrenadores y staff con su fecha especial"
      />

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20 shadow-[0_0_20px_rgba(193,244,41,0.1)]">
              <Cake size={24} className="text-brand-primario" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">CRM Automatizado</p>
              <h2 className="text-xs font-bold text-brand-primario/60 uppercase tracking-widest">Celebraciones</h2>
            </div>
          </div>
          <h1 className="text-7xl lg:text-8xl font-black italic uppercase tracking-tighter leading-[0.8] text-white">
            CUMPLE<span className="text-brand-primario">AÑOS</span>
          </h1>
          <p className="text-white/30 text-sm font-bold mt-4 uppercase tracking-widest">
            Todos los roles — Miembros, Entrenadores y Staff
          </p>
        </motion.div>

        {/* Stats rápidos */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex gap-4"
        >
          <div className="px-8 py-5 bg-brand-primario/10 rounded-[2rem] border border-brand-primario/20 text-center">
            <p className="text-4xl font-black italic text-brand-primario">{todos.filter(i => i.dias_para_cumpleanos === 0).length}</p>
            <p className="text-[9px] font-black uppercase tracking-widest text-white/40 mt-1">Hoy</p>
          </div>
          <div className="px-8 py-5 bg-white/[0.03] rounded-[2rem] border border-white/5 text-center">
            <p className="text-4xl font-black italic text-white">{todos.filter(i => i.dias_para_cumpleanos <= 7).length}</p>
            <p className="text-[9px] font-black uppercase tracking-widest text-white/40 mt-1">Esta Semana</p>
          </div>
          <div className="px-8 py-5 bg-white/[0.03] rounded-[2rem] border border-white/5 text-center">
            <p className="text-4xl font-black italic text-white">{todos.filter(i => i.dias_para_cumpleanos <= 31).length}</p>
            <p className="text-[9px] font-black uppercase tracking-widest text-white/40 mt-1">Este Mes</p>
          </div>
        </motion.div>
      </div>

      {/* Toolbar */}
      <PremiumCard className="p-4" accent="primario">
        <div className="flex flex-col lg:flex-row items-center gap-4">
          {/* Búsqueda */}
          <div className="relative flex-1 group w-full">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-brand-primario transition-colors" size={18} />
            <input
              placeholder="BUSCAR POR NOMBRE..."
              className="w-full h-14 pl-16 pr-8 bg-white/[0.02] border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 transition-all text-xs font-black uppercase tracking-widest text-white placeholder:text-white/10"
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
            />
          </div>

          {/* Filtro temporal */}
          <div className="flex items-center gap-2 bg-black/40 p-1.5 rounded-[20px] border border-white/5">
            {FILTROS.map(f => (
              <button
                key={f}
                onClick={() => setFiltro(f)}
                className={cn(
                  "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap",
                  filtro === f ? "bg-brand-primario text-black shadow-xl" : "text-white/30 hover:text-white/60"
                )}
              >
                {LABEL_FILTRO[f]}
              </button>
            ))}
          </div>

          {/* Actualizar */}
          <button
            onClick={cargarCumpleaneros}
            className="h-14 px-6 rounded-2xl bg-brand-primario/10 border border-brand-primario/20 text-brand-primario text-[10px] font-black uppercase tracking-widest hover:bg-brand-primario hover:text-black transition-all"
          >
            Actualizar
          </button>
        </div>
      </PremiumCard>

      {/* Cumpleaños HOY */}
      <AnimatePresence>
        {hoy.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-brand-primario flex items-center justify-center shadow-[0_0_20px_rgba(193,244,41,0.5)]">
                <PartyPopper size={20} className="text-black" />
              </div>
              <h3 className="text-2xl font-black italic uppercase tracking-tighter text-brand-primario">¡Hoy es su día!</h3>
              <div className="flex-1 h-px bg-brand-primario/20" />
              <span className="text-brand-primario font-black text-sm">{hoy.length}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {hoy.map((item, i) => (
                <TarjetaCumpleanero key={item.id} item={item} index={i} esHoy />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Próximos cumpleaños */}
      <div className="space-y-4">
        {proximos.length > 0 && (
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
              <Calendar size={20} className="text-white/40" />
            </div>
            <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white/60">Próximos</h3>
            <div className="flex-1 h-px bg-white/5" />
            <span className="text-white/30 font-black text-sm">{proximos.length}</span>
          </div>
        )}

        {cargando ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {Array(6).fill(0).map((_, i) => (
              <div key={i} className="h-48 rounded-[28px] bg-white/[0.03] animate-pulse border border-white/5" />
            ))}
          </div>
        ) : filtrados.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="h-80 flex flex-col items-center justify-center bg-white/[0.02] rounded-[40px] border border-white/5 border-dashed gap-4"
          >
            <Cake size={48} className="text-white/10" />
            <p className="text-sm font-black uppercase tracking-[0.4em] text-white/20">
              {filtro === 'hoy' ? 'No hay cumpleaños hoy' : `Sin cumpleaños en ${LABEL_FILTRO[filtro].toLowerCase()}`}
            </p>
            <p className="text-xs text-white/10 font-bold">
              Asegúrate de registrar las fechas de nacimiento de miembros y staff
            </p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {proximos.map((item, i) => (
              <TarjetaCumpleanero key={item.id} item={item} index={i} esHoy={false} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function TarjetaCumpleanero({ item, index, esHoy }: { item: CumpleaneroItem, index: number, esHoy: boolean }) {
  const iniciales = item.nombre_completo.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
  const rolColor = ROL_COLOR[item.rol] || 'text-white/40 bg-white/5 border-white/10'
  const fechaFormateada = new Date(item.fecha_nacimiento + 'T12:00:00').toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'long'
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <div className={cn(
        "relative rounded-[28px] border overflow-hidden transition-all duration-500 group",
        esHoy
          ? "bg-brand-primario/5 border-brand-primario/30 shadow-[0_0_40px_rgba(193,244,41,0.1)] hover:shadow-[0_0_60px_rgba(193,244,41,0.2)]"
          : "bg-[#030303] border-white/5 hover:border-white/10"
      )}>
        {esHoy && (
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-brand-primario via-brand-primario/50 to-transparent" />
        )}

        <div className="p-6 flex items-start gap-4">
          {/* Avatar */}
          <div className="relative shrink-0">
            <div className={cn(
              "w-16 h-16 rounded-[20px] flex items-center justify-center border-2 overflow-hidden",
              esHoy ? "border-brand-primario/50 shadow-[0_0_20px_rgba(193,244,41,0.3)]" : "border-white/10"
            )}
              style={{ background: item.color_perfil ? `${item.color_perfil}15` : '#111' }}
            >
              {item.url_avatar ? (
                <img src={item.url_avatar} alt={item.nombre_completo} className="w-full h-full object-cover" />
              ) : (
                <span className="text-xl font-black italic" style={{ color: item.color_perfil || '#C1F429' }}>
                  {iniciales}
                </span>
              )}
            </div>
            {esHoy && (
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-brand-primario flex items-center justify-center shadow-[0_0_10px_rgba(193,244,41,0.5)] animate-bounce">
                <span className="text-xs">🎂</span>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h4 className={cn(
              "font-black italic uppercase tracking-tighter text-base leading-tight truncate",
              esHoy ? "text-white" : "text-white/80"
            )}>
              {item.nombre_completo}
            </h4>

            <div className="flex items-center gap-2 mt-1">
              <span className={cn("text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border", rolColor)}>
                {ROL_LABEL[item.rol] || item.rol}
              </span>
              {item.edad && (
                <span className="text-[9px] font-black text-white/30 uppercase tracking-widest">
                  Cumple {item.edad} años
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-3">
              <Calendar size={12} className={esHoy ? "text-brand-primario" : "text-white/30"} />
              <span className={cn(
                "text-[10px] font-bold capitalize",
                esHoy ? "text-brand-primario" : "text-white/40"
              )}>
                {esHoy ? `¡HOY — ${fechaFormateada}!` : fechaFormateada}
              </span>
            </div>

            {!esHoy && (
              <div className="mt-2 flex items-center gap-1.5">
                <div className="h-1.5 flex-1 bg-white/5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-primario/40 rounded-full transition-all"
                    style={{ width: `${Math.max(5, 100 - (item.dias_para_cumpleanos / 365) * 100)}%` }}
                  />
                </div>
                <span className="text-[9px] font-black text-white/30 whitespace-nowrap">
                  en {item.dias_para_cumpleanos}d
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
