'use client'

import React, { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  CheckCircle2, Edit3, Copy, MessageSquare, Pause,
  Calendar, Zap, Star, Target, Activity, Download,
  Plus, History, Save, Edit, FileText, ChevronLeft, Trash2, Mail, Phone, Dumbbell, QrCode,
  Clock, CreditCard, Trophy, Ruler, LogIn, User, HeartPulse, ShieldAlert, Award, Tag, MapPin, UserCheck, Smartphone
} from 'lucide-react'
import { memberService } from '@/modules/memberships/services/memberService'
import { attendanceService } from '@/modules/attendance/services/attendanceService'
import { MiembroCompleto } from '@/lib/tipos'
import GlassCard from '@/components/shared/GlassCard'
import { SEO } from '@/components/shared/SEO'
import { toast } from 'sonner'
import { format, differenceInDays, subDays, isSameDay, getMonth, getYear } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { QRCodeSVG } from 'qrcode.react'

// Modales
import { ModalEditarPerfil } from '@/components/modals/ModalEditarPerfil'
import { ModalEliminarMiembro } from '@/components/modals/ModalEliminarMiembro'
import { ModalConfirmacionEliminar } from '@/components/modals/ModalConfirmacionEliminar'
import { ModalRegistrarMedidas } from '@/components/modals/ModalRegistrarMedidas'
import { ModalAsignarEntrenador } from '@/components/modals/ModalAsignarEntrenador'
import ReservaClaseCard from '@/components/members/ReservaClaseCard'
import RutinaAsignadaCard from '@/components/members/RutinaAsignadaCard'
import { ModalAsignarRutinaAMiembro } from '@/components/modals/ModalAsignarRutinaAMiembro'
import { ModalReservarClaseAMiembro } from '@/components/modals/ModalReservarClaseAMiembro'
import { ModalRenovarMembresia } from '@/components/modals/ModalRenovarMembresia'
import { ModalHabilitarAccesoApp } from '@/components/modals/ModalHabilitarAccesoApp'
import { useAuthStore } from '@/store/useAuthStore'

export default function DetalleMiembro({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const { perfil } = useAuthStore()
  const [miembro, setMiembro] = useState<MiembroCompleto | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Sistema de pestañas
  const [tab, setTab] = useState<'resumen' | 'asistencia' | 'medidas' | 'pagos' | 'notas' | 'expediente' | 'rutinas' | 'clases' | 'gestion'>('resumen')

  // Estados para Modales y Acciones
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isMeasuresModalOpen, setIsMeasuresModalOpen] = useState(false)
  const [isAssignTrainerOpen, setIsAssignTrainerOpen] = useState(false)
  const [isQrModalOpen, setIsQrModalOpen] = useState(false)
  const [notasTemp, setNotasTemp] = useState('')
  const [guardandoNotas, setGuardandoNotas] = useState(false)
  const [guardandoVisita, setGuardandoVisita] = useState(false)
  const [medidaAEditar, setMedidaAEditar] = useState<any>(null)
  const [expandirObjetivos, setExpandirObjetivos] = useState(false)
  const [modalRenovarAbierto, setModalRenovarAbierto] = useState(false)
  const [habilitandoAcceso, setHabilitandoAcceso] = useState(false)
  const [modalHabilitarAcceso, setModalHabilitarAcceso] = useState(false)

  // Estados para eliminación de medidas
  const [modalConfirmMedidaOpen, setModalConfirmMedidaOpen] = useState(false)
  const [medidaToDelete, setMedidaToDelete] = useState<string | null>(null)

  // Next.js 15
  const unwrappedParams = use(params)
  const resolvedId = unwrappedParams.id

  // Helper para círculos de métricas
  const MetricCircle = ({ value, label, unit, color, delta }: any) => {
    const radius = 35
    const circumference = 2 * Math.PI * radius
    const percentage = 65 // Placeholder para visual
    const strokeDasharray = `${(percentage / 100) * circumference} ${circumference}`

    return (
      <GlassCard className="p-6 bg-[#111] border-white/5 relative group hover:border-brand-primario/20 transition-all overflow-hidden h-full">
        <div className="flex items-center gap-6">
          <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="40" cy="40" r={radius} fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
              <motion.circle 
                initial={{ strokeDasharray: `0 ${circumference}` }}
                animate={{ strokeDasharray }}
                transition={{ duration: 1.5, ease: "easeOut" }}
                cx="40" cy="40" r={radius} fill="transparent" stroke={color} strokeWidth="8" strokeLinecap="round" 
              />
            </svg>
            <span className="absolute text-[10px] font-black text-white">{value}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[9px] font-black uppercase tracking-widest text-white/30 mb-1">{label}</span>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black italic text-white">{value}</span>
              <span className="text-[10px] font-bold text-white/20 italic uppercase">{unit}</span>
            </div>
            {delta && (
              <span className={cn(
                "text-[9px] font-black mt-2 flex items-center gap-1",
                delta.startsWith('-') ? "text-emerald-400" : "text-blue-400"
              )}>
                {delta} vs inicio
              </span>
            )}
          </div>
        </div>
      </GlassCard>
    )
  }

  const cargarMiembro = async (silent = false) => {
    try {
      if (!resolvedId) return
      if (!silent) setCargando(true)
      const data = await memberService.getById(resolvedId)
      setMiembro(data)
      setNotasTemp(data.notas || '')
    } catch (err: any) {
      setError(err?.message || 'Error al cargar el perfil')
      toast.error('No se pudo encontrar el miembro')
    } finally {
      if (!silent) setCargando(false)
    }
  }

  useEffect(() => {
    cargarMiembro()
  }, [resolvedId])

  // Realtime para medidas BIA (Báscula Bluetooth)
  useEffect(() => {
    if (!resolvedId) return;
    
    const supabase = crearClienteSupabase()
    const channel = supabase
      .channel('medidas-realtime')
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'medidas_corporales',
        filter: `miembro_id=eq.${resolvedId}`
      }, (payload: any) => {
        toast.success('¡Nuevas medidas recibidas desde la báscula!', {
          icon: <Activity className="text-[#C1F429]" size={16} />
        })
        // Recargar miembro para reflejar los nuevos datos
        cargarMiembro()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [resolvedId])

  if (cargando) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-16 h-16 rounded-full border-4 border-white/5 border-t-brand-primario animate-spin" />
        <p className="text-xs font-black uppercase tracking-[0.4em] opacity-30">Cifrando Datos...</p>
      </div>
    )
  }

  if (error || !miembro) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
        <p className="text-xl font-bold uppercase italic text-peligro">{error}</p>
        <button onClick={() => router.back()} className="btn-zenith-outline">Volver a miembros</button>
      </div>
    )
  }

  const iniciales = miembro.nombre_completo?.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() || '?'
  
  const diasRestantes = miembro.fin_membresia 
    ? Math.ceil((new Date(miembro.fin_membresia).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) 
    : 0

  const handleCopiarEmail = () => {
    if (miembro.email) {
      navigator.clipboard.writeText(miembro.email)
      toast.success('Email copiado al portapapeles')
    }
  }

  const handleMensaje = () => {
    if (!miembro) return
    if (miembro.telefono) {
      const phone = miembro.telefono.replace(/\D/g, '')
      window.open(`https://wa.me/${phone}`, '_blank')
    } else {
      toast.error('El miembro no tiene un teléfono registrado')
    }
  }

  const handleGuardarNotas = async () => {
    try {
      setGuardandoNotas(true)
      await memberService.update(miembro.id, { notas: notasTemp })
      toast.success('Notas guardadas correctamente ✓')
    } catch (e) {
      toast.error('Error al guardar notas')
    } finally {
      setGuardandoNotas(false)
    }
  }

  const handleRegistrarVisita = async () => {
    if (!miembro || !miembro.codigo_miembro) {
      toast.error('El miembro no tiene código asignado')
      return
    }
    try {
      setGuardandoVisita(true)
      // Usa el mismo flujo que la terminal para mantener coherencia total
      const result = await attendanceService.registerCheckIn(
        miembro.codigo_miembro,
        miembro.gimnasio_id,
        'manual'
      )
      // Refrescar datos del miembro para reflejar la nueva asistencia
      await cargarMiembro()
      toast.success(`Asistencia registrada ✓ — Visita #${result.miembro.total_visitas}`)
    } catch (e: any) {
      toast.error(e?.message || 'Error al registrar asistencia')
    } finally {
      setGuardandoVisita(false)
    }
  }

  const handleExportarHistorial = () => {
    try {
      const doc = new jsPDF()
      
      // Estilo de encabezado - Color Zenith
      doc.setFillColor(10, 10, 10)
      doc.rect(0, 0, 210, 45, 'F')
      
      doc.setTextColor(193, 244, 41) // Brand primary
      doc.setFontSize(24)
      doc.setFont('helvetica', 'bold')
      doc.text('GYMCRM PRO', 15, 25)
      
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(10)
      doc.setFont('helvetica', 'normal')
      doc.text('REPORTE DE EVOLUCIÓN CORPORAL', 15, 33)
      doc.text(`Miembro: ${miembro.nombre_completo}`, 15, 40)
      doc.text(`Fecha: ${new Date().toLocaleDateString()}`, 160, 40)

      // Tabla de Medidas
      doc.setTextColor(0, 0, 0)
      doc.setFontSize(14)
      doc.setFont('helvetica', 'bold')
      doc.text('Historial de Mediciones', 15, 60)

      const body = [[
        miembro.medidas_corporales?.fecha ? format(new Date(miembro.medidas_corporales.fecha), 'dd/MM/yyyy') : 'Hoy',
        miembro.medidas_corporales?.peso_kg || '--',
        miembro.medidas_corporales?.imc || '--',
        miembro.medidas_corporales?.grasa_corporal || '--',
        miembro.medidas_corporales?.masa_muscular || '--',
        miembro.medidas_corporales?.cintura_cm || '--',
        miembro.medidas_corporales?.brazo_cm || '--'
      ]]

      autoTable(doc, {
        startY: 70,
        head: [['Fecha', 'Peso (kg)', 'IMC', 'Grasa (%)', 'Músculo (kg)', 'Cintura (cm)', 'Brazos (cm)']],
        body: body,
        theme: 'grid',
        headStyles: { fillColor: [193, 244, 41], textColor: [0, 0, 0], fontStyle: 'bold' },
        styles: { fontSize: 9, cellPadding: 5 },
        alternateRowStyles: { fillColor: [245, 245, 245] }
      })

      // Resumen de Actividad
      const finalY = (doc as any).lastAutoTable.finalY + 20
      doc.setFontSize(14)
      doc.text('Resumen de Actividad', 15, finalY)
      
      doc.setFontSize(10)
      doc.setFont('helvetica', 'normal')
      doc.text(`Total de visitas: ${miembro.total_visitas || 0}`, 15, finalY + 10)
      doc.text(`Estado de membresía: ${miembro.estado?.toUpperCase()}`, 15, finalY + 18)
      doc.text(`Vence el: ${miembro.fin_membresia ? format(new Date(miembro.fin_membresia), 'dd/MM/yyyy') : 'N/A'}`, 15, finalY + 26)

      doc.save(`Historial_${miembro.nombre_completo.replace(/\s+/g, '_')}.pdf`)
      toast.success('Reporte PDF generado con éxito ✓')
    } catch (error) {
      toast.error('Error al generar el reporte')
      console.error(error)
    }
  }

  const handleExportarAsistencia = () => {
    try {
      const doc = new jsPDF()
      
      // Header - Zenith Style
      doc.setFillColor(10, 10, 10)
      doc.rect(0, 0, 210, 45, 'F')
      
      doc.setTextColor(193, 244, 41)
      doc.setFontSize(24)
      doc.setFont('helvetica', 'bold')
      doc.text('GYMCRM PRO', 15, 25)
      
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(10)
      doc.text('REPORTE DETALLADO DE ASISTENCIA', 15, 33)
      doc.text(`Miembro: ${miembro.nombre_completo}`, 15, 40)
      doc.text(`Desde: ${miembro.fecha_ingreso ? format(new Date(miembro.fecha_ingreso), 'dd/MM/yyyy') : '--'}`, 160, 40)

      autoTable(doc, {
        startY: 60,
        head: [['Fecha', 'Ingreso', 'Salida', 'Método', 'Estado']],
        body: (miembro.asistencias || []).map((a: any) => [
          format(new Date(a.entrada), 'dd/MM/yyyy'),
          format(new Date(a.entrada), 'hh:mm aa'),
          a.salida ? format(new Date(a.salida), 'hh:mm aa') : '--:--',
          a.metodo?.toUpperCase() || 'QR',
          a.salida ? 'COMPLETADO' : 'EN CURSO'
        ]),
        theme: 'grid',
        headStyles: { fillColor: [193, 244, 41], textColor: [0, 0, 0] },
        styles: { fontSize: 8 }
      })

      doc.save(`Asistencia_${miembro.nombre_completo.replace(/\s+/g, '_')}.pdf`)
      toast.success('Reporte de asistencia generado ✓')
    } catch (error) {
      toast.error('Error al exportar asistencia')
    }
  }

  const handleRegistrarMedidas = () => {
    setIsMeasuresModalOpen(true)
  }


  const handlePausar = async () => {
    if (!miembro) return
    try {
      const nuevoEstado = miembro.estado === 'activo' ? 'inactivo' : 'activo'
      await memberService.update(miembro.id, { estado: nuevoEstado })
      setMiembro({ ...miembro, estado: nuevoEstado })
      toast.success(`Miembro marcado como ${nuevoEstado.toUpperCase()} ✓`)
    } catch (e) {
      toast.error('Error al cambiar estado')
    }
  }

  const handleHabilitarAcceso = async (password: string) => {
    if (!miembro?.email) {
      toast.error('El miembro necesita un correo para habilitar el acceso')
      throw new Error('Sin email')
    }

    setHabilitandoAcceso(true)
    try {
      const resp = await fetch('/api/perfiles/habilitar-acceso', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          miembro_id: miembro.id,
          email: miembro.email,
          nombre_completo: miembro.nombre_completo,
          gimnasio_id: miembro.gimnasio_id,
          telefono: miembro.telefono,
          password,
        }),
      })

      const data = await resp.json()
      if (!resp.ok) throw new Error(data.error)

      toast.success('Acceso habilitado. El miembro puede ingresar con la contraseña asignada.')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error desconocido'
      toast.error('Error: ' + msg)
      throw err
    } finally {
      setHabilitandoAcceso(false)
    }
  }

  const handleEliminarMedida = async () => {
    if (!medidaToDelete) return
    try {
      await memberService.deleteMedida(medidaToDelete)
      toast.success('Medición eliminada correctamente ✓')
      await cargarMiembro(true)
    } catch (e: any) {
      toast.error(e?.message || 'Error al eliminar la medición')
    } finally {
      setModalConfirmMedidaOpen(false)
      setMedidaToDelete(null)
    }
  }

  const { medidas_corporales: medidas, pagos, asistencias = [] } = miembro
  const asistenciasMensuales = asistencias.filter((a:any) => new Date(a.entrada).getMonth() === new Date().getMonth()).length

  // Datos reales para el Heatmap (últimos 35 días)
  const heatmapData = Array(35).fill(0).map((_, i) => {
    const d = subDays(new Date(), 34 - i);
    return asistencias.filter(a => isSameDay(new Date(a.entrada), d)).length;
  });

  // Datos reales para el Gráfico Mensual
  const monthlyCounts = Array(12).fill(0).map((_, i) => {
    return asistencias.filter(a => getMonth(new Date(a.entrada)) === i && getYear(new Date(a.entrada)) === getYear(new Date())).length;
  });

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-20 animate-fade-up">
      <SEO title={`${miembro.nombre_completo} | Perfil`} description="Vista detallada del miembro" />

      {/* Botón Volver */}
      <button onClick={() => router.back()} className="flex items-center gap-2 text-sm font-bold text-white/50 hover:text-white transition-colors">
        <ChevronLeft size={16} /> Volver a miembros
      </button>

      {/* 1. HERO CARD */}
      <GlassCard className="relative overflow-hidden p-8 md:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr_auto] gap-10 items-center relative z-20">
          
          {/* Col 1: Avatar */}
          <div className="w-32 h-32 md:w-40 md:h-40 relative shrink-0 mx-auto lg:mx-0">
            <div className="w-full h-full rounded-[2.5rem] bg-black/60 border border-white/10 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex items-center justify-center relative group/avatar">
              <div className="absolute inset-0 bg-gradient-to-tr from-brand-primario/10 to-transparent opacity-0 group-hover/avatar:opacity-100 transition-opacity" />
              {miembro.url_avatar ? (
                <img src={miembro.url_avatar} className="w-full h-full object-cover" alt={miembro.nombre_completo} />
              ) : (
                <span className="text-5xl font-black italic text-brand-primario relative z-10">{iniciales}</span>
              )}
            </div>
            <div className={cn("absolute bottom-2 right-2 w-6 h-6 rounded-full border-4 border-[#0a0a0a]", miembro.estado === 'activo' ? 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.6)]' : 'bg-red-500')} />
          </div>

          {/* Col 2: Info principal & Acciones */}
          <div className="flex flex-col gap-6 justify-center text-center lg:text-left">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
                <h2 className="text-3xl md:text-4xl font-black uppercase italic tracking-tighter leading-none text-white drop-shadow-2xl">{miembro.nombre_completo}</h2>
                <div className="flex flex-wrap gap-2">
                    {miembro.codigo_miembro && (
                      <span className="px-3 py-1 bg-brand-primario/10 border border-brand-primario/25 rounded-full text-[10px] font-black uppercase tracking-[0.2em] text-brand-primario font-mono">
                        {miembro.codigo_miembro}
                      </span>
                    )}
                  <span className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[10px] font-black uppercase tracking-[0.2em] text-white/40">
                    {miembro.tier || 'Silver'}
                  </span>
                  <span className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border flex items-center gap-1.5", miembro.estado === 'activo' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20')}>
                    <div className={cn("w-1.5 h-1.5 rounded-full", miembro.estado === 'activo' ? "bg-green-500 animate-pulse" : "bg-red-500")} />
                    {miembro.estado}
                  </span>
                </div>
              </div>
              
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-8 gap-y-3 text-sm font-bold text-white/40">
                <span className="flex items-center gap-2 hover:text-white transition-colors cursor-pointer" onClick={handleCopiarEmail}><Mail size={16} className="text-brand-primario" /> {miembro.email || 'Sin correo'}</span>
                <span className="flex items-center gap-2 hover:text-white transition-colors"><Phone size={16} className="text-brand-primario" /> {miembro.telefono || 'Sin teléfono'}</span>
                <span className="flex items-center gap-2 hover:text-white transition-colors"><Dumbbell size={16} className="text-brand-primario" /> {miembro.nombre_entrenador || 'Sin Asignar'}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 mt-2">
              <button 
                onClick={handleRegistrarVisita} 
                disabled={guardandoVisita}
                className="btn-zenith text-xs h-11 px-8 shadow-[0_10px_20px_rgba(193,244,41,0.15)] active:scale-95 disabled:opacity-70"
              >
                {guardandoVisita ? <span className="w-4 h-4 rounded-full border-2 border-black/20 border-t-black animate-spin"/> : <span className="flex items-center gap-2"><CheckCircle2 size={16}/> Registrar visita</span>}
              </button>
              <button onClick={() => setIsEditModalOpen(true)} className="btn-zenith-outline text-xs h-11 px-5 bg-white/5 hover:bg-white/10 flex items-center gap-2 border-white/10"><Edit3 size={16}/> Editar</button>
              <button 
                onClick={() => {
                  if (!miembro.email) {
                    toast.error('El miembro necesita un correo para habilitar el acceso')
                    return
                  }
                  setModalHabilitarAcceso(true)
                }} 
                disabled={habilitandoAcceso}
                className="btn-zenith-outline text-xs h-11 px-5 bg-white/5 hover:bg-white/10 flex items-center gap-2 border-white/10"
              >
                {habilitandoAcceso ? <span className="w-4 h-4 rounded-full border-2 border-brand-primario/20 border-t-brand-primario animate-spin"/> : <><Smartphone size={16} className="text-brand-primario"/> Habilitar Acceso</>}
              </button>
              <button onClick={() => setIsAssignTrainerOpen(true)} className="btn-zenith-outline text-xs h-11 px-5 bg-white/5 hover:bg-white/10 flex items-center gap-2 border-white/10"><Dumbbell size={16} className="text-brand-primario"/> Asignar Entrenador</button>
              <button onClick={handleMensaje} className="btn-zenith-outline text-xs h-11 px-5 bg-white/5 hover:bg-white/10 flex items-center gap-2 border-white/10"><MessageSquare size={16}/> Mensaje</button>
              {miembro.codigo_miembro && (
                <button 
                  onClick={() => setIsQrModalOpen(true)} 
                  className="flex items-center justify-center h-11 w-11 rounded-2xl bg-brand-primario/10 hover:bg-brand-primario hover:text-black transition-all text-brand-primario border border-brand-primario/20 group/qr"
                  title="Ver Pase Digital QR"
                >
                  <QrCode size={20} className="group-hover/qr:scale-110 transition-transform" />
                </button>
              )}
              <button onClick={() => setIsDeleteModalOpen(true)} className="flex items-center justify-center h-11 w-11 rounded-2xl bg-red-500/10 hover:bg-red-500 hover:text-white transition-all text-red-500 border border-red-500/20 group/del">
                <Trash2 size={20} className="group-hover/del:scale-110 transition-transform" />
              </button>
            </div>
          </div>

          {/* Col 3: Plan Activo */}
          <div className="bg-[#0a0a0a] rounded-[2rem] p-6 border border-white/5 min-w-[240px] shrink-0 h-full flex flex-col transition-all duration-300 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none" />
            <div className="relative z-10">
              <div className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-primario/60 mb-2">Plan activo</div>
              <div className="text-2xl font-black italic uppercase text-white mb-2 truncate drop-shadow-xl">{miembro.nombre_plan || 'Básico'}</div>
              <div className={cn("text-xs font-bold mb-4 flex items-center gap-2", diasRestantes > 0 ? "text-white/40" : "text-red-500")}>
                {diasRestantes > 0 ? (
                  <><Activity size={14} className="text-brand-primario" /> {diasRestantes} días restantes</>
                ) : (
                  <><Target size={14} className="text-red-500" /> ⚠ Vencido</>
                )}
              </div>
            </div>
            
            <div className="h-1.5 bg-white/5 rounded-full overflow-hidden mb-4 mt-auto">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, Math.max(0, (diasRestantes / 30) * 100))}%` }}
                className={cn("h-full rounded-full transition-all duration-1000", diasRestantes <= 5 ? "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]" : "bg-brand-primario shadow-[0_0_10px_rgba(193,244,41,0.5)]")}
              />
            </div>
            
            <div className="flex gap-2 relative z-10 mt-auto">
              <button
                type="button"
                onClick={() => setModalRenovarAbierto(true)}
                className="flex-1 h-11 rounded-2xl bg-brand-primario text-black font-black uppercase tracking-widest text-[10px] hover:bg-[#a5d123] transition-all shadow-[0_10px_20px_rgba(193,244,41,0.2)] active:scale-95 flex items-center justify-center gap-2"
              >
                <Plus size={16} /> Renovar
              </button>
              <button 
                onClick={handlePausar}
                className={cn(
                  "px-4 h-11 rounded-2xl border transition-all active:scale-95 flex items-center justify-center",
                  miembro.estado === 'activo' 
                    ? "bg-white/5 text-white/60 border-white/10 hover:bg-red-500/10 hover:text-red-500 hover:border-red-500/20" 
                    : "bg-brand-terciario/10 text-brand-terciario border-brand-terciario/20 hover:bg-brand-terciario hover:text-black"
                )}
              >
                <Pause size={16} className={miembro.estado === 'inactivo' ? 'rotate-90' : ''} />
              </button>
            </div>
          </div>

        </div>
      </GlassCard>

      {/* 2. KPIs Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Visitas', val: asistencias.length || miembro.total_visitas || 0, unit: '', icon: <Activity size={16} className="text-brand-primario" /> },
          { label: 'Este mes', val: asistenciasMensuales, unit: 'vis.', icon: <Calendar size={16} className="text-brand-primario" /> },
          { label: 'Puntos', val: (miembro.puntos || 0).toLocaleString(), unit: 'pts', icon: <Target size={16} className="text-brand-primario" /> },
          { 
            label: 'Objetivos', 
            val: (Array.isArray(miembro.objetivos) && miembro.objetivos.length > 0) 
              ? (expandirObjetivos 
                  ? miembro.objetivos.map(o => o.replace('_', ' ')).join(', ') 
                  : miembro.objetivos[0].replace('_', ' ') + (miembro.objetivos.length > 1 ? '...' : ''))
              : 'General', 
            unit: '', 
            icon: <Zap size={16} className={cn("text-brand-primario transition-transform duration-500", expandirObjetivos && "rotate-[360deg]")} />,
            onClick: () => setExpandirObjetivos(!expandirObjetivos),
            className: "cursor-pointer hover:border-brand-primario/40 active:scale-95 transition-all"
          },
          { label: 'Desde', val: miembro.creado_en ? format(new Date(miembro.creado_en), 'yyyy-MM') : 'N/A', unit: '', icon: <Clock size={16} className="text-brand-primario" /> }
        ].map((kpi: any, i) => (
          <GlassCard 
            key={i} 
            onClick={kpi.onClick}
            className={cn(
              "p-4 bg-[#111] border-white/5 flex flex-col justify-center group transition-all",
              kpi.className
            )}
          >
            <div className="text-[10px] font-black uppercase tracking-widest text-white/40 flex items-center gap-2 mb-2">
              <span className="opacity-60 group-hover:opacity-100 transition-opacity">{kpi.icon}</span> {kpi.label}
            </div>
            <div className="text-xl font-black italic text-white flex items-baseline gap-1 truncate">
              {kpi.val}
              {kpi.unit && <span className="text-[10px] font-bold text-white/40 italic uppercase">{kpi.unit}</span>}
            </div>
          </GlassCard>
        ))}
      </div>

      {/* 3. SISTEMA DE PESTAÑAS */}
      <div>
        {/* Nav Tabs */}
        <div className="flex gap-2 bg-black/20 p-1.5 rounded-2xl border border-white/5 mb-6 overflow-x-auto no-scrollbar">
          {['resumen', 'asistencia', 'medidas', 'pagos', 'notas', 'expediente', 'rutinas', 'clases', 'gestion'].map(t => (
            <button 
              key={t}
              onClick={() => setTab(t as any)} 
              className={cn(
                "px-6 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all whitespace-nowrap",
                tab === t ? "bg-brand-primario text-black shadow-[0_0_15px_rgba(193,244,41,0.2)]" : "text-white/40 hover:text-white hover:bg-white/5"
              )}
            >
              {t}
            </button>
          ))}
        </div>

        {/* IMC VISUAL WIDGET (SOLO EN RESUMEN) */}
        <AnimatePresence mode="wait">
          {tab === 'resumen' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-8"
            >
              {miembro.medidas_corporales?.imc ? (
                <GlassCard className="p-8 bg-[#0a0a0a] border-white/5 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                    <Activity size={140} className="text-brand-primario" />
                  </div>
                  
                  <div className="relative z-10">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-10">
                      <div className="flex items-baseline gap-6">
                        <span className="text-8xl font-black italic tracking-tighter text-white drop-shadow-[0_10px_30px_rgba(255,255,255,0.15)] leading-none">
                          {miembro.medidas_corporales.imc}
                        </span>
                        <div className="flex flex-col">
                          <span className="text-[11px] font-black uppercase tracking-[0.5em] text-brand-primario/60 mb-2">
                            Índice de Masa Corporal
                          </span>
                          <div className="flex items-center gap-3">
                            <span className={cn(
                              "text-3xl font-black italic uppercase tracking-tighter",
                              miembro.medidas_corporales.imc < 18.5 ? "text-blue-400" :
                              miembro.medidas_corporales.imc < 25 ? "text-brand-primario" :
                              miembro.medidas_corporales.imc < 30 ? "text-orange-500" : "text-red-500"
                            )}>
                              {miembro.medidas_corporales.imc < 18.5 ? 'Bajo Peso' :
                               miembro.medidas_corporales.imc < 25 ? 'Peso Normal' :
                               miembro.medidas_corporales.imc < 30 ? 'Sobrepeso' : 'Obesidad'}
                            </span>
                            <div className={cn(
                              "w-3 h-3 rounded-full animate-pulse shadow-[0_0_15px_currentColor]",
                              miembro.medidas_corporales.imc < 18.5 ? "bg-blue-400" :
                              miembro.medidas_corporales.imc < 25 ? "bg-brand-primario" :
                              miembro.medidas_corporales.imc < 30 ? "bg-orange-500" : "bg-red-500"
                            )} />
                          </div>
                        </div>
                      </div>

                      <div className="hidden md:flex flex-col items-end pl-8">
                        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 mb-2">Último registro</span>
                        <div className="flex flex-col items-end">
                          <span className="text-xl font-black italic text-white/80">
                            {miembro.medidas_corporales.fecha ? format(new Date(miembro.medidas_corporales.fecha), 'dd MMM', { locale: es }).toUpperCase() : 'HOY'}
                          </span>
                          <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest mt-0.5">
                            Año {miembro.medidas_corporales.fecha ? format(new Date(miembro.medidas_corporales.fecha), 'yyyy') : '2026'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* High Fidelity Gradient Scale */}
                    <div className="relative pt-10 pb-6">
                      <div className="h-4 w-full rounded-full bg-white/5 relative overflow-hidden shadow-inner">
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-500 via-green-500 via-yellow-500 via-orange-500 to-red-500 opacity-90" />
                      </div>

                      <motion.div 
                        initial={{ left: "0%" }}
                        animate={{ left: `${Math.min(Math.max((miembro.medidas_corporales.imc - 15) / (40 - 15) * 100, 0), 100)}%` }}
                        transition={{ type: "spring", stiffness: 50, damping: 15 }}
                        className="absolute top-0 -ml-4 flex flex-col items-center group/marker"
                      >
                        <div className="mb-2 px-3 py-1.5 bg-white text-black text-[11px] font-black rounded-xl shadow-[0_10px_20px_rgba(255,255,255,0.2)] flex items-center gap-2 whitespace-nowrap">
                          <Target size={12} /> {miembro.medidas_corporales.imc}
                          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-white rotate-45" />
                        </div>
                        <div className="w-8 h-8 rounded-full bg-black border-4 border-white shadow-2xl flex items-center justify-center">
                          <div className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                        </div>
                      </motion.div>

                      <div className="flex justify-between mt-4 px-1">
                        {[
                          { val: '15', label: 'Bajo' },
                          { val: '18.5', label: 'Normal' },
                          { val: '25', label: 'Sobrepeso' },
                          { val: '30', label: 'Obeso' },
                          { val: '40+', label: 'Extremo' }
                        ].map((tick, i) => (
                          <div key={i} className="flex flex-col items-center">
                            <div className="w-0.5 h-2 bg-white/10 mb-2" />
                            <span className="text-[9px] font-black text-white/20 tracking-tighter">{tick.val}</span>
                            <span className="text-[8px] font-bold text-white/10 uppercase mt-1">{tick.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </GlassCard>
              ) : (
                <GlassCard className="p-10 bg-[#0a0a0a] border-white/5 flex flex-col items-center justify-center text-center group border-dashed">
                  <div className="w-20 h-20 rounded-3xl bg-white/5 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform border border-white/10">
                    <Activity size={32} className="text-white/20" />
                  </div>
                  <h3 className="text-xl font-black italic uppercase tracking-tighter text-white mb-2">Sin datos de IMC</h3>
                  <p className="text-sm text-white/40 max-w-sm mb-8 font-medium">Registra las medidas corporales del miembro para visualizar su estado físico y evolución en tiempo real.</p>
                  <button 
                    onClick={() => setIsMeasuresModalOpen(true)}
                    className="btn-zenith text-xs h-12 px-8 flex items-center gap-3"
                  >
                    <Plus size={18} /> Registrar medidas ahora
                  </button>
                </GlassCard>
              )}
            </motion.div>
          )}
        </AnimatePresence>


        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            
            {/* PESTAÑA: RESUMEN */}
            {tab === 'resumen' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <GlassCard className="p-6 bg-[#111]">
                  <h3 className="text-sm font-black italic uppercase tracking-widest mb-6">Actividad reciente</h3>
                  <div className="space-y-0 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-brand-primario/30 scrollbar-track-transparent">
                    {[
                      ...(miembro.asistencias || []).map(a => ({
                        icon: <CheckCircle2 size={14} />,
                        text: 'Asistió al gimnasio',
                        time: a.entrada,
                        color: '#C1F429'
                      })),
                      ...(miembro.pagos || []).map(p => ({
                        icon: <CreditCard size={14} />,
                        text: `Pago $${p.monto.toLocaleString()} recibido`,
                        time: p.creado_en,
                        color: '#C1F429'
                      })),
                      ...(miembro.medidas_historial || []).map(m => ({
                        icon: <Activity size={14} />,
                        text: 'Medidas corporales actualizadas',
                        time: m.fecha,
                        color: '#3b82f6'
                      }))
                    ]
                    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
                    .map((act, idx) => (
                      <div key={idx} className="flex items-center gap-4 py-4 border-b border-white/5 last:border-0 group/act">
                        <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center shrink-0 border border-white/10 transition-all group-hover/act:scale-110" style={{ color: act.color, backgroundColor: `${act.color}08`, borderColor: `${act.color}20` }}>
                          {act.icon}
                        </div>
                        <div className="flex-1">
                          <p className="text-[13px] font-bold text-white/90 group-hover/act:text-white transition-colors">{act.text}</p>
                          <p className="text-[10px] font-black uppercase text-white/30 tracking-widest mt-1">
                            {format(new Date(act.time), 'd MMM, HH:mm', { locale: es })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </GlassCard>

                <div className="relative overflow-hidden rounded-[32px] backdrop-blur-[20px] border border-white/[0.06] hover:border-brand-primario/20 shadow-[0_20px_40px_rgba(0,0,0,0.4)] hover:shadow-[0_30px_60px_rgba(0,0,0,0.5)] group transition-all duration-500 p-6 bg-[#111]">
                  <div className="absolute inset-0 bg-gradient-to-br from-white/[0.05] to-transparent pointer-events-none" />
                  <div className="absolute -inset-[100%] bg-gradient-to-r from-transparent via-white/[0.03] to-transparent group-hover:animate-shimmer pointer-events-none" />
                  
                  <div className="relative z-10">
                    <h3 className="text-sm font-black italic uppercase tracking-widest mb-6">Heatmap de asistencia</h3>
                    
                    <div className="flex flex-col items-center py-4">
                      <div className="grid grid-cols-7 gap-3 w-full max-w-md mb-6">
                        {heatmapData.map((count, i) => {
                          let bg = "#1e1e1e";
                          if (count === 1) bg = "rgba(193, 244, 41, 0.3)";
                          if (count === 2) bg = "rgba(193, 244, 41, 0.7)";
                          if (count >= 3) bg = "rgba(193, 244, 41, 1)";
                          
                          return (
                            <div 
                              key={i} 
                              className="aspect-square rounded-[6px] transition-all duration-300 hover:scale-110 hover:shadow-[0_0_15px_rgba(193,244,41,0.3)]" 
                              style={{ backgroundColor: bg }}
                              title={`${count} visitas`}
                            />
                          )
                        })}
                      </div>
                      
                      <div className="flex items-center gap-2 text-[10px] font-bold text-white/40 uppercase tracking-widest mb-4">
                        <span>Menos</span>
                        <div className="flex gap-1">
                          {["#1e1e1e", "rgba(193, 244, 41, 0.3)", "rgba(193, 244, 41, 0.7)", "#C1F429"].map((c, i) => (
                            <div key={i} className="w-3 h-3 rounded-[2px] border border-white/5" style={{ backgroundColor: c }} />
                          ))}
                        </div>
                        <span>Más</span>
                      </div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-white/30 text-center">Últimas 5 semanas de actividad</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* PESTAÑA: ASISTENCIA */}
            {tab === 'asistencia' && (
              <div className="space-y-6">
                <div className="relative overflow-hidden rounded-[32px] p-8 backdrop-blur-[30px] border border-white/[0.08] hover:border-brand-primario/30 shadow-[0_30px_60px_rgba(0,0,0,0.6)] group transition-all duration-700 bg-[#0a0a0a]/90">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-brand-primario/5 blur-[80px] rounded-full pointer-events-none" />
                  <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent pointer-events-none" />
                  
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-12">
                      <div>
                        <h3 className="text-xl font-black italic uppercase tracking-tighter text-white">Rendimiento Mensual</h3>
                        <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/40">Análisis de flujo de actividad</p>
                      </div>
                      <div className="text-right">
                        <p className="text-4xl font-black italic text-brand-primario tracking-tighter drop-shadow-[0_0_15px_rgba(193,244,41,0.3)]">
                          {miembro.total_visitas || 0}
                        </p>
                        <p className="text-[9px] font-black uppercase text-white/20 tracking-widest">Visitas Totales</p>
                      </div>
                    </div>

                    <div className="h-[200px] flex items-end justify-between gap-4 mb-2 px-2">
                      {monthlyCounts.map((val, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-4 group/bar relative">
                          <div 
                            className="w-full bg-gradient-to-t from-brand-primario/10 via-brand-primario/40 to-brand-primario rounded-t-xl transition-all duration-500 group-hover/bar:brightness-125 group-hover/bar:shadow-[0_0_25px_rgba(193,244,41,0.4)] relative" 
                            style={{ height: `${Math.max(8, (val / (Math.max(...monthlyCounts) || 1)) * 100)}%` }}
                          >
                            {/* Número de visitas siempre visible */}
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-white/5 backdrop-blur-xl border border-white/10 px-2 py-0.5 rounded-md text-[10px] font-black text-white shadow-xl z-20">
                              {val}
                            </div>
                          </div>
                          <span className="text-[9px] font-black text-white/20 group-hover/bar:text-brand-primario transition-colors uppercase tracking-tighter">
                            {['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'][i]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <GlassCard className="p-6 bg-[#111] border-white/5">
                    <h4 className="text-[11px] font-black uppercase tracking-widest text-white/40 mb-6 flex items-center gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-brand-primario" />
                      Últimos Ingresos
                    </h4>
                    <div className="space-y-4 max-h-[320px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-brand-primario/30 scrollbar-track-transparent">
                      {(miembro.asistencias || [])
                        .sort((a: any, b: any) => new Date(b.entrada).getTime() - new Date(a.entrada).getTime())
                        .map((a: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
                            <div className="flex items-center gap-4">
                              <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center text-brand-primario">
                                <LogIn size={14} />
                              </div>
                              <div>
                                <p className="text-[11px] font-black text-white uppercase">{format(new Date(a.entrada), 'eeee d MMMM', { locale: es })}</p>
                                <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest">{format(new Date(a.entrada), 'hh:mm aa')}</p>
                              </div>
                            </div>
                            <span className="text-[9px] font-black text-white/20 uppercase bg-white/5 px-2 py-1 rounded-md">{a.metodo || 'QR'}</span>
                          </div>
                        ))}
                    </div>
                  </GlassCard>

                  <GlassCard className="p-0 bg-[#0d0d0d] border-white/5 overflow-hidden group">
                    <div className="p-10 flex flex-col items-center text-center space-y-10">
                      {/* Nucleo de Datos Central */}
                      <div className="relative">
                        <div className="w-24 h-24 rounded-full border border-white/5 flex items-center justify-center relative group-hover:border-brand-primario/30 transition-all duration-700">
                          {/* Anillos orbitales */}
                          <div className="absolute inset-2 rounded-full border border-brand-primario/10 animate-[spin_10s_linear_infinite]" />
                          <div className="absolute inset-4 rounded-full border border-white/5 animate-[spin_15s_linear_infinite_reverse]" />
                          
                          <Download size={28} className="text-brand-primario relative z-10 group-hover:scale-110 transition-transform" />
                        </div>
                        
                        {/* Glow de Nucleo */}
                        <div className="absolute inset-0 bg-brand-primario/5 blur-2xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>

                      {/* Bloque de Información Simétrico */}
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <p className="text-[10px] font-black uppercase tracking-[0.4em] text-brand-primario/60">Master Database</p>
                          <h4 className="text-3xl font-black italic uppercase tracking-tighter text-white">
                            Auditoría <span className="text-brand-primario">Élite</span>
                          </h4>
                        </div>
                        
                        <p className="text-[11px] font-medium text-white/30 uppercase tracking-[0.2em] max-w-[240px] leading-relaxed mx-auto">
                          Generación instantánea de expediente biométrico en formato PDF
                        </p>
                      </div>

                      {/* Botón de Comando Maestro */}
                      <button 
                        onClick={handleExportarAsistencia}
                        className="relative w-full group/btn overflow-hidden"
                      >
                        <div className="absolute inset-0 bg-brand-primario rounded-xl transition-all duration-300 group-hover/btn:brightness-110" />
                        <div className="relative h-14 flex items-center justify-center gap-3 text-black text-[11px] font-black uppercase tracking-[0.3em]">
                          <FileText size={18} />
                          Generar Reporte
                        </div>
                      </button>
                    </div>

                    {/* Footer con Metadatos */}
                    <div className="border-t border-white/5 p-4 bg-white/[0.01] flex justify-center gap-8">
                      <div className="flex flex-col items-center">
                        <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">Estado</span>
                        <span className="text-[9px] font-black text-white/60 uppercase">Encriptado</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">Formato</span>
                        <span className="text-[9px] font-black text-white/60 uppercase">PDF v2.0</span>
                      </div>
                    </div>
                  </GlassCard>
                </div>
              </div>
            )}

            {/* PESTAÑA: MEDIDAS */}
            {tab === 'medidas' && (
              <div className="space-y-6">
                <div className="flex justify-end">
                  <button 
                    onClick={() => { setMedidaAEditar(null); setIsMeasuresModalOpen(true); }}
                    className="btn-zenith text-[10px] px-8 py-3 flex items-center gap-3"
                  >
                    <Plus size={16} /> REGISTRAR NUEVAS MEDIDAS
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <MetricCircle 
                    label="Peso" 
                    value={medidas?.peso_kg || 0} 
                    unit="kg" 
                    color="#C1F429"
                    delta="-1.2kg"
                  />
                  <MetricCircle 
                    label="IMC" 
                    value={medidas?.imc || 0} 
                    unit="" 
                    color="#3b82f6"
                    delta="Normal"
                  />
                  <MetricCircle 
                    label="Grasa corporal" 
                    value={medidas?.grasa_corporal || medidas?.grasa_corporal_pct || 0} 
                    unit="%" 
                    color="#f59e0b" 
                    delta="-3.9%" 
                  />
                  <MetricCircle 
                    label="Masa muscular" 
                    value={medidas?.masa_muscular || medidas?.masa_muscular_kg || 0} 
                    unit="kg" 
                    color="#ef4444" 
                    delta="+0.8kg" 
                  />
                  <MetricCircle 
                    label="Agua Corporal" 
                    value={medidas?.agua_corporal_pct || 0} 
                    unit="%" 
                    color="#06b6d4" 
                    delta="Óptimo" 
                  />
                  <MetricCircle 
                    label="Masa Ósea" 
                    value={medidas?.masa_osea_kg || 0} 
                    unit="kg" 
                    color="#14b8a6" 
                    delta="Estable" 
                  />
                  <MetricCircle 
                    label="Grasa Visceral" 
                    value={medidas?.grasa_visceral || 0} 
                    unit="nivel" 
                    color="#ef4444" 
                    delta="Saludable" 
                  />
                  <MetricCircle 
                    label="Metabolismo Basal" 
                    value={medidas?.metabolismo_basal || 0} 
                    unit="kcal" 
                    color="#f59e0b" 
                    delta="Kcal/día" 
                  />
                  <MetricCircle 
                    label="Edad Corporal" 
                    value={medidas?.edad_corporal || 0} 
                    unit="años" 
                    color="#C1F429" 
                    delta="Óptimo" 
                  />
                  <MetricCircle 
                    label="Cintura" 
                    value={medidas?.cintura_cm || 0} 
                    unit="cm" 
                    color="#a855f7" 
                    delta="-2cm" 
                  />
                  <MetricCircle 
                    label="Cadera" 
                    value={medidas?.cadera_cm || 0} 
                    unit="cm" 
                    color="#ec4899" 
                    delta="Estable" 
                  />
                  <MetricCircle 
                    label="Bíceps" 
                    value={medidas?.brazo_cm || 0} 
                    unit="cm" 
                    color="#06b6d4" 
                    delta="+1cm" 
                  />
                </div>

                <GlassCard className="p-8 bg-[#111] border-brand-primario/10">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h4 className="text-lg font-black italic uppercase tracking-tighter">Última medición registrada</h4>
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30">
                        {medidas?.fecha ? format(new Date(medidas.fecha), 'eeee d MMMM, yyyy', { locale: es }) : 'No hay registros'}
                      </p>
                    </div>
                    {medidas && (
                      <button 
                        onClick={() => { setMedidaAEditar(medidas); setIsMeasuresModalOpen(true); }}
                        className="px-6 py-2 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest hover:bg-brand-primario hover:text-black transition-all flex items-center gap-2"
                      >
                        <Edit3 size={14} /> Editar Medidas Actuales
                      </button>
                    )}
                  </div>
                  
                  <div className="flex gap-4">
                     <button 
                        onClick={handleExportarHistorial}
                        className="flex-1 btn-zenith-outline text-[10px] py-4 bg-white/5 flex items-center justify-center gap-3"
                      >
                        <Download size={16}/> EXPORTAR HISTORIAL COMPLETO
                      </button>
                  </div>
                </GlassCard>

                {/* Historial de Mediciones */}
                <GlassCard className="bg-[#111] p-0 overflow-hidden border border-white/5">
                  <div className="p-4 border-b border-white/5 flex justify-between items-center">
                    <span className="text-sm font-black italic uppercase tracking-widest">
                      Historial de Mediciones ({miembro.medidas_historial?.length || 0})
                    </span>
                  </div>
                  
                  {(!miembro.medidas_historial || miembro.medidas_historial.length === 0) ? (
                    <div className="p-8 text-center text-xs font-bold uppercase tracking-widest text-white/30">
                      No hay mediciones registradas en el historial
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b border-white/5">
                            {['Fecha', 'Peso', 'IMC', 'Grasa', 'Músculo', 'Cintura', 'Cadera', ''].map(h => (
                              <th key={h} className="p-3 text-left text-[10px] font-black uppercase tracking-widest text-white/40">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {miembro.medidas_historial.map((m: any, i: number) => (
                            <tr key={m.id || i} className="border-b border-[#0e0e0e] hover:bg-white/5 transition-colors">
                              <td className="p-3 text-[10px] font-mono text-white/50">
                                {m.fecha ? format(new Date(m.fecha + 'T12:00:00'), 'yyyy-MM-dd') : '--'}
                              </td>
                              <td className="p-3 text-sm font-black text-white italic">{m.peso_kg ? `${m.peso_kg} kg` : '--'}</td>
                              <td className="p-3 text-xs text-brand-primario font-bold">{m.imc || '--'}</td>
                              <td className="p-3 text-xs text-orange-400 font-bold">{m.grasa_corporal ? `${m.grasa_corporal}%` : '--'}</td>
                              <td className="p-3 text-xs text-red-400 font-bold">{m.masa_muscular ? `${m.masa_muscular} kg` : '--'}</td>
                              <td className="p-3 text-xs text-white/80">{m.cintura_cm ? `${m.cintura_cm} cm` : '--'}</td>
                              <td className="p-3 text-xs text-white/80">{m.cadera_cm ? `${m.cadera_cm} cm` : '--'}</td>
                              <td className="p-3 text-right flex justify-end gap-2">
                                <button 
                                  onClick={() => { setMedidaAEditar(m); setIsMeasuresModalOpen(true); }}
                                  className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors"
                                >
                                  <Edit size={14} />
                                </button>
                                <button 
                                  onClick={() => { setMedidaToDelete(m.id); setModalConfirmMedidaOpen(true); }}
                                  className="p-1.5 bg-red-500/10 hover:bg-red-500 rounded-lg text-red-500 hover:text-white transition-colors"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </GlassCard>
              </div>
            )}

            {/* PESTAÑA: PAGOS */}
            {tab === 'pagos' && (
              <GlassCard className="bg-[#111] p-0 overflow-hidden border border-white/5">
                <div className="p-4 border-b border-white/5 flex justify-between items-center">
                  <span className="text-sm font-black italic uppercase tracking-widest">Historial de pagos ({pagos?.length || 0})</span>
                  <button className="btn-zenith-outline text-[10px] py-1.5 px-3 bg-white/5 flex items-center gap-2">
                    <FileText size={12} /> Exportar
                  </button>
                </div>
                
                {(!pagos || pagos.length === 0) ? (
                  <div className="p-8 text-center text-xs font-bold uppercase tracking-widest text-white/30">
                    No hay pagos registrados
                  </div>
                ) : (
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-white/5">
                        {['Plan', 'Monto', 'Método', 'Estado', 'Fecha', ''].map(h => (
                          <th key={h} className="p-3 text-left text-[10px] font-black uppercase tracking-widest text-white/40">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {pagos.map((p: any, i: number) => (
                        <tr key={i} className="border-b border-[#0e0e0e] hover:bg-white/5 transition-colors">
                          <td className="p-3 text-xs text-white/80 font-bold uppercase">{miembro.nombre_plan || 'Plan'}</td>
                          <td className="p-3 text-sm font-black text-white italic">${p.monto.toLocaleString()}</td>
                          <td className="p-3">
                            <span className="px-2 py-1 bg-white/10 rounded-lg text-[9px] font-black uppercase tracking-widest">{p.metodo}</span>
                          </td>
                          <td className="p-3">
                            <span className="px-2 py-1 bg-green-500/10 text-green-500 border border-green-500/20 rounded-lg text-[9px] font-black uppercase tracking-widest">
                              Completado
                            </span>
                          </td>
                          <td className="p-3 text-[10px] font-mono text-white/50">{format(new Date(p.creado_en), 'yyyy-MM-dd HH:mm')}</td>
                          <td className="p-3 text-right">
                            <button className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-white/60 transition-colors">
                              <FileText size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </GlassCard>
            )}

            {/* PESTAÑA: NOTAS */}
            {tab === 'notas' && (
              <GlassCard className="p-6 bg-[#111] border border-white/5">
                <textarea 
                  className="w-full h-[180px] bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-white resize-vertical outline-none focus:border-brand-primario focus:bg-white/10 transition-all mb-4"
                  placeholder="Notas de entrenadores, observaciones médicas, preferencias..."
                  value={notasTemp}
                  onChange={(e) => setNotasTemp(e.target.value)}
                />
                <div className="flex justify-end gap-3">
                  <button onClick={() => setNotasTemp('')} className="btn-zenith-outline text-xs px-6 py-2 bg-white/5">
                    Limpiar
                  </button>
                  <button 
                    onClick={handleGuardarNotas}
                    disabled={guardandoNotas}
                    className="btn-zenith text-xs px-6 py-2 flex items-center gap-2"
                  >
                    {guardandoNotas ? <span className="w-4 h-4 rounded-full border-2 border-black/20 border-t-black animate-spin"/> : <><Save size={14}/> Guardar notas</>}
                  </button>
                </div>
              </GlassCard>
            )}

            {/* PESTAÑA: EXPEDIENTE COMPLETO */}
            {tab === 'expediente' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-up">
                
                {/* 1. Información Personal */}
                <GlassCard className="p-8 bg-[#111] border-white/5 flex flex-col gap-6">
                  <div className="flex items-center gap-3 border-b border-white/5 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                      <User size={20} className="text-blue-500" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black italic uppercase tracking-widest text-white">Datos Personales</h4>
                      <p className="text-[10px] uppercase text-white/40 tracking-[0.2em]">Identidad y Contacto</p>
                    </div>
                  </div>
                  
                  <div className="space-y-4 flex-1">
                    <div className="flex justify-between items-center py-2 border-b border-white/[0.02]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">DNI/Pasaporte</span>
                      <span className="text-sm font-black italic text-white">{miembro.documento_identidad || 'No registrado'}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/[0.02]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">F. Nacimiento</span>
                      <span className="text-sm font-black italic text-white">{miembro.fecha_nacimiento ? format(new Date(miembro.fecha_nacimiento), 'dd MMM yyyy', { locale: es }) : 'No registrada'}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/[0.02]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Género</span>
                      <span className="text-sm font-black italic text-white uppercase">{miembro.genero === 'M' ? 'Masculino' : miembro.genero === 'F' ? 'Femenino' : miembro.genero === 'otro' ? 'Otro' : 'No registrado'}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/[0.02]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Dirección</span>
                      <span className="text-[11px] font-bold text-white/80 max-w-[150px] text-right truncate" title={miembro.direccion}>{miembro.direccion || 'No registrada'}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/[0.02]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Nivel Físico</span>
                      <span className="text-[10px] font-black uppercase tracking-widest px-2 py-1 bg-white/5 rounded-md text-brand-primario">{miembro.nivel_fisico || 'Principiante'}</span>
                    </div>
                  </div>
                </GlassCard>

                {/* 2. Información Médica & Emergencia */}
                <GlassCard className="p-8 bg-[#111] border-white/5 flex flex-col gap-6">
                  <div className="flex items-center gap-3 border-b border-white/5 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                      <HeartPulse size={20} className="text-red-500" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black italic uppercase tracking-widest text-white">Perfil Médico</h4>
                      <p className="text-[10px] uppercase text-white/40 tracking-[0.2em]">Salud y Emergencias</p>
                    </div>
                  </div>
                  
                  <div className="space-y-4 flex-1">
                    <div className="flex justify-between items-center py-2 border-b border-white/[0.02]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Tipo de Sangre</span>
                      <span className="text-lg font-black italic text-red-400 flex items-center gap-2">
                        {miembro.tipo_sangre || '--'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/[0.02]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">EPS / Seguro</span>
                      <span className="text-xs font-black italic text-white uppercase">{miembro.eps || 'No registrada'}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/[0.02]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">ARL</span>
                      <span className="text-xs font-black italic text-white uppercase">{miembro.arl || 'No registrada'}</span>
                    </div>
                    <div className="pt-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-red-500/80 mb-2 block flex items-center gap-2">
                        <ShieldAlert size={12} /> Contacto de Emergencia
                      </span>
                      <div className="bg-red-500/5 border border-red-500/10 rounded-xl p-3">
                        <p className="text-sm font-black italic text-white mb-1">{miembro.contacto_emergencia || 'No registrado'}</p>
                        <p className="text-[10px] font-bold tracking-widest text-white/40 flex items-center gap-2">
                          <Phone size={10} /> {miembro.telefono_emergencia || '--'}
                        </p>
                      </div>
                    </div>
                  </div>
                </GlassCard>

                {/* 3. Sistema y Membresía */}
                <GlassCard className="p-8 bg-[#111] border-white/5 flex flex-col gap-6">
                  <div className="flex items-center gap-3 border-b border-white/5 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-brand-primario/10 flex items-center justify-center">
                      <Award size={20} className="text-brand-primario" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black italic uppercase tracking-widest text-white">Datos del Sistema</h4>
                      <p className="text-[10px] uppercase text-white/40 tracking-[0.2em]">Membresía y Gamificación</p>
                    </div>
                  </div>
                  
                  <div className="space-y-4 flex-1">
                    <div className="flex justify-between items-center py-2 border-b border-white/[0.02]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">ID Sistema</span>
                      <span className="text-[9px] font-mono text-white/20 select-all truncate max-w-[150px]">{miembro.id}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/[0.02]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Miembro desde</span>
                      <span className="text-xs font-black italic text-white uppercase">
                        {miembro.fecha_ingreso ? format(new Date(miembro.fecha_ingreso), 'dd MMM yyyy', { locale: es }) : '--'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/[0.02]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Referido por</span>
                      <span className="text-xs font-bold text-white/60">
                        {miembro.referido_por ? (
                          <span className="flex items-center gap-1"><UserCheck size={12} className="text-brand-primario"/> Asignado</span>
                        ) : 'Nadie'}
                      </span>
                    </div>
                    
                    <div className="pt-2 space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-brand-primario/80 block flex items-center gap-2">
                        <Tag size={12} /> Etiquetas del Perfil
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {miembro.etiquetas && miembro.etiquetas.length > 0 ? (
                          miembro.etiquetas.map((etq, idx) => (
                            <span key={idx} className="px-2 py-1 bg-white/5 border border-white/10 rounded-md text-[9px] font-black uppercase tracking-widest text-white/60">
                              {etq}
                            </span>
                          ))
                        ) : (
                          <span className="text-[10px] font-bold italic text-white/20">Sin etiquetas</span>
                        )}
                      </div>
                    </div>
                  </div>
                </GlassCard>

                {/* 4. Notas Médicas (Ancho Completo) */}
                {(miembro.notas_medicas || miembro.observaciones_internas) && (
                  <GlassCard className="p-8 bg-[#111] border-red-500/10 lg:col-span-3">
                    <h4 className="text-[11px] font-black uppercase tracking-widest text-red-400 mb-4 flex items-center gap-2">
                      <ShieldAlert size={14} /> Observaciones Médicas Especiales
                    </h4>
                    <p className="text-sm font-medium text-white/80 leading-relaxed bg-red-500/5 p-4 rounded-xl border border-red-500/10">
                      {miembro.notas_medicas || miembro.observaciones_internas}
                    </p>
                  </GlassCard>
                )}
              </div>
            )}

            {/* PESTAÑA: RUTINAS */}
            {tab === 'rutinas' && (
              <div className="space-y-6">
                <TabRutinas
                  miembroId={miembro.id}
                  gimnasioId={miembro.gimnasio_id || perfil?.gimnasio_id || ''}
                  miembroNombre={miembro.nombre_completo}
                />
              </div>
            )}

            {/* PESTAÑA: CLASES */}
            {tab === 'clases' && (
              <div className="space-y-6">
                <TabClases
                  miembroId={miembro.id}
                  gimnasioId={miembro.gimnasio_id || perfil?.gimnasio_id || ''}
                  miembroNombre={miembro.nombre_completo}
                />
              </div>
            )}

            {/* PESTAÑA: GESTIÓN ADMINISTRATIVA */}
            {tab === 'gestion' && (
              <div className="space-y-6">
                {/* Row de acciones rápidas */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                  {/* 1. Estado del Miembro */}
                  <GlassCard className="p-6 bg-[#111] border-white/5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                        <User size={18} className="text-blue-400" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Estado</p>
                        <p className="text-sm font-black italic uppercase text-white">Acceso</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {(['activo', 'inactivo', 'suspendido'] as const).map(est => (
                        <button
                          key={est}
                          onClick={async () => {
                            try {
                              await memberService.update(miembro.id, { estado: est })
                              setMiembro({ ...miembro, estado: est })
                              toast.success(`Estado cambiado a ${est.toUpperCase()}`)
                            } catch { toast.error('Error al cambiar estado') }
                          }}
                          className={cn(
                            "w-full py-2.5 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all text-left flex items-center justify-between",
                            miembro.estado === est
                              ? est === 'activo' ? "bg-green-500/15 border-green-500/30 text-green-400" : est === 'suspendido' ? "bg-yellow-500/15 border-yellow-500/30 text-yellow-400" : "bg-red-500/15 border-red-500/30 text-red-400"
                              : "bg-white/[0.03] border-white/10 text-white/30 hover:text-white/60 hover:border-white/20"
                          )}
                        >
                          {est}
                          {miembro.estado === est && <CheckCircle2 size={14} />}
                        </button>
                      ))}
                    </div>
                  </GlassCard>

                  {/* 2. Acceso a la App */}
                  <GlassCard className="p-6 bg-[#111] border-white/5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-9 h-9 rounded-xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center">
                        <Smartphone size={18} className="text-brand-primario" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-white/40">App Móvil</p>
                        <p className="text-sm font-black italic uppercase text-white">Acceso Digital</p>
                      </div>
                    </div>
                    <p className="text-xs text-white/40 mb-4 leading-relaxed">
                      Habilita el acceso a la app para que el miembro pueda ver sus clases, reservas y medidas.
                    </p>
                    <button
                      onClick={() => {
                        if (!miembro.email) { toast.error('El miembro necesita un email'); return }
                        setModalHabilitarAcceso(true)
                      }}
                      disabled={habilitandoAcceso}
                      className="w-full btn-zenith text-[10px] h-11 flex items-center justify-center gap-2"
                    >
                      {habilitandoAcceso ? <span className="w-4 h-4 rounded-full border-2 border-black/20 border-t-black animate-spin"/> : <><Smartphone size={14}/> Habilitar / Restablecer</>}
                    </button>
                  </GlassCard>

                  {/* 3. Membresía & Renovación */}
                  <GlassCard className="p-6 bg-[#111] border-white/5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-9 h-9 rounded-xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center">
                        <CreditCard size={18} className="text-brand-primario" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Membresía</p>
                        <p className="text-sm font-black italic uppercase text-white truncate">{miembro.nombre_plan || 'Sin Plan'}</p>
                      </div>
                    </div>
                    <div className="space-y-2 mb-4">
                      <div className="flex justify-between">
                        <span className="text-[10px] text-white/30 uppercase tracking-widest">Vence</span>
                        <span className={cn("text-[10px] font-black uppercase", diasRestantes > 0 ? "text-white/70" : "text-red-400")}>
                          {miembro.fin_membresia ? format(new Date(miembro.fin_membresia), 'dd MMM yyyy', { locale: es }) : 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[10px] text-white/30 uppercase tracking-widest">Días restantes</span>
                        <span className={cn("text-[10px] font-black uppercase", diasRestantes > 0 ? "text-brand-primario" : "text-red-400")}>
                          {diasRestantes > 0 ? `${diasRestantes} días` : 'VENCIDO'}
                        </span>
                      </div>
                      <div className="h-1 bg-white/5 rounded-full overflow-hidden mt-2">
                        <div
                          className={cn("h-full rounded-full transition-all", diasRestantes <= 0 ? "bg-red-500" : diasRestantes < 7 ? "bg-yellow-500" : "bg-brand-primario")}
                          style={{ width: `${Math.min(100, Math.max(0, (diasRestantes / 30) * 100))}%` }}
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => setModalRenovarAbierto(true)}
                      className="w-full btn-zenith text-[10px] h-11 flex items-center justify-center gap-2"
                    >
                      <Plus size={14}/> Renovar Membresía
                    </button>
                  </GlassCard>
                </div>

                {/* Historial de Pagos */}
                <GlassCard className="bg-[#111] p-0 overflow-hidden border border-white/5">
                  <div className="p-5 border-b border-white/5 flex justify-between items-center">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Historial Financiero</p>
                      <h4 className="text-sm font-black italic uppercase text-white">Pagos del Miembro ({pagos?.length || 0})</h4>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-white/30 uppercase tracking-widest">Total pagado</p>
                      <p className="text-lg font-black italic text-brand-primario">
                        ${(pagos || []).reduce((sum: number, p: any) => sum + (p.monto || 0), 0).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  {(!pagos || pagos.length === 0) ? (
                    <div className="p-10 text-center text-xs font-bold uppercase tracking-widest text-white/20">
                      No hay pagos registrados
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b border-white/5">
                            {['Fecha', 'Plan', 'Monto', 'Método', 'Estado', ''].map(h => (
                              <th key={h} className="p-3 text-left text-[10px] font-black uppercase tracking-widest text-white/30">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {pagos.map((p: any, i: number) => (
                            <tr key={i} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                              <td className="p-3 text-[10px] font-mono text-white/40">{format(new Date(p.creado_en), 'dd MMM yyyy', { locale: es })}</td>
                              <td className="p-3 text-xs font-bold text-white/70 uppercase">{miembro.nombre_plan || 'Plan'}</td>
                              <td className="p-3 text-sm font-black italic text-white">${p.monto?.toLocaleString()}</td>
                              <td className="p-3">
                                <span className="px-2 py-1 bg-white/5 border border-white/10 rounded-md text-[9px] font-black uppercase tracking-widest text-white/50">{p.metodo || 'Efectivo'}</span>
                              </td>
                              <td className="p-3">
                                <span className="px-2 py-1 bg-green-500/10 text-green-400 border border-green-500/20 rounded-md text-[9px] font-black uppercase tracking-widest">Pagado</span>
                              </td>
                              <td className="p-3 text-right">
                                <button className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors">
                                  <FileText size={13} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </GlassCard>

                {/* Acciones peligrosas */}
                <GlassCard className="p-6 bg-[#111] border-red-500/10">
                  <h4 className="text-[11px] font-black uppercase tracking-widest text-red-400 mb-4 flex items-center gap-2">
                    <ShieldAlert size={14} /> Zona de Riesgo
                  </h4>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => setIsEditModalOpen(true)}
                      className="flex items-center gap-2 px-5 h-10 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/60 hover:text-white hover:bg-white/10 transition-all"
                    >
                      <Edit3 size={14}/> Editar Perfil Completo
                    </button>
                    <button
                      onClick={() => setIsAssignTrainerOpen(true)}
                      className="flex items-center gap-2 px-5 h-10 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/60 hover:text-white hover:bg-white/10 transition-all"
                    >
                      <Dumbbell size={14}/> Cambiar Entrenador
                    </button>
                    <button
                      onClick={() => setIsDeleteModalOpen(true)}
                      className="flex items-center gap-2 px-5 h-10 rounded-xl bg-red-500/10 border border-red-500/20 text-[10px] font-black uppercase tracking-widest text-red-400 hover:bg-red-500 hover:text-white transition-all"
                    >
                      <Trash2 size={14}/> Eliminar Miembro
                    </button>
                  </div>
                </GlassCard>
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </div>

      {/* MODALES */}
      <ModalEditarPerfil 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        miembro={miembro}
        onSuccess={(m) => setMiembro({ ...miembro, ...m })}
      />

      <ModalEliminarMiembro
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        miembro={miembro}
        onSuccess={() => router.push('/miembros')}
      />

      <ModalRegistrarMedidas
        isOpen={isMeasuresModalOpen}
        onClose={() => setIsMeasuresModalOpen(false)}
        miembroId={miembro.id}
        initialData={medidaAEditar}
        onSuccess={() => cargarMiembro(true)}
      />

      <ModalAsignarEntrenador 
        isOpen={isAssignTrainerOpen}
        onClose={() => setIsAssignTrainerOpen(false)}
        miembroId={miembro.id}
        gimnasioId={miembro.gimnasio_id}
        entrenadorAsignadoId={miembro.entrenador_asignado}
        onSuccess={cargarMiembro}
      />

      <ModalRenovarMembresia
        abierto={modalRenovarAbierto}
        onCerrar={() => setModalRenovarAbierto(false)}
        miembro={{
          id: miembro.id,
          nombre_completo: miembro.nombre_completo,
          gimnasio_id: miembro.gimnasio_id || perfil?.gimnasio_id || '',
          nombre_plan: miembro.nombre_plan,
          precio_plan: miembro.precio_plan,
          fin_membresia: miembro.fin_membresia,
          plan_id: miembro.plan_id,
          duracion_plan_dias: miembro.duracion_plan_dias,
        }}
        onExito={cargarMiembro}
      />

      <ModalHabilitarAccesoApp
        abierto={modalHabilitarAcceso}
        onCerrar={() => setModalHabilitarAcceso(false)}
        email={miembro.email || ''}
        onConfirmar={handleHabilitarAcceso}
      />

      {/* Modal Pase Digital QR */}
      <AnimatePresence>
        {isQrModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsQrModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-[90vw] sm:max-w-[360px] bg-black/60 border border-white/10 rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-8 !overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.8)] z-10 flex flex-col items-center group/modal"
            >
              <div className="absolute -inset-1 bg-gradient-to-r from-brand-primario/20 to-brand-terciario/20 rounded-[2rem] sm:rounded-[2.5rem] blur-xl opacity-30 group-hover/modal:opacity-60 transition duration-1000" />
              <div className="absolute inset-0 bg-gradient-to-br from-brand-primario/5 to-transparent pointer-events-none" />
              <button
                onClick={() => setIsQrModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 text-white/40 hover:text-white transition-colors text-xs font-black uppercase tracking-widest bg-white/5 border border-white/10 px-3 py-1.5 rounded-xl z-20"
              >
                Cerrar
              </button>
              <div className="flex flex-col items-center gap-4 sm:gap-6 mt-4 sm:mt-6 w-full relative z-10">
                <div className="flex flex-col items-center gap-1 sm:gap-1.5 text-center">
                  <h3 className="text-lg sm:text-xl font-black italic uppercase text-white tracking-tighter">
                    ZENITH <span className="text-brand-primario">ELITE</span>
                  </h3>
                  <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.4em] text-white/30">Pase Digital de Acceso</p>
                </div>
                <div className="p-4 sm:p-5 bg-black rounded-[1.5rem] sm:rounded-[2rem] border border-white/10 relative overflow-hidden flex items-center justify-center shadow-[0_20px_40px_rgba(0,0,0,0.6)]">
                  <div className="absolute top-0 left-0 w-full h-[2px] bg-brand-primario/60 animate-scan pointer-events-none" />
                  <QRCodeSVG
                    value={miembro.codigo_miembro || miembro.id}
                    size={160}
                    bgColor="#000000"
                    fgColor="#C1F429"
                    level="H"
                    includeMargin={false}
                  />
                </div>
                <div className="text-center w-full space-y-0.5 sm:space-y-1">
                  <p className="text-xs sm:text-sm font-black italic uppercase text-white tracking-tight leading-none truncate">{miembro.nombre_completo}</p>
                  <p className="text-[9px] sm:text-[10px] font-mono text-brand-primario tracking-widest uppercase">{miembro.codigo_miembro || 'SIN CODIGO'}</p>
                </div>
                <div className="w-full h-px bg-white/5" />
                <div className="flex items-center gap-2 sm:gap-2.5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-white/40 bg-white/5 py-2.5 sm:py-3 px-4 sm:px-5 rounded-2xl border border-white/5 w-full justify-center">
                  <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-brand-primario animate-pulse shadow-[0_0_10px_#c1f429]" />
                  Escanear para Check-In
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ModalConfirmacionEliminar
        isOpen={modalConfirmMedidaOpen}
        onClose={() => { setModalConfirmMedidaOpen(false); setMedidaToDelete(null); }}
        titulo="Eliminar medición corporal"
        mensaje="¿Estás seguro de que deseas eliminar este registro de medidas del historial? Esta acción no se puede deshacer."
        onConfirm={handleEliminarMedida}
        botonConfirmarText="Eliminar"
      />
    </div>
  )
}

// ──────────────────────────────────────────────
// Sub-componentes para Pestañas: Rutinas & Clases
// ──────────────────────────────────────────────

function TabRutinas({
  miembroId,
  gimnasioId,
  miembroNombre,
}: {
  miembroId: string
  gimnasioId: string
  miembroNombre: string
}) {
  const [rutinas, setRutinas] = React.useState<any[]>([])
  const [cargando, setCargando] = React.useState(true)
  const [rutinaSeleccionada, setRutinaSeleccionada] = React.useState<any>(null)
  const [rutinaToDelete, setRutinaToDelete] = React.useState<string | null>(null)
  const [modalConfirmRutinaOpen, setModalConfirmRutinaOpen] = React.useState(false)
  const [modalAsignarAbierto, setModalAsignarAbierto] = React.useState(false)

  const recargarRutinas = React.useCallback(async () => {
    const { crearClienteSupabase } = await import('@/lib/supabase/cliente')
    const supabase = crearClienteSupabase()
    const { data, error } = await supabase
      .from('planes_entrenamiento')
      .select('*')
      .eq('miembro_id', miembroId)
      .eq('es_plantilla', false)
      .order('creado_en', { ascending: false })
    if (!error && data) setRutinas(data)
  }, [miembroId])

  async function handleEliminarRutina(planId: string | null) {
    if (!planId) return
    try {
      const { crearClienteSupabase } = await import('@/lib/supabase/cliente')
      const supabase = crearClienteSupabase()
      const { error } = await supabase
        .from('planes_entrenamiento')
        .delete()
        .eq('id', planId)

      if (error) throw error
      setRutinas((prev) => prev.filter(r => r.id !== planId))
      toast.success('Asignación de rutina eliminada')
    } catch (err: any) {
      toast.error(err.message || 'Error eliminando la rutina')
      console.error('Error eliminando rutina:', err)
    }
  }

  React.useEffect(() => {
    async function fetchRutinas() {
      setCargando(true)
      await recargarRutinas()
      setCargando(false)
    }
    fetchRutinas()
  }, [recargarRutinas])

  if (cargando) {
    return (
      <div className="p-10 text-center">
        <div className="w-10 h-10 mx-auto mb-4 rounded-full border-2 border-white/10 border-t-brand-primario animate-spin" />
        <p className="text-xs font-black uppercase tracking-[0.3em] text-white/30">Cargando rutinas...</p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <h3 className="text-xl font-black italic uppercase text-white tracking-tighter">
          Rutinas <span className="text-brand-primario">Asignadas</span>
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-widest text-white/30 bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
            {rutinas.length} {rutinas.length === 1 ? 'rutina' : 'rutinas'}
          </span>
          <button
            type="button"
            onClick={() => setModalAsignarAbierto(true)}
            className="h-9 px-4 rounded-xl bg-brand-primario text-black text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] transition-transform flex items-center gap-2"
          >
            <Plus size={14} /> Asignar rutina
          </button>
        </div>
      </div>

      {rutinas.length === 0 ? (
        <GlassCard className="py-20 flex flex-col items-center justify-center bg-white/[0.02] border-dashed">
          <Dumbbell size={40} className="text-white/15 mb-4" />
          <p className="text-xs font-black uppercase tracking-[0.2em] text-white/30 mb-1">Sin rutinas asignadas</p>
          <p className="text-[10px] text-white/20 mb-4">Asigna una plantilla con el botón superior</p>
          <button
            type="button"
            onClick={() => setModalAsignarAbierto(true)}
            className="h-10 px-5 rounded-xl bg-brand-primario/10 border border-brand-primario/25 text-brand-primario text-[10px] font-black uppercase tracking-widest hover:bg-brand-primario/20 transition-all"
          >
            Asignar rutina
          </button>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rutinas.map((rutina, idx) => (
            <motion.div
              key={rutina.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08 }}
              className="h-full"
            >
              <RutinaAsignadaCard
                rutina={rutina}
                onClick={() => setRutinaSeleccionada(rutina)}
                onEliminar={(e) => {
                  e.stopPropagation()
                  setRutinaToDelete(rutina.id)
                  setModalConfirmRutinaOpen(true)
                }}
              />
            </motion.div>
          ))}
        </div>
      )}

      {/* Modal de Detalle */}
      <ModalDetalleRutinaLazy
        abierto={!!rutinaSeleccionada}
        onCerrar={() => setRutinaSeleccionada(null)}
        rutina={rutinaSeleccionada}
      />

      {/* Confirmación al eliminar asignación de rutina */}
      <ModalConfirmacionEliminar
        isOpen={modalConfirmRutinaOpen}
        onClose={() => { setModalConfirmRutinaOpen(false); setRutinaToDelete(null) }}
        titulo="Eliminar asignación de rutina"
        mensaje="¿Eliminar esta asignación de rutina para el miembro? Esta acción no se puede deshacer."
        onConfirm={async () => { await handleEliminarRutina(rutinaToDelete); setModalConfirmRutinaOpen(false); setRutinaToDelete(null) }}
        botonConfirmarText="Eliminar asignación"
      />

      <ModalAsignarRutinaAMiembro
        abierto={modalAsignarAbierto}
        onCerrar={() => setModalAsignarAbierto(false)}
        miembroId={miembroId}
        miembroNombre={miembroNombre}
        gimnasioId={gimnasioId}
        onExito={recargarRutinas}
      />
    </div>
  )
}

// Lazy import para el modal de detalle de rutina
function ModalDetalleRutinaLazy(props: { abierto: boolean; onCerrar: () => void; rutina: any }) {
  const [Modal, setModal] = React.useState<any>(null)

  React.useEffect(() => {
    if (props.abierto && !Modal) {
      import('@/components/modals/ModalDetalleRutina').then(mod => {
        setModal(() => mod.ModalDetalleRutina)
      })
    }
  }, [props.abierto])

  if (!Modal) return null
  return <Modal {...props} />
}

function TabClases({
  miembroId,
  gimnasioId,
  miembroNombre,
}: {
  miembroId: string
  gimnasioId: string
  miembroNombre: string
}) {
  const [reservas, setReservas] = React.useState<any[]>([])
  const [cargando, setCargando] = React.useState(true)
  const [selectedReserva, setSelectedReserva] = React.useState<any>(null)
  const [modalClaseOpen, setModalClaseOpen] = React.useState(false)
  const [reservaToDelete, setReservaToDelete] = React.useState<string | null>(null)
  const [modalConfirmReservaOpen, setModalConfirmReservaOpen] = React.useState(false)
  const [modalReservarAbierto, setModalReservarAbierto] = React.useState(false)

  const recargarReservas = React.useCallback(async () => {
    const { crearClienteSupabase } = await import('@/lib/supabase/cliente')
    const supabase = crearClienteSupabase()
    const { data, error } = await supabase
      .from('reservas_clase')
      .select('id, estado, hizo_checkin, checkin_en, creado_en, sesion_id')
      .eq('miembro_id', miembroId)
      .in('estado', ['confirmada', 'asistio', 'no_asistio', 'lista_espera', 'reservada_entrenador'])
      .order('creado_en', { ascending: false })

    if (!error && data) {
      let reservasData = data || []
      const missingIds = reservasData.filter((r: any) => !r.sesion && r.sesion_id).map((r: any) => r.sesion_id)
      if (missingIds.length > 0) {
        const { data: sesionesData } = await supabase
          .from('sesiones_clase')
          .select(`
            id, fecha, estado, asistentes_count,
            horario:horarios_clase (*, tipo:tipos_clase (*), entrenador:perfiles (nombre_completo))
          `)
          .in('id', missingIds)
          .eq('gimnasio_id', gimnasioId)

        const sesMap: Record<string, any> = {}
        ;(sesionesData || []).forEach((s: any) => {
          sesMap[s.id] = s
        })
        reservasData = reservasData.map((r: any) => ({
          ...r,
          sesion: r.sesion || sesMap[r.sesion_id] || null,
        }))
      }
      setReservas(reservasData)
    }
  }, [miembroId])

  async function handleEliminarReserva(reservaId: string | null) {
    if (!reservaId) return
    try {
      const { crearClienteSupabase } = await import('@/lib/supabase/cliente')
      const supabase = crearClienteSupabase()
      const { error } = await supabase
        .from('reservas_clase')
        .update({ estado: 'cancelada' })
        .eq('id', reservaId)

      if (error) throw error
      setReservas((prev) => prev.filter(r => r.id !== reservaId))
      toast.success('Reserva cancelada')
    } catch (err: any) {
      toast.error(err.message || 'Error cancelando la reserva')
      console.error('Error cancelando reserva:', err)
    }
  }

  React.useEffect(() => {
    async function fetchClases() {
      setCargando(true)
      await recargarReservas()
      setCargando(false)
    }
    fetchClases()
  }, [recargarReservas])

  if (cargando) {
    return (
      <div className="p-10 text-center">
        <div className="w-10 h-10 mx-auto mb-4 rounded-full border-2 border-white/10 border-t-brand-primario animate-spin" />
        <p className="text-xs font-black uppercase tracking-[0.3em] text-white/30">Cargando clases...</p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <h3 className="text-xl font-black italic uppercase text-white tracking-tighter">
          Clases <span className="text-brand-primario">Reservadas</span>
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-widest text-white/30 bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
            {reservas.length} {reservas.length === 1 ? 'reserva' : 'reservas'}
          </span>
          <button
            type="button"
            onClick={() => setModalReservarAbierto(true)}
            className="h-9 px-4 rounded-xl bg-brand-primario text-black text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] transition-transform flex items-center gap-2"
          >
            <Plus size={14} /> Reservar clase
          </button>
        </div>
      </div>

      {reservas.length === 0 ? (
        <GlassCard className="py-20 flex flex-col items-center justify-center bg-white/[0.02] border-dashed">
          <Calendar size={40} className="text-white/15 mb-4" />
          <p className="text-xs font-black uppercase tracking-[0.2em] text-white/30 mb-1">Sin reservas de clases</p>
          <p className="text-[10px] text-white/20 mb-4">Reserva una sesión con el botón superior</p>
          <button
            type="button"
            onClick={() => setModalReservarAbierto(true)}
            className="h-10 px-5 rounded-xl bg-brand-primario/10 border border-brand-primario/25 text-brand-primario text-[10px] font-black uppercase tracking-widest hover:bg-brand-primario/20 transition-all"
          >
            Reservar clase
          </button>
        </GlassCard>
      ) : (
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
          {reservas.map((reserva, idx) => (
            <motion.div
              key={reserva.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.05 }}
            >
              <ReservaClaseCard
                reserva={reserva}
                onClick={() => { setSelectedReserva(reserva); setModalClaseOpen(true) }}
                onCancelar={(e) => {
                  e.stopPropagation()
                  setReservaToDelete(reserva.id)
                  setModalConfirmReservaOpen(true)
                }}
              />
            </motion.div>
          ))}
        </div>
      )}
      {/* Modal de detalle de clase reservado */}
      <ModalDetalleClaseLazy
        abierto={modalClaseOpen}
        onCerrar={() => setModalClaseOpen(false)}
        sesion={selectedReserva?.sesion}
        onReservar={async (s:any) => {
          // no-op: ya está reservado
          setModalClaseOpen(false)
        }}
      />

      {/* Confirmación al eliminar reserva */}
      <ModalConfirmacionEliminar
        isOpen={modalConfirmReservaOpen}
        onClose={() => { setModalConfirmReservaOpen(false); setReservaToDelete(null) }}
        titulo="Cancelar Reserva"
        mensaje="¿Deseas cancelar esta reserva de clase para el miembro?"
        onConfirm={async () => { await handleEliminarReserva(reservaToDelete); }}
        botonConfirmarText="Cancelar Reserva"
      />

      <ModalReservarClaseAMiembro
        abierto={modalReservarAbierto}
        onCerrar={() => setModalReservarAbierto(false)}
        miembroId={miembroId}
        miembroNombre={miembroNombre}
        gimnasioId={gimnasioId}
        onExito={recargarReservas}
      />
    </div>
  )
}

// Lazy load ModalDetalleClase
function ModalDetalleClaseLazy(props: { abierto: boolean; onCerrar: () => void; sesion: any; onReservar?: (s:any)=>void }) {
  const [Modal, setModal] = React.useState<any>(null)

  React.useEffect(() => {
    if (props.abierto && !Modal) {
      import('@/components/modals/ModalDetalleClase').then(mod => {
        setModal(() => mod.ModalDetalleClase)
      })
    }
  }, [props.abierto])

  if (!Modal) return null
  return <Modal {...props} />
}
