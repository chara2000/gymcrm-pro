'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  UserPlus, ChevronRight, ChevronLeft, Save, 
  User, Shield, Phone, Mail, MapPin, Calendar,
  Dumbbell, CreditCard, Activity, CheckCircle2,
  Droplets, HeartPulse, Stethoscope, Zap, Building2, AlignJustify, Target, Hash,
  Sparkles, Banknote, Percent, PackageCheck, XCircle
} from 'lucide-react'
import GlassCard from '@/components/shared/GlassCard'
import { SEO } from '@/components/shared/SEO'
import { memberService } from '@/modules/memberships/services/memberService'
import { planService } from '@/modules/membership_plans/services/planService'
import { paymentService } from '@/modules/payments/services/paymentService'
import { MembershipPlan } from '@/modules/membership_plans/types'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/useAuthStore'
import { crearClienteSupabase } from '@/lib/supabase/cliente'

const PASOS = [
  { id: 1, label: 'IDENTIDAD', icon: User },
  { id: 2, label: 'SALUD', icon: HeartPulse },
  { id: 3, label: 'BIOMETRÍA', icon: Activity },
  { id: 4, label: 'DESPLIEGUE', icon: Zap },
  { id: 5, label: 'MEMBRESÍA', icon: CreditCard },
]

const containerVariants: any = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  },
  exit: { opacity: 0, y: -20, transition: { duration: 0.2 } }
}

const itemVariants: any = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
}

/* ─── Input Component ─── */
const ZenithInput = ({ icon: Icon, label, required, error, ...props }: any) => (
  <motion.div variants={itemVariants} className="space-y-2">
    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">
      {label} {required && <span className="text-brand-primario">*</span>}
    </label>
    <div className="relative group">
      <div className={cn(
        "absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center border transition-all",
        error
          ? "bg-red-500/10 border-red-500/40 group-focus-within:bg-red-500/20"
          : "bg-brand-primario/5 border-brand-primario/10 group-focus-within:bg-brand-primario/20"
      )}>
        <Icon className={error ? "text-red-400" : "text-brand-primario"} size={16} />
      </div>
      <input 
        {...props}
        required={required}
        className={cn(
          "w-full bg-white/[0.03] border rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white placeholder:text-white/10 focus:bg-white/[0.05] transition-all outline-none",
          error
            ? "border-red-500/60 focus:border-red-500 shadow-[0_0_0_2px_rgba(239,68,68,0.15)]"
            : "border-white/10 focus:border-brand-primario/30"
        )}
      />
    </div>
    {error && (
      <p className="text-[10px] text-red-400 font-bold uppercase tracking-widest ml-1 flex items-center gap-1">
        <XCircle size={11} /> {error}
      </p>
    )}
  </motion.div>
)

/* ─── Select Component ─── */
const ZenithSelect = ({ icon: Icon, label, children, ...props }: any) => (
  <motion.div variants={itemVariants} className="space-y-2">
    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">{label}</label>
    <div className="relative group">
      <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
        <Icon className="text-brand-primario" size={16} />
      </div>
      <select 
        {...props}
        className="w-full bg-[#0A0A0B] border border-white/10 rounded-2xl pl-16 pr-12 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-[#111113] transition-all outline-none appearance-none cursor-pointer [&>option]:bg-[#0A0A0B] [&>option]:text-white"
        style={{ colorScheme: 'dark' }}
      >
        {children}
      </select>
      <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-white/20">
        <ChevronRight size={18} className="rotate-90" />
      </div>
    </div>
  </motion.div>
)

/* ─── Textarea Component ─── */
const ZenithTextArea = ({ icon: Icon, label, ...props }: any) => (
  <motion.div variants={itemVariants} className="space-y-2">
    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">{label}</label>
    <div className="relative group">
      <div className="absolute left-5 top-8 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
        <Icon className="text-brand-primario" size={16} />
      </div>
      <textarea 
        {...props}
        className="w-full bg-white/[0.03] border border-white/10 rounded-3xl pl-16 pr-6 py-6 min-h-[140px] text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none resize-none"
      />
    </div>
  </motion.div>
)

const OBJETIVOS_LIST = ['Masa muscular', 'Pérdida de peso', 'Resistencia', 'Flexibilidad', 'Salud general', 'Preparación deportiva']

const METODOS_PAGO = [
  { value: 'efectivo', label: 'Efectivo', icon: '💵' },
  { value: 'tarjeta', label: 'Tarjeta', icon: '💳' },
  { value: 'transferencia', label: 'Transferencia', icon: '🏦' },
  { value: 'nequi', label: 'Nequi', icon: '📱' },
  { value: 'daviplata', label: 'Daviplata', icon: '💜' },
]

function NuevoMiembroContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { perfil } = useAuthStore()
  const gimnasio_id = perfil?.gimnasio_id
  const [paso, setPaso] = useState(1)
  const [enviando, setEnviando] = useState(false)
  
  const [entrenadores, setEntrenadores] = useState<any[]>([])
  const [planes, setPlanes] = useState<MembershipPlan[]>([])
  const [imc, setImc] = useState(0)
  const [errores, setErrores] = useState<Record<string, string>>({})

  /* ─── Form State ─── */
  const [formData, setFormData] = useState({
    nombres: '',
    apellidos: '',
    tipo_documento: 'CC',
    numero_documento: '',
    fecha_nacimiento: '',
    genero: 'M' as 'M' | 'F' | 'otro',
    email: '',
    telefono: '',
    direccion: '',
    ciudad: '',
    
    eps: '',
    tipo_sangre: 'O+',
    enfermedades: '',
    lesiones: '',
    medicamentos: '',
    restricciones: '',
    contacto_emergencia: '',
    telefono_emergencia: '',
    
    peso: '',
    altura: '',
    nivel_fisico: 'principiante' as any,
    objetivos: [] as string[],
    
    estado: 'activo',
    entrenador_asignado: '',
    color_perfil: '#C1F429',
    notas: '',
    password: '',
    
    // Membresía
    plan_id: '',
    metodo_pago: 'efectivo',
    monto_pago: '',
    descuento_pct: '0',
    activar_membresia: true,
  })

  /* ─── Pre-cargar datos desde Lead ─── */
  useEffect(() => {
    const nombreLead = searchParams.get('nombre')
    const telefonoLead = searchParams.get('telefono')
    const emailLead = searchParams.get('email')
    if (nombreLead || telefonoLead || emailLead) {
      const nombresPartes = (nombreLead || '').split(' ')
      const nombres = nombresPartes.slice(0, 2).join(' ')
      const apellidos = nombresPartes.slice(2).join(' ')
      setFormData(prev => ({
        ...prev,
        nombres: nombres || prev.nombres,
        apellidos: apellidos || prev.apellidos,
        telefono: telefonoLead || prev.telefono,
        email: emailLead || prev.email,
        notas: searchParams.get('lead_id') ? `Convertido desde Lead ID: ${searchParams.get('lead_id')}` : prev.notas
      }))
    }
  }, [searchParams])

  /* ─── Cargar entrenadores y planes ─── */
  useEffect(() => {
    if (gimnasio_id) {
      const supabase = crearClienteSupabase()
      supabase.from('perfiles').select('id, nombre_completo').eq('gimnasio_id', gimnasio_id).eq('rol', 'entrenador').then(({ data }: any) => {
        if (data) setEntrenadores(data)
      })
      planService.getAllByGym(gimnasio_id).then(setPlanes).catch(console.error)
    }
  }, [gimnasio_id])

  /* ─── Auto-llenar monto al elegir plan ─── */
  useEffect(() => {
    if (formData.plan_id) {
      const plan = planes.find(p => p.id === formData.plan_id)
      if (plan) {
        const descuento = parseFloat(formData.descuento_pct) || 0
        const montoFinal = plan.precio * (1 - descuento / 100)
        setFormData(prev => ({ ...prev, monto_pago: montoFinal.toFixed(0) }))
      }
    }
  }, [formData.plan_id, formData.descuento_pct, planes])

  /* ─── IMC ─── */
  useEffect(() => {
    if (formData.peso && formData.altura) {
      const p = Number(formData.peso)
      const a = Number(formData.altura) / 100
      if (a > 0) setImc(parseFloat((p / (a * a)).toFixed(2)))
    } else {
      setImc(0)
    }
  }, [formData.peso, formData.altura])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    if (errores[name]) setErrores(prev => ({ ...prev, [name]: '' }))
  }

  const toggleObjetivo = (obj: string) => {
    setFormData(prev => ({
      ...prev,
      objetivos: prev.objetivos.includes(obj) 
        ? prev.objetivos.filter(o => o !== obj)
        : [...prev.objetivos, obj]
    }))
  }

  /* ─── Validación por paso ─── */
  const validarPaso = (): boolean => {
    const nuevosErrores: Record<string, string> = {}
    if (paso === 1) {
      if (!formData.nombres.trim()) nuevosErrores.nombres = 'Campo obligatorio'
      else if (formData.nombres.trim().length < 2) nuevosErrores.nombres = 'Mínimo 2 caracteres'
      if (!formData.apellidos.trim()) nuevosErrores.apellidos = 'Campo obligatorio'
      else if (formData.apellidos.trim().length < 2) nuevosErrores.apellidos = 'Mínimo 2 caracteres'
      if (!formData.numero_documento.trim()) nuevosErrores.numero_documento = 'Campo obligatorio'
      else if (!/^\d{5,15}$/.test(formData.numero_documento.replace(/[.\s-]/g, ''))) nuevosErrores.numero_documento = 'Solo números (5-15 dígitos)'
      if (!formData.fecha_nacimiento) nuevosErrores.fecha_nacimiento = 'Campo obligatorio'
      if (formData.telefono && !/^\+?[\d\s()-]{7,15}$/.test(formData.telefono)) nuevosErrores.telefono = 'Formato inválido'
      if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) nuevosErrores.email = 'Email inválido'
    }
    setErrores(nuevosErrores)
    return Object.keys(nuevosErrores).length === 0
  }

  const handleNext = () => {
    if (!validarPaso()) return
    setPaso(p => Math.min(PASOS.length, p + 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  
  const handleBack = () => {
    setPaso(p => Math.max(1, p - 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!gimnasio_id) return
    
    if (paso < PASOS.length) {
      handleNext()
      return
    }

    // Validación final paso 5
    if (formData.activar_membresia && !formData.plan_id) {
      toast.error('Selecciona un plan o desmarca la activación de membresía')
      return
    }

    setEnviando(true)
    try {
      const nuevoMiembro = await memberService.create({
        ...formData,
      } as any, gimnasio_id)
      
      // 2. Activar membresía si se eligió un plan
      if (formData.activar_membresia && formData.plan_id && nuevoMiembro?.id) {
        const monto = parseFloat(formData.monto_pago) || 0
        await paymentService.create({
          miembro_id: nuevoMiembro.id,
          gimnasio_id,
          plan_id: formData.plan_id,
          monto,
          metodo: formData.metodo_pago,
          descuento_pct: parseFloat(formData.descuento_pct) || 0,
          notas: `Activación inicial — registro ${new Date().toLocaleDateString('es-CO')}`,
        })
        
        const planNombre = planes.find(p => p.id === formData.plan_id)?.nombre || 'Plan'
        toast.success(`¡Miembro registrado con membresía "${planNombre}" activa!`)
      } else {
        toast.success(
          formData.password?.trim()
            ? '¡Miembro registrado! Puede ingresar con la contraseña asignada.'
            : '¡Miembro registrado! Se generó una contraseña temporal; deberá cambiarla en el primer ingreso a la app.'
        )
      }
      
      router.push('/miembros')
    } catch (err: any) {
      toast.error('Error al registrar miembro: ' + err.message)
      console.error(err)
    } finally {
      setEnviando(false)
    }
  }

  const planSeleccionado = planes.find(p => p.id === formData.plan_id)

  return (
    <div className="max-w-6xl mx-auto pb-32 px-4 relative">
      <SEO title="Registro Elite — Admin HQ" description="Proceso de onboarding premium Zenith Excellence" />
      
      {/* Luces Ambientales */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none -z-10 overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-brand-primario/5 blur-[150px] rounded-full" />
        <div className="absolute bottom-[10%] right-[-5%] w-[30%] h-[30%] bg-purple-500/5 blur-[120px] rounded-full" />
      </div>

      {/* Header Zenith */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10 mb-20 relative z-10">
        <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-14 h-14 rounded-3xl bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20 shadow-[0_0_30px_rgba(193,244,41,0.15)]">
              <UserPlus size={28} className="text-brand-primario" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">Member Acquisition</p>
              <h2 className="text-xs font-bold text-brand-primario/60 uppercase tracking-widest leading-none">Zenith Enrollment</h2>
            </div>
          </div>
          <h1 className="text-7xl lg:text-9xl font-black italic uppercase tracking-tighter leading-[0.8] text-white">
            ELITE <span className="text-brand-primario">ONBOARDING</span>
          </h1>
        </motion.div>
        
        <motion.button 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          onClick={() => router.back()} 
          className="group flex items-center gap-4 px-8 h-16 rounded-3xl bg-white/[0.03] border border-white/5 hover:border-white/20 transition-all text-[11px] font-black uppercase tracking-widest text-white/40 hover:text-white"
        >
          <ChevronLeft size={18} className="group-hover:-translate-x-1 transition-transform" /> 
          Abandonar Proceso
        </motion.button>
      </div>

      {/* Stepper Premium */}
      <div className="relative mb-24 px-4 max-w-5xl mx-auto z-10">
        <div className="absolute top-1/2 left-10 right-10 h-0.5 bg-white/5 -translate-y-1/2 -z-10 rounded-full overflow-hidden">
           <motion.div 
             className="absolute top-0 left-0 h-full bg-brand-primario"
             initial={{ width: '0%' }}
             animate={{ width: `${((paso - 1) / (PASOS.length - 1)) * 100}%` }}
             transition={{ duration: 0.8, ease: "circOut" }}
           />
        </div>
        
        <div className="flex justify-between items-center relative z-10">
          {PASOS.map((p) => (
            <div key={p.id} className="flex flex-col items-center">
              <motion.div 
                className={cn(
                  "w-14 h-14 rounded-3xl flex items-center justify-center transition-all duration-700 border-2",
                  paso === p.id ? "bg-brand-primario text-black border-brand-primario shadow-[0_0_40px_rgba(193,244,41,0.4)]" :
                  paso > p.id ? "bg-brand-primario/10 text-brand-primario border-brand-primario/30 backdrop-blur-md" :
                  "bg-[#0A0A0B] text-white/20 border-white/5"
                )}
                animate={{ scale: paso === p.id ? 1.15 : 1 }}
              >
                <AnimatePresence mode="wait">
                  {paso > p.id ? (
                    <motion.div key="check" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                      <CheckCircle2 size={24} />
                    </motion.div>
                  ) : (
                    <motion.div key="icon" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                      <p.icon size={22} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
              <div className="absolute -bottom-10 w-28 text-center">
                <span className={cn(
                  "text-[9px] font-black uppercase tracking-[0.15em] transition-all", 
                  paso === p.id ? "text-brand-primario" : "text-white/20"
                )}>
                  {p.label}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Container */}
      <motion.div 
        layout
        className="relative bg-[#0A0A0B] border border-white/10 rounded-[40px] shadow-[0_40px_80px_rgba(0,0,0,0.6)] overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-brand-primario/5 blur-[120px] -z-10" />
        
        <form onSubmit={handleSubmit} className="p-10 lg:p-20">
          <AnimatePresence mode="wait">

            {/* ─── PASO 1: IDENTIDAD ─── */}
            {paso === 1 && (
              <motion.div key="step1" variants={containerVariants} initial="hidden" animate="visible" exit="exit" className="space-y-12">
                <div className="space-y-2">
                  <h3 className="text-4xl font-black italic uppercase tracking-tighter text-white">Identidad <span className="text-brand-primario">Base</span></h3>
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em]">Información demográfica obligatoria</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <ZenithInput name="nombres" label="Nombres Completos" icon={User} required
                    value={formData.nombres} onChange={handleChange}
                    placeholder="ESCRIBE LOS NOMBRES..."
                    maxLength={80} error={errores.nombres} />
                  <ZenithInput name="apellidos" label="Apellidos" icon={User} required
                    value={formData.apellidos} onChange={handleChange}
                    placeholder="ESCRIBE LOS APELLIDOS..."
                    maxLength={80} error={errores.apellidos} />
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 md:col-span-2">
                    <div className="sm:col-span-1">
                      <ZenithSelect name="tipo_documento" label="Documento" icon={AlignJustify} value={formData.tipo_documento} onChange={handleChange}>
                        <option value="CC">Cédula (CC)</option>
                        <option value="TI">T. Identidad (TI)</option>
                        <option value="CE">Cédula Ext. (CE)</option>
                        <option value="PAS">Pasaporte</option>
                      </ZenithSelect>
                    </div>
                    <div className="sm:col-span-2">
                      <ZenithInput name="numero_documento" label="Número de Identificación" icon={Hash} required
                        value={formData.numero_documento} onChange={handleChange}
                        placeholder="000.000.000"
                        maxLength={15}
                        inputMode="numeric"
                        error={errores.numero_documento} />
                    </div>
                  </div>

                  <ZenithInput name="fecha_nacimiento" type="date" label="Fecha de Nacimiento" icon={Calendar} required
                    value={formData.fecha_nacimiento} onChange={handleChange}
                    max={new Date().toISOString().split('T')[0]}
                    error={errores.fecha_nacimiento} />
                  <ZenithSelect name="genero" label="Género" icon={UserPlus} value={formData.genero} onChange={handleChange}>
                    <option value="M">Masculino</option>
                    <option value="F">Femenino</option>
                    <option value="otro">Otro</option>
                  </ZenithSelect>
                  
                  <ZenithInput name="email" type="email" label="Email de Contacto" icon={Mail}
                    value={formData.email} onChange={handleChange}
                    placeholder="CLIENTE@EMAIL.COM"
                    maxLength={120} error={errores.email} />
                  <ZenithInput name="telefono" type="tel" label="Teléfono / WhatsApp" icon={Phone}
                    value={formData.telefono} onChange={handleChange}
                    placeholder="+57 300 000 0000"
                    maxLength={15} error={errores.telefono} />
                  
                  <ZenithInput name="direccion" label="Residencia" icon={MapPin}
                    value={formData.direccion} onChange={handleChange}
                    placeholder="CALLE, AVENIDA, BARRIO..."
                    maxLength={150} />
                  <ZenithInput name="ciudad" label="Ciudad" icon={Building2}
                    value={formData.ciudad} onChange={handleChange}
                    placeholder="BOGOTÁ, MEDELLÍN..."
                    maxLength={80} />
                </div>
              </motion.div>
            )}

            {/* ─── PASO 2: SALUD ─── */}
            {paso === 2 && (
              <motion.div key="step2" variants={containerVariants} initial="hidden" animate="visible" exit="exit" className="space-y-12">
                <div className="space-y-2">
                  <h3 className="text-4xl font-black italic uppercase tracking-tighter text-white">Salud & <span className="text-brand-primario">Seguridad</span></h3>
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em]">Ficha médica y protocolos de emergencia</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <ZenithInput name="eps" label="EPS / Seguro" icon={Stethoscope}
                    value={formData.eps} onChange={handleChange}
                    placeholder="NOMBRE DE LA EPS..." maxLength={80} />
                  <ZenithSelect name="tipo_sangre" label="RH" icon={Droplets} value={formData.tipo_sangre} onChange={handleChange}>
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(t => <option key={t} value={t}>{t}</option>)}
                  </ZenithSelect>
                  
                  <div className="md:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-10">
                    <ZenithTextArea name="enfermedades" label="Enfermedades Diagnosticadas" icon={HeartPulse} value={formData.enfermedades} onChange={handleChange} placeholder="NINGUNA..." />
                    <ZenithTextArea name="lesiones" label="Lesiones Crónicas" icon={Activity} value={formData.lesiones} onChange={handleChange} placeholder="NINGUNA..." />
                    <ZenithTextArea name="medicamentos" label="Medicamentos Prescritos" icon={Stethoscope} value={formData.medicamentos} onChange={handleChange} placeholder="NINGUNO..." />
                    <ZenithTextArea name="restricciones" label="Contraindicaciones" icon={Shield} value={formData.restricciones} onChange={handleChange} placeholder="NINGUNA..." />
                  </div>

                  <ZenithInput name="contacto_emergencia" label="Contacto de Respaldo" icon={User}
                    value={formData.contacto_emergencia} onChange={handleChange}
                    placeholder="NOMBRE COMPLETO..." maxLength={80} />
                  <ZenithInput name="telefono_emergencia" label="Teléfono Emergencia" icon={Phone}
                    value={formData.telefono_emergencia} onChange={handleChange}
                    placeholder="+57 ..." maxLength={15} />
                </div>
              </motion.div>
            )}

            {/* ─── PASO 3: BIOMETRÍA ─── */}
            {paso === 3 && (
              <motion.div key="step3" variants={containerVariants} initial="hidden" animate="visible" exit="exit" className="space-y-12">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-10">
                  <div className="space-y-2">
                    <h3 className="text-4xl font-black italic uppercase tracking-tighter text-white">Estado <span className="text-brand-primario">Físico</span></h3>
                    <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em]">Métricas antropométricas y ambición</p>
                  </div>
                  <motion.div 
                    whileHover={{ scale: 1.02 }}
                    className="flex items-center gap-8 bg-brand-primario/5 px-10 py-6 rounded-[2.5rem] border border-brand-primario/20 shadow-[0_0_40px_rgba(193,244,41,0.1)] backdrop-blur-xl"
                  >
                    <div className="text-right">
                      <p className="text-[9px] font-black uppercase tracking-[0.3em] text-white/40 mb-1">IMC ESTIMADO</p>
                      <p className="text-[10px] font-bold text-brand-primario">BIOMETRÍA ZENITH</p>
                    </div>
                    <div className="w-[1px] h-12 bg-white/10" />
                    <p className="text-6xl font-black italic text-brand-primario drop-shadow-[0_0_20px_rgba(193,244,41,0.4)]">
                      {imc > 0 ? imc : '0.0'}
                    </p>
                  </motion.div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <ZenithInput name="peso" type="number" step="0.1" min="20" max="300" label="Masa Corporal (kg)" icon={Dumbbell}
                    value={formData.peso} onChange={handleChange} placeholder="00.0" />
                  <ZenithInput name="altura" type="number" step="1" min="100" max="250" label="Estatura (cm)" icon={Activity}
                    value={formData.altura} onChange={handleChange} placeholder="000" />
                </div>

                <div className="space-y-6">
                  <label className="text-[11px] font-black text-brand-primario uppercase tracking-[0.4em] ml-1">Objetivos Estratégicos</label>
                  <div className="flex flex-wrap gap-4">
                    {OBJETIVOS_LIST.map(obj => (
                      <button
                        key={obj} type="button"
                        onClick={() => toggleObjetivo(obj)}
                        className={cn(
                          "px-8 py-4 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all border-2",
                          formData.objetivos.includes(obj) 
                            ? "bg-brand-primario/20 text-brand-primario border-brand-primario shadow-[0_0_30px_rgba(193,244,41,0.2)]" 
                            : "bg-white/[0.02] text-white/30 border-white/5 hover:border-white/20 hover:text-white"
                        )}
                      >
                        {obj}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-8 pt-6">
                  <label className="text-[11px] font-black text-brand-primario uppercase tracking-[0.4em] ml-1">Experiencia y Nivel</label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {[
                      { id: 'principiante', title: 'Novato', icon: Activity, desc: 'FUNDAMENTOS Y ADAPTACIÓN.' },
                      { id: 'intermedio', title: 'Guerrero', icon: Dumbbell, desc: 'PROGRESIÓN Y VOLUMEN.' },
                      { id: 'avanzado', title: 'Elite', icon: Zap, desc: 'ALTO RENDIMIENTO Y PRECISIÓN.' }
                    ].map(nivel => (
                      <button
                        key={nivel.id} type="button"
                        onClick={() => setFormData(p => ({ ...p, nivel_fisico: nivel.id as any }))}
                        className={cn(
                          "relative p-10 rounded-[3rem] border-2 transition-all duration-500 text-left group overflow-hidden",
                          formData.nivel_fisico === nivel.id 
                            ? "bg-brand-primario/10 border-brand-primario shadow-[0_20px_50px_rgba(193,244,41,0.1)]" 
                            : "bg-white/[0.01] border-white/5 hover:border-white/10"
                        )}
                      >
                        <div className="flex items-start justify-between mb-8 relative z-10">
                          <div className={cn(
                            "w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-500",
                            formData.nivel_fisico === nivel.id ? "bg-brand-primario text-black shadow-[0_0_30px_rgba(193,244,41,0.4)]" : "bg-white/5 text-white/20 group-hover:text-white/40"
                          )}>
                            <nivel.icon size={32} />
                          </div>
                          {formData.nivel_fisico === nivel.id && (
                            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-brand-primario">
                              <CheckCircle2 size={24} />
                            </motion.div>
                          )}
                        </div>
                        <h5 className={cn("text-2xl font-black italic uppercase tracking-tighter mb-2 transition-colors relative z-10", formData.nivel_fisico === nivel.id ? "text-white" : "text-white/40 group-hover:text-white")}>{nivel.title}</h5>
                        <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest leading-relaxed relative z-10">
                          {nivel.desc}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* ─── PASO 4: DESPLIEGUE ─── */}
            {paso === 4 && (
              <motion.div key="step4" variants={containerVariants} initial="hidden" animate="visible" exit="exit" className="space-y-12">
                <div className="space-y-2">
                  <h3 className="text-4xl font-black italic uppercase tracking-tighter text-white">Logística <span className="text-brand-primario">Interna</span></h3>
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em]">Configuración del ecosistema operativo</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <ZenithSelect name="estado" label="Estado del Miembro" icon={Activity} value={formData.estado} onChange={handleChange}>
                    <option value="activo">Activo</option>
                    <option value="prospecto">Prospecto</option>
                    <option value="inactivo">Inactivo</option>
                  </ZenithSelect>

                  <ZenithSelect name="entrenador_asignado" label="Staff Responsable" icon={Target} value={formData.entrenador_asignado} onChange={handleChange}>
                    <option value="">Sin Asignar</option>
                    {entrenadores.map(e => (
                      <option key={e.id} value={e.id}>{e.nombre_completo}</option>
                    ))}
                  </ZenithSelect>

                  <ZenithInput
                    name="password"
                    type="password"
                    label="Contraseña de Acceso App"
                    icon={Shield}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Opcional — si queda vacío se genera una temporal segura"
                    maxLength={64}
                  />

                  <div className="md:col-span-2">
                    <ZenithTextArea name="notas" label="Observaciones del Consultor" icon={AlignJustify} value={formData.notas} onChange={handleChange} placeholder="AÑADIR NOTAS INTERNAS..." />
                  </div>
                </div>
              </motion.div>
            )}

            {/* ─── PASO 5: MEMBRESÍA ─── */}
            {paso === 5 && (
              <motion.div key="step5" variants={containerVariants} initial="hidden" animate="visible" exit="exit" className="space-y-12">
                <div className="space-y-2">
                  <h3 className="text-4xl font-black italic uppercase tracking-tighter text-white">Activar <span className="text-brand-primario">Membresía</span></h3>
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em]">Plan, cobro y acceso inmediato al sistema</p>
                </div>

                {/* Toggle activar membresía */}
                <motion.div variants={itemVariants} className="flex items-center justify-between p-8 rounded-3xl border border-white/10 bg-white/[0.02]">
                  <div className="flex items-center gap-5">
                    <div className="w-12 h-12 rounded-2xl bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20">
                      <PackageCheck size={22} className="text-brand-primario" />
                    </div>
                    <div>
                      <p className="font-black text-white text-sm uppercase tracking-widest">Activar Membresía Ahora</p>
                      <p className="text-[10px] text-white/30 font-bold uppercase tracking-wider mt-1">Registrar el pago e iniciar la vigencia del plan en este acto</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData(p => ({ ...p, activar_membresia: !p.activar_membresia }))}
                    className={cn(
                      "relative w-16 h-8 rounded-full border-2 transition-all duration-300",
                      formData.activar_membresia 
                        ? "bg-brand-primario/20 border-brand-primario" 
                        : "bg-white/5 border-white/10"
                    )}
                  >
                    <div className={cn(
                      "absolute top-1/2 -translate-y-1/2 w-5 h-5 rounded-full transition-all duration-300",
                      formData.activar_membresia 
                        ? "left-[calc(100%-1.5rem)] bg-brand-primario shadow-[0_0_10px_rgba(193,244,41,0.6)]"
                        : "left-1.5 bg-white/20"
                    )} />
                  </button>
                </motion.div>

                <AnimatePresence>
                  {formData.activar_membresia && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.4, ease: 'circOut' }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-10 pt-2">
                        {/* Selección de plan — cards */}
                        <div className="space-y-6">
                          <p className="text-[10px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">
                            Plan de Membresía <span className="text-brand-primario">*</span>
                          </p>
                          {planes.length === 0 ? (
                            <div className="text-center py-16 text-white/20 text-sm font-bold uppercase tracking-widest">
                              No hay planes activos. Crea uno en Configuración → Planes.
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                              {planes.filter(p => p.esta_activo).map(plan => (
                                <button
                                  key={plan.id}
                                  type="button"
                                  onClick={() => setFormData(p => ({ ...p, plan_id: plan.id }))}
                                  className={cn(
                                    "relative p-8 rounded-3xl border-2 text-left transition-all duration-300 group overflow-hidden",
                                    formData.plan_id === plan.id
                                      ? "bg-brand-primario/10 border-brand-primario shadow-[0_10px_40px_rgba(193,244,41,0.15)]"
                                      : "bg-white/[0.02] border-white/8 hover:border-white/20"
                                  )}
                                >
                                  {formData.plan_id === plan.id && (
                                    <div className="absolute top-4 right-4 text-brand-primario">
                                      <CheckCircle2 size={20} />
                                    </div>
                                  )}
                                  <div
                                    className="w-10 h-10 rounded-xl mb-5 flex items-center justify-center"
                                    style={{ backgroundColor: plan.color ? `${plan.color}20` : 'rgba(193,244,41,0.1)', borderColor: plan.color || '#C1F429', borderWidth: 1 }}
                                  >
                                    <CreditCard size={18} style={{ color: plan.color || '#C1F429' }} />
                                  </div>
                                  <h5 className="text-sm font-black uppercase tracking-widest text-white mb-1">{plan.nombre}</h5>
                                  <p className="text-[10px] text-white/30 font-bold mb-4 uppercase tracking-wider">
                                    {plan.duracion_dias} días
                                    {plan.acceso_clases && ' · Clases'}
                                    {plan.acceso_piscina && ' · Piscina'}
                                  </p>
                                  <p className="text-3xl font-black italic text-brand-primario">
                                    ${plan.precio.toLocaleString('es-CO')}
                                    <span className="text-[11px] font-bold text-white/30 not-italic ml-1">{plan.moneda}</span>
                                  </p>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Método de pago */}
                        <div className="space-y-6">
                          <p className="text-[10px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Método de Pago</p>
                          <div className="flex flex-wrap gap-4">
                            {METODOS_PAGO.map(m => (
                              <button
                                key={m.value}
                                type="button"
                                onClick={() => setFormData(p => ({ ...p, metodo_pago: m.value }))}
                                className={cn(
                                  "px-7 py-4 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all border-2 flex items-center gap-3",
                                  formData.metodo_pago === m.value
                                    ? "bg-brand-primario/20 text-brand-primario border-brand-primario shadow-[0_0_20px_rgba(193,244,41,0.2)]"
                                    : "bg-white/[0.02] text-white/40 border-white/8 hover:border-white/20 hover:text-white"
                                )}
                              >
                                <span>{m.icon}</span> {m.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Monto y descuento */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                          <ZenithInput
                            name="descuento_pct"
                            type="number"
                            min="0"
                            max="100"
                            step="1"
                            label="Descuento (%)"
                            icon={Percent}
                            value={formData.descuento_pct}
                            onChange={handleChange}
                            placeholder="0"
                          />
                          <ZenithInput
                            name="monto_pago"
                            type="number"
                            min="0"
                            step="100"
                            label="Monto a Cobrar"
                            icon={Banknote}
                            value={formData.monto_pago}
                            onChange={handleChange}
                            placeholder="0"
                          />
                        </div>

                        {/* Resumen del plan seleccionado */}
                        {planSeleccionado && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="p-8 rounded-3xl border border-brand-primario/20 bg-brand-primario/5 flex flex-col sm:flex-row sm:items-center gap-6 justify-between"
                          >
                            <div className="flex items-center gap-5">
                              <div className="w-12 h-12 rounded-2xl bg-brand-primario/20 flex items-center justify-center border border-brand-primario/30">
                                <Sparkles size={22} className="text-brand-primario" />
                              </div>
                              <div>
                                <p className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-1">Plan Seleccionado</p>
                                <p className="text-white font-black uppercase tracking-wider">{planSeleccionado.nombre}</p>
                                <p className="text-[10px] text-white/30 font-bold mt-1">
                                  Vigencia: {planSeleccionado.duracion_dias} días desde hoy →{' '}
                                  {new Date(Date.now() + planSeleccionado.duracion_dias * 86400000).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] text-white/30 font-black uppercase tracking-wider">Total a Pagar</p>
                              <p className="text-4xl font-black italic text-brand-primario">
                                ${parseFloat(formData.monto_pago || '0').toLocaleString('es-CO')}
                              </p>
                              {parseFloat(formData.descuento_pct) > 0 && (
                                <p className="text-[10px] text-green-400 font-bold mt-1">
                                  {formData.descuento_pct}% de descuento aplicado
                                </p>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Saltar membresía */}
                {!formData.activar_membresia && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-8 rounded-3xl border border-white/5 bg-white/[0.02] text-center"
                  >
                    <p className="text-white/40 text-sm font-bold uppercase tracking-widest">
                      El miembro se registrará sin membresía activa. Podrás asignar un plan más tarde desde su perfil.
                    </p>
                  </motion.div>
                )}
              </motion.div>
            )}

          </AnimatePresence>

          {/* Footer Controls */}
          <div className="mt-24 pt-12 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-10">
            <button 
              type="button" 
              onClick={handleBack}
              disabled={paso === 1}
              className={cn(
                "px-10 h-20 rounded-3xl font-black uppercase tracking-widest transition-all flex items-center gap-4 text-[11px] w-full sm:w-auto justify-center",
                paso === 1 ? "opacity-0 pointer-events-none" : "bg-white/[0.03] text-white/40 hover:bg-white/10 hover:text-white border border-white/5 hover:border-white/20"
              )}
            >
              <ChevronLeft size={20} /> Fase Anterior
            </button>
            
            <div className="flex gap-3">
              {PASOS.map(p => (
                <div key={p.id} className={cn("h-2 rounded-full transition-all duration-700", paso === p.id ? "w-10 bg-brand-primario shadow-[0_0_20px_rgba(193,244,41,0.5)]" : paso > p.id ? "w-4 bg-brand-primario/30" : "w-4 bg-white/5")} />
              ))}
            </div>

            {paso < PASOS.length ? (
              <button 
                type="button" 
                onClick={handleNext}
                className="px-12 h-20 rounded-3xl bg-white text-black font-black uppercase tracking-widest transition-all hover:bg-brand-primario flex items-center gap-4 text-[11px] w-full sm:w-auto justify-center shadow-[0_20px_40px_rgba(255,255,255,0.1)] group"
              >
                Siguiente Fase <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </button>
            ) : (
              <button 
                type="submit" 
                disabled={enviando}
                className="px-14 h-20 rounded-3xl bg-brand-primario text-black font-black uppercase tracking-[0.3em] transition-all hover:bg-white flex items-center gap-4 text-[11px] w-full sm:w-auto justify-center shadow-[0_20px_40px_rgba(193,244,41,0.3)] disabled:opacity-50"
              >
                {enviando ? (
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                    Sincronizando...
                  </div>
                ) : (
                  <>
                    <Save size={20} /> Finalizar Registro
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </motion.div>
    </div>
  )
}

export default function NuevoMiembro() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#060607] flex items-center justify-center text-[#C1F429] text-xs font-black uppercase tracking-[0.3em]">
        Cargando PowerFit Pro...
      </div>
    }>
      <NuevoMiembroContent />
    </Suspense>
  )
}
