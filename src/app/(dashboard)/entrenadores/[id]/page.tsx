'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronLeft, Mail, Phone, Dumbbell, Award, ShieldCheck, Edit3,
  Trash2, Users, Calendar, Target, Zap, Star, BookOpen, PlayCircle,
  MessageSquare, CheckCircle2, Clock, TrendingUp, Activity, User, Smartphone
} from 'lucide-react'
import { trainerService } from '@/modules/trainers/services/trainerService'
import { Trainer } from '@/modules/trainers/types'
import GlassCard from '@/components/shared/GlassCard'
import { SEO } from '@/components/shared/SEO'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { useAuthStore } from '@/store/useAuthStore'
import { ModalConfirmacionEliminar } from '@/components/modals/ModalConfirmacionEliminar'
import { ModalEditarPerfilEntrenador } from '@/components/modals/ModalEditarPerfilEntrenador'
import { ModalAsignarRutina } from '@/components/modals/ModalAsignarRutina'
import { ModalAsignarRutinaAMiembro } from '@/components/modals/ModalAsignarRutinaAMiembro'
import { ModalHabilitarAccesoApp } from '@/components/modals/ModalHabilitarAccesoApp'
import RutinaPlantillaCard from '@/components/training/RutinaPlantillaCard'

type TabType = 'resumen' | 'miembros' | 'clases' | 'rutinas'

export default function PerfilEntrenador({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const { perfil: perfilAuth } = useAuthStore()
  const supabase = crearClienteSupabase()

  const unwrapped = use(params)
  const trainerId = unwrapped.id

  const [trainer, setTrainer] = useState<Trainer | null>(null)
  const [cargando, setCargando] = useState(true)
  const [tab, setTab] = useState<TabType>('resumen')
  const [miembros, setMiembros] = useState<any[]>([])
  const [clases, setClases] = useState<any[]>([])
  const [rutinas, setRutinas] = useState<any[]>([])
  const [cargandoTab, setCargandoTab] = useState(false)
  const [modalEliminar, setModalEliminar] = useState(false)
  const [toggleando, setToggleando] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [modalAsignarRutinaAbierto, setModalAsignarRutinaAbierto] = useState(false)
  const [rutinaParaAsignar, setRutinaParaAsignar] = useState<any>(null)
  const [modalAsignarAMiembroAbierto, setModalAsignarAMiembroAbierto] = useState(false)
  const [miembroParaRutina, setMiembroParaRutina] = useState<{ id: string; nombre: string } | null>(null)
  const [modalHabilitarAcceso, setModalHabilitarAcceso] = useState(false)

  const cargarTrainer = async () => {
    try {
      setCargando(true)
      const data = await trainerService.getById(trainerId)
      setTrainer(data)
    } catch (err: any) {
      toast.error('No se pudo cargar el perfil del entrenador')
      router.back()
    } finally {
      setCargando(false)
    }
  }

  const cargarDatosTab = async (tabActual: TabType) => {
    if (!trainer || !perfilAuth?.gimnasio_id) return
    setCargandoTab(true)
    try {
      if (tabActual === 'miembros') {
        const data = await trainerService.getMiembrosAsignados(trainer.perfil_id, perfilAuth.gimnasio_id)
        setMiembros(data)
      } else if (tabActual === 'clases') {
        const data = await trainerService.getClasesImpartidas(trainer.perfil_id)
        setClases(data)
      } else if (tabActual === 'rutinas') {
        const [dataRutinas, dataMiembros] = await Promise.all([
          trainerService.getRutinasCreadas(perfilAuth.gimnasio_id),
          trainerService.getMiembrosAsignados(trainer!.perfil_id, perfilAuth.gimnasio_id),
        ])
        setRutinas(dataRutinas)
        setMiembros(dataMiembros)
      }
    } catch (err: any) {
      const msg = err?.message || err?.details || 'Error desconocido';
      console.error('Error cargando datos del tab:', msg, err);
    } finally {
      setCargandoTab(false)
    }
  }

  useEffect(() => { cargarTrainer() }, [trainerId])
  useEffect(() => { if (trainer) cargarDatosTab(tab) }, [tab, trainer])

  const handleToggleActivo = async () => {
    if (!trainer) return
    const estadoActual = trainer.perfil?.esta_activo ?? false
    setToggleando(true)
    try {
      await trainerService.update(trainer.id, { esta_activo: !estadoActual })
      setTrainer({
        ...trainer,
        perfil: { ...trainer.perfil!, esta_activo: !estadoActual }
      })
      toast.success(estadoActual ? 'Entrenador marcado como inactivo' : 'Entrenador activado ✓')
    } catch (err: any) {
      const msg = err?.message || err?.details || 'Error al cambiar estado';
      console.error('Toggle activo error:', msg);
      toast.error(msg)
    } finally {
      setToggleando(false)
    }
  }

  const handleEliminar = async () => {
    if (!trainer) return
    try {
      await trainerService.softDelete(trainer.id)
      toast.success('Entrenador eliminado correctamente')
      router.push('/entrenadores')
    } catch {
      toast.error('Error al eliminar entrenador')
    }
  }

  const handleWhatsApp = () => {
    if (!trainer?.perfil?.telefono) {
      toast.error('Este entrenador no tiene teléfono registrado')
      return
    }
    const phone = trainer.perfil.telefono.replace(/\D/g, '')
    window.open(`https://wa.me/${phone}`, '_blank')
  }

  const handleHabilitarAcceso = async (password: string) => {
    if (!trainer?.perfil?.email || !trainer?.perfil_id || !perfilAuth?.gimnasio_id) {
      toast.error('El entrenador necesita un correo para habilitar el acceso')
      throw new Error('Sin email')
    }

    const resp = await fetch('/api/perfiles/habilitar-acceso', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        perfil_id: trainer.perfil_id,
        rol: 'entrenador',
        email: trainer.perfil.email,
        nombre_completo: trainer.perfil.nombre_completo || nombre,
        gimnasio_id: perfilAuth?.gimnasio_id,
        telefono: trainer.perfil.telefono,
        password,
      }),
    })

    const data = await resp.json()
    if (!resp.ok) {
      toast.error(data.error || 'No se pudo habilitar el acceso')
      throw new Error(data.error || 'No se pudo habilitar el acceso')
    }

    toast.success('Acceso habilitado. El entrenador puede ingresar a la app.')
  }

  if (cargando) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-16 h-16 rounded-full border-4 border-white/5 border-t-brand-primario animate-spin" />
        <p className="text-xs font-black uppercase tracking-[0.4em] opacity-30">Cargando perfil...</p>
      </div>
    )
  }

  if (!trainer) return null

  const nombre = trainer.perfil?.nombre_completo || 'Sin nombre'
  const iniciales = nombre.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase()

  const TABS: { key: TabType; label: string; icon: any }[] = [
    { key: 'resumen', label: 'Resumen', icon: Star },
    { key: 'miembros', label: 'Miembros', icon: Users },
    { key: 'clases', label: 'Clases', icon: Calendar },
    { key: 'rutinas', label: 'Rutinas', icon: Dumbbell },
  ]

  return (
    <div className="space-y-8 max-w-[1400px] mx-auto pb-24 animate-fade-up">
      <SEO title={`${nombre} | Perfil Entrenador`} description={`Perfil del entrenador ${nombre}`} />

      {/* Back */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-2 text-sm font-bold text-white/40 hover:text-white transition-colors group"
      >
        <ChevronLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
        Volver a entrenadores
      </button>

      {/* ── HERO CARD ── */}
      <GlassCard className="relative overflow-hidden p-8 md:p-10 border-white/5">
        {/* Ambient lights */}
        <div className="absolute top-0 right-0 w-[40%] h-[60%] bg-brand-primario/5 blur-[120px] -z-0 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[30%] h-[40%] bg-brand-terciario/5 blur-[100px] -z-0 pointer-events-none" />
        {/* Matrix grid */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:24px_24px] opacity-40 -z-0 pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr_auto] gap-10 items-center relative z-20">

          {/* Col 1: Avatar */}
          <div className="w-32 h-32 md:w-40 md:h-40 relative shrink-0 mx-auto lg:mx-0">
            <div className="w-full h-full rounded-[2.5rem] bg-black/60 border border-white/10 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex items-center justify-center relative group/avatar">
              <div className="absolute inset-0 bg-gradient-to-tr from-brand-primario/10 to-transparent opacity-0 group-hover/avatar:opacity-100 transition-opacity" />
              {trainer.perfil?.url_avatar ? (
                <img src={trainer.perfil.url_avatar} className="w-full h-full object-cover" alt={nombre} />
              ) : (
                <span className="text-5xl font-black italic text-brand-primario relative z-10">{iniciales}</span>
              )}
            </div>
            {/* Active dot */}
            <div className={cn(
              "absolute bottom-2 right-2 w-6 h-6 rounded-full border-4 border-[#0a0a0a]",
              trainer.perfil?.esta_activo ? "bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.6)] animate-pulse" : "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.4)]"
            )} />
          </div>

          {/* Col 2: Info principal & Acciones */}
          <div className="flex flex-col gap-6 justify-center text-center lg:text-left">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
                <h2 className="text-3xl md:text-4xl font-black uppercase italic tracking-tighter leading-none text-white drop-shadow-2xl">
                  {nombre}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {trainer.especialidad && (
                    <span className="px-3 py-1 bg-brand-primario/10 border border-brand-primario/25 rounded-full text-[10px] font-black uppercase tracking-[0.2em] text-brand-primario font-mono">
                      {trainer.especialidad}
                    </span>
                  )}
                  <span className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border flex items-center gap-1.5",
                    trainer.perfil?.esta_activo
                      ? "bg-green-500/10 text-green-500 border-green-500/20"
                      : "bg-red-500/10 text-red-500 border-red-500/20"
                  )}>
                    <div className={cn("w-1.5 h-1.5 rounded-full", trainer.perfil?.esta_activo ? "bg-green-500 animate-pulse" : "bg-red-500")} />
                    {trainer.perfil?.esta_activo ? 'Staff Activo' : 'Inactivo'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-8 gap-y-3 text-sm font-bold text-white/40">
                {trainer.perfil?.email && (
                  <span className="flex items-center gap-2 hover:text-white transition-colors cursor-pointer"
                    onClick={() => { navigator.clipboard.writeText(trainer.perfil!.email); toast.success('Email copiado') }}>
                    <Mail size={16} className="text-brand-primario" /> {trainer.perfil.email}
                  </span>
                )}
                {trainer.perfil?.telefono && (
                  <span className="flex items-center gap-2 hover:text-white transition-colors">
                    <Phone size={16} className="text-brand-primario" /> {trainer.perfil.telefono}
                  </span>
                )}
                <span className="flex items-center gap-2 hover:text-white transition-colors">
                  <Clock size={16} className="text-brand-primario" />
                  Desde {format(new Date(trainer.creado_en), 'MMM yyyy', { locale: es })}
                </span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 mt-2">
              <button
                onClick={handleWhatsApp}
                className="btn-zenith text-xs h-11 px-8 shadow-[0_10px_20px_rgba(193,244,41,0.15)] active:scale-95 flex items-center gap-2"
              >
                <MessageSquare size={16} /> Mensaje
              </button>
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="btn-zenith-outline text-xs h-11 px-5 bg-white/5 hover:bg-white/10 flex items-center gap-2 border-white/10"
              >
                <Edit3 size={16} /> Editar
              </button>
              <button
                onClick={() => setModalHabilitarAcceso(true)}
                className="btn-zenith-outline text-xs h-11 px-5 bg-white/5 hover:bg-white/10 flex items-center gap-2 border-white/10"
              >
                <Smartphone size={16} /> Acceso App
              </button>
              <button
                onClick={handleToggleActivo}
                disabled={toggleando}
                className={cn(
                  "btn-zenith-outline text-xs h-11 px-5 flex items-center gap-2",
                  trainer.perfil?.esta_activo
                    ? "bg-white/5 hover:bg-red-500/10 hover:text-red-500 hover:border-red-500/25 text-white/50 border-white/10"
                    : "bg-white/5 hover:bg-green-500/10 hover:text-green-500 hover:border-green-500/25 text-white/50 border-white/10"
                )}
              >
                <CheckCircle2 size={16} className={trainer.perfil?.esta_activo ? "" : "text-green-500"} />
                {trainer.perfil?.esta_activo ? 'Desactivar' : 'Activar'}
              </button>
              <button
                onClick={() => setModalEliminar(true)}
                className="flex items-center justify-center h-11 w-11 rounded-2xl bg-red-500/10 hover:bg-red-500 hover:text-white transition-all text-red-500 border border-red-500/20 group/del"
              >
                <Trash2 size={20} className="group-hover/del:scale-110 transition-transform" />
              </button>
            </div>
          </div>

          {/* Col 3: Side stats card (Replaces Plan Activo) */}
          <div className="bg-[#0a0a0a] rounded-[2rem] p-6 border border-white/5 min-w-[240px] shrink-0 h-full flex flex-col transition-all duration-300 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none" />
            <div className="relative z-10">
              <div className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-primario/60 mb-6">Stats del Entrenador</div>
              
              <div className="space-y-4">
                {[
                  { label: 'Miembros Asignados', val: miembros.length || '—', icon: Users },
                  { label: 'Clases Impartidas', val: clases.length || '—', icon: Calendar },
                  { label: 'Rutinas Creadas', val: rutinas.length || '—', icon: Dumbbell },
                ].map((s, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-brand-primario shrink-0">
                      <s.icon size={16} />
                    </div>
                    <div>
                      <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest">{s.label}</p>
                      <p className="text-xl font-black italic text-white leading-none mt-1">{s.val}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* ── TABS ── */}
      <div>
        <div className="flex gap-2 bg-black/20 p-1.5 rounded-2xl border border-white/5 mb-6 overflow-x-auto no-scrollbar">
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "px-6 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap",
                tab === t.key
                  ? "bg-brand-primario text-black shadow-[0_0_15px_rgba(193,244,41,0.2)]"
                  : "text-white/40 hover:text-white hover:bg-white/5"
              )}
            >
              <t.icon size={14} />
              {t.label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >

            {/* ── RESUMEN ── */}
            {tab === 'resumen' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Bio */}
                <GlassCard className="p-8 border-white/5 bg-black/25 space-y-6">
                  <h3 className="text-sm font-black italic uppercase tracking-widest flex items-center justify-center gap-2">
                    <User size={16} className="text-brand-primario" /> Biografía
                  </h3>
                  {trainer.bio ? (
                    <div className="py-3 text-center border-t border-b border-brand-primario/10 bg-brand-primario/5 rounded-xl px-4">
                      <p className="text-sm text-white/70 leading-relaxed italic">"{trainer.bio}"</p>
                    </div>
                  ) : (
                    <div className="text-center py-8 opacity-30 flex flex-col items-center justify-center">
                      <BookOpen size={36} className="mb-3" />
                      <p className="text-xs font-bold uppercase tracking-widest">Sin biografía registrada</p>
                    </div>
                  )}

                  {/* Info Grid */}
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
                    {[
                      { label: 'Especialidad', val: trainer.especialidad || 'General', icon: Target },
                      { label: 'Estado', val: trainer.perfil?.esta_activo ? 'Activo' : 'Inactivo', icon: Activity },
                      { label: 'Miembro desde', val: format(new Date(trainer.creado_en), 'MMM yyyy', { locale: es }), icon: Clock },
                      { label: 'Certificaciones', val: `${trainer.certificaciones?.length || 0} cert.`, icon: Award },
                    ].map((item, i) => (
                      <div key={i} className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex flex-col items-center justify-center text-center hover:bg-white/[0.04] hover:border-brand-primario/20 transition-all cursor-default">
                        <div className="flex items-center gap-1.5 mb-2">
                          <item.icon size={12} className="text-brand-primario" />
                          <p className="text-[8px] font-black uppercase tracking-widest text-white/40">{item.label}</p>
                        </div>
                        <p className="text-sm font-black text-white capitalize">{item.val}</p>
                      </div>
                    ))}
                  </div>
                </GlassCard>

                {/* Certificaciones */}
                <GlassCard className="p-8 border-white/5 bg-black/25 space-y-6">
                  <h3 className="text-sm font-black italic uppercase tracking-widest flex items-center gap-2">
                    <Award size={16} className="text-brand-primario" /> Credenciales y Certificaciones
                  </h3>
                  {trainer.certificaciones && trainer.certificaciones.length > 0 ? (
                    <div className="space-y-3">
                      {trainer.certificaciones.map((cert: string, i: number) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.08 }}
                          className="flex items-center gap-4 p-4 bg-white/[0.02] border border-white/5 rounded-2xl hover:border-brand-primario/20 transition-all group"
                        >
                          <div className="w-10 h-10 rounded-xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center text-brand-primario shrink-0 group-hover:scale-110 transition-transform">
                            <ShieldCheck size={18} />
                          </div>
                          <div>
                            <p className="text-sm font-black text-white uppercase tracking-wide">{cert}</p>
                            <p className="text-[9px] text-white/30 font-bold uppercase tracking-widest mt-0.5">Certificación Profesional</p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10 opacity-30">
                      <Award size={40} className="mx-auto mb-3" />
                      <p className="text-xs font-bold uppercase tracking-widest">Sin certificaciones registradas</p>
                    </div>
                  )}

                  {/* Performance mini-stats */}
                  <div className="pt-4 border-t border-white/5">
                    <p className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 mb-4">Métricas de Desempeño</p>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { label: 'Eficiencia', val: '94%', color: 'text-brand-primario' },
                        { label: 'Retención', val: '87%', color: 'text-blue-400' },
                        { label: 'Satisfacción', val: '4.8★', color: 'text-yellow-400' },
                      ].map((m, i) => (
                        <div key={i} className="bg-white/[0.02] border border-white/5 rounded-xl p-3 text-center">
                          <p className={cn("text-xl font-black italic", m.color)}>{m.val}</p>
                          <p className="text-[8px] font-bold uppercase tracking-widest text-white/30 mt-1">{m.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </GlassCard>
              </div>
            )}

            {/* ── MIEMBROS ── */}
            {tab === 'miembros' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-black italic uppercase tracking-tighter text-white">Miembros Asignados</h3>
                    <p className="text-[10px] font-bold uppercase text-white/30 tracking-widest">{miembros.length} miembro(s) bajo supervisión</p>
                  </div>
                </div>

                {cargandoTab ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array(6).fill(0).map((_, i) => (
                      <div key={i} className="h-24 rounded-3xl bg-white/5 animate-pulse" />
                    ))}
                  </div>
                ) : miembros.length === 0 ? (
                  <GlassCard className="p-16 border-dashed border-white/5 flex flex-col items-center justify-center gap-4 text-center bg-black/20 min-h-[300px]">
                    <Users size={48} className="text-white/10" />
                    <p className="text-sm font-black uppercase text-white/20 tracking-widest">Sin miembros asignados aún</p>
                  </GlassCard>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {miembros.map((m: any, i: number) => {
                      const perfil = Array.isArray(m.perfiles) ? m.perfiles[0] : m.perfiles
                      const nombreM = perfil?.nombre_completo || 'Sin nombre'
                      const inicialesM = nombreM.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase()
                      return (
                        <motion.div
                          key={m.id}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.06 }}
                        >
                          <GlassCard
                            className="p-5 border-white/5 hover:border-brand-primario/25 transition-all cursor-pointer group bg-black/25 hover:-translate-y-1"
                            onClick={() => router.push(`/miembros/${m.id}`)}
                          >
                            <div className="flex items-center gap-4">
                              <div className="relative">
                                <div className="absolute -inset-0.5 rounded-full bg-gradient-to-tr from-brand-primario/40 to-brand-terciario/20 blur-[2px] opacity-0 group-hover:opacity-100 transition-all" />
                                <div className="relative w-12 h-12 rounded-full bg-black/60 border border-white/10 flex items-center justify-center overflow-hidden">
                                  {perfil?.url_avatar ? (
                                    <img src={perfil.url_avatar} className="w-full h-full object-cover" alt={nombreM} />
                                  ) : (
                                    <span className="text-sm font-black italic text-brand-primario">{inicialesM}</span>
                                  )}
                                </div>
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-black text-white group-hover:text-brand-primario transition-colors uppercase truncate">{nombreM}</p>
                                <p className="text-[9px] font-mono text-white/30 uppercase tracking-wider mt-0.5">{m.codigo_miembro}</p>
                              </div>
                              <div className="flex flex-col items-end gap-2 shrink-0">
                                <span className={cn(
                                  "text-[8px] font-black uppercase px-2 py-1 rounded-lg border",
                                  m.estado === 'activo'
                                    ? 'bg-brand-primario/10 text-brand-primario border-brand-primario/20'
                                    : 'bg-white/5 text-white/20 border-white/5'
                                )}>
                                  {m.estado}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setMiembroParaRutina({ id: m.id, nombre: nombreM })
                                    setModalAsignarAMiembroAbierto(true)
                                  }}
                                  className="h-8 px-3 rounded-lg bg-brand-primario/10 border border-brand-primario/20 text-[9px] font-black uppercase text-brand-primario hover:bg-brand-primario/20 transition-all flex items-center gap-1.5"
                                  title="Asignar rutina"
                                >
                                  <Dumbbell size={12} /> Rutina
                                </button>
                              </div>
                            </div>
                          </GlassCard>
                        </motion.div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ── CLASES ── */}
            {tab === 'clases' && (
              <div className="space-y-4">
                <div className="mb-6">
                  <h3 className="text-lg font-black italic uppercase tracking-tighter text-white">Clases Impartidas</h3>
                  <p className="text-[10px] font-bold uppercase text-white/30 tracking-widest">{clases.length} clase(s) registradas</p>
                </div>

                {cargandoTab ? (
                  <div className="space-y-3">
                    {Array(4).fill(0).map((_, i) => <div key={i} className="h-20 rounded-3xl bg-white/5 animate-pulse" />)}
                  </div>
                ) : clases.length === 0 ? (
                  <GlassCard className="p-16 border-dashed border-white/5 flex flex-col items-center justify-center gap-4 text-center bg-black/20 min-h-[300px]">
                    <Calendar size={48} className="text-white/10" />
                    <p className="text-sm font-black uppercase text-white/20 tracking-widest">Sin clases registradas</p>
                  </GlassCard>
                ) : (
                  <div className="space-y-3">
                    {clases.map((clase: any, i: number) => (
                      <motion.div
                        key={clase.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                      >
                        <GlassCard className="p-5 border-white/5 hover:border-brand-primario/20 transition-all bg-black/25 group">
                          <div className="flex items-center gap-5">
                            <div className="w-12 h-12 rounded-2xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center text-brand-primario shrink-0 group-hover:scale-110 transition-transform">
                              <PlayCircle size={20} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-black text-white uppercase truncate group-hover:text-brand-primario transition-colors">
                                {clase.horario?.tipo?.nombre || 'Sesión de Clase'}
                              </p>
                              <div className="flex items-center gap-4 mt-1">
                                <span className="text-[9px] font-bold text-white/30 uppercase tracking-wider flex items-center gap-1">
                                  <Calendar size={10} className="text-brand-primario" />
                                  {clase.fecha ? format(new Date(clase.fecha + 'T12:00:00'), 'dd MMM yyyy', { locale: es }) : 'Sin fecha'}
                                </span>
                                {clase.horario?.tipo?.duracion_minutos && (
                                  <span className="text-[9px] font-bold text-white/30 uppercase tracking-wider flex items-center gap-1">
                                    <Clock size={10} className="text-brand-primario" />
                                    {clase.horario?.tipo?.duracion_minutos} min
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className={cn(
                              "text-[8px] font-black uppercase px-3 py-1.5 rounded-full border",
                              clase.estado === 'activa'
                                ? 'bg-brand-primario/10 text-brand-primario border-brand-primario/20'
                                : 'bg-white/5 text-white/20 border-white/5'
                            )}>
                              {clase.estado || 'Programada'}
                            </span>
                          </div>
                        </GlassCard>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── RUTINAS ── */}
            {tab === 'rutinas' && (
              <div className="space-y-4">
                <div className="mb-6">
                  <h3 className="text-lg font-black italic uppercase tracking-tighter text-white">Plantillas de Rutinas</h3>
                  <p className="text-[10px] font-bold uppercase text-white/30 tracking-widest">{rutinas.length} plantilla(s) disponibles en el gimnasio</p>
                </div>

                {cargandoTab ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array(6).fill(0).map((_, i) => <div key={i} className="h-32 rounded-3xl bg-white/5 animate-pulse" />)}
                  </div>
                ) : rutinas.length === 0 ? (
                  <GlassCard className="p-16 border-dashed border-white/5 flex flex-col items-center gap-4 text-center bg-black/20">
                    <Dumbbell size={48} className="text-white/10" />
                    <p className="text-sm font-black uppercase text-white/20 tracking-widest">Sin rutinas en el gimnasio</p>
                  </GlassCard>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {rutinas.map((rutina: any, i: number) => (
                      <motion.div
                        key={rutina.id}
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.06 }}
                        className="h-full"
                      >
                        <RutinaPlantillaCard
                          rutina={rutina}
                          onAsignar={() => {
                            setRutinaParaAsignar(rutina)
                            setModalAsignarRutinaAbierto(true)
                          }}
                          onDuplicar={() => router.push('/entrenamiento')}
                          onEliminar={() => router.push('/entrenamiento')}
                        />
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </div>

      {/* Edit modal */}
      <ModalEditarPerfilEntrenador
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        trainer={trainer}
        onSuccess={() => cargarTrainer()}
      />

      {/* Confirm delete modal */}
      <ModalConfirmacionEliminar
        isOpen={modalEliminar}
        onClose={() => setModalEliminar(false)}
        onConfirm={handleEliminar}
        titulo="Eliminar Entrenador"
        mensaje={`¿Estás seguro de que deseas eliminar a ${nombre} del sistema?`}
        consejos={[
          "El perfil del entrenador será removido permanentemente.",
          "Los miembros asignados quedarán sin entrenador.",
          "Las clases y rutinas asociadas no se eliminarán."
        ]}
        botonConfirmarText="Eliminar Entrenador"
      />

      {perfilAuth?.gimnasio_id && rutinaParaAsignar && (
        <ModalAsignarRutina
          abierto={modalAsignarRutinaAbierto}
          onCerrar={() => {
            setModalAsignarRutinaAbierto(false)
            setRutinaParaAsignar(null)
          }}
          rutina={rutinaParaAsignar}
          gimnasioId={perfilAuth.gimnasio_id}
          miembroIdsPermitidos={miembros.map((m: any) => m.id)}
        />
      )}

      {perfilAuth?.gimnasio_id && miembroParaRutina && (
        <ModalAsignarRutinaAMiembro
          abierto={modalAsignarAMiembroAbierto}
          onCerrar={() => {
            setModalAsignarAMiembroAbierto(false)
            setMiembroParaRutina(null)
          }}
          miembroId={miembroParaRutina.id}
          miembroNombre={miembroParaRutina.nombre}
          gimnasioId={perfilAuth.gimnasio_id}
        />
      )}

      <ModalHabilitarAccesoApp
        abierto={modalHabilitarAcceso}
        onCerrar={() => setModalHabilitarAcceso(false)}
        email={trainer.perfil?.email || ''}
        onConfirmar={handleHabilitarAcceso}
      />
    </div>
  )
}
