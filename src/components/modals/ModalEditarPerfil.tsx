import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Save, User, Mail, Phone, Hash, Calendar, HeartPulse, Target } from 'lucide-react'
import { MiembroCompleto, EstadoMiembro } from '@/lib/tipos'
import GlassCard from '@/components/shared/GlassCard'
import { toast } from 'sonner'
import { memberService } from '@/modules/memberships/services/memberService'

interface ModalEditarPerfilProps {
  isOpen: boolean
  onClose: () => void
  miembro: MiembroCompleto | null
  onSuccess: (updatedData?: any) => void
}

export function ModalEditarPerfil({ isOpen, onClose, miembro, onSuccess }: ModalEditarPerfilProps) {
  const [guardando, setGuardando] = useState(false)
  const [formData, setFormData] = useState<any>({})

  useEffect(() => {
    if (miembro && isOpen) {
      setFormData({
        nombre_completo: miembro.nombre_completo || '',
        email: miembro.email || '',
        telefono: miembro.telefono || '',
        documento_identidad: miembro.documento_identidad || '',
        estado: miembro.estado || 'activo',
        fecha_nacimiento: miembro.fecha_nacimiento || '',
        tipo_sangre: miembro.tipo_sangre || '',
        objetivos: Array.isArray(miembro.objetivos) ? miembro.objetivos.join(', ') : (miembro.objetivos || ''),
      })
    }
  }, [miembro, isOpen])

  if (!miembro) return null

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev: any) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setGuardando(true)
      const dataToSave = {
        ...formData,
        objetivos: formData.objetivos ? (formData.objetivos as string).split(',').map(o => o.trim()) : []
      }
      await memberService.update(miembro.id, dataToSave)
      toast.success('¡Perfil actualizado con éxito!')
      onSuccess(dataToSave)
      onClose()
    } catch (error: any) {
      console.error('Error al actualizar perfil:', error)
      toast.error(error?.message || 'Error al conectar con el servidor')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 backdrop-blur-md"
            onClick={!guardando ? onClose : undefined}
          />
          
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 30 }} 
            animate={{ scale: 1, opacity: 1, y: 0 }} 
            exit={{ scale: 0.9, opacity: 0, y: 30 }}
            className="relative w-full max-w-2xl bg-[#0A0A0B] border border-white/10 p-10 rounded-[40px] shadow-[0_30px_60px_rgba(0,0,0,0.6)] overflow-hidden z-10"
          >
            {/* Decoración */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-brand-primario/5 blur-[100px] -z-10" />
            
            <div className="flex justify-between items-center mb-10">
              <div className="space-y-1">
                <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white leading-none">
                  Editar <span className="text-brand-primario">Perfil</span>
                </h2>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">
                  Actualización de credenciales y datos maestros
                </p>
              </div>
              <button 
                onClick={onClose}
                disabled={guardando}
                className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
              >
                <X size={20} className="group-hover:rotate-90 transition-transform" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Nombre Completo */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Información Vital</label>
                  <div className="relative group">
                    <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                      <User className="text-brand-primario" size={16} />
                    </div>
                    <input 
                      type="text"
                      name="nombre_completo"
                      value={formData.nombre_completo || ''}
                      onChange={handleChange}
                      required
                      className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none"
                      placeholder="NOMBRE COMPLETO"
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Contacto Digital</label>
                  <div className="relative group">
                    <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                      <Mail className="text-brand-primario" size={16} />
                    </div>
                    <input 
                      type="email"
                      name="email"
                      value={formData.email || ''}
                      onChange={handleChange}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none"
                      placeholder="correo@ejemplo.com"
                    />
                  </div>
                </div>

                {/* Teléfono */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Línea Directa</label>
                  <div className="relative group">
                    <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                      <Phone className="text-brand-primario" size={16} />
                    </div>
                    <input 
                      type="tel"
                      name="telefono"
                      value={formData.telefono || ''}
                      onChange={handleChange}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none"
                      placeholder="300 000 0000"
                    />
                  </div>
                </div>

                {/* Documento */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Identificación</label>
                  <div className="relative group">
                    <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                      <Hash className="text-brand-primario" size={16} />
                    </div>
                    <input 
                      type="text"
                      name="documento_identidad"
                      value={formData.documento_identidad || ''}
                      onChange={handleChange}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none"
                      placeholder="DNI / DOCUMENTO"
                    />
                  </div>
                </div>

                {/* Fecha de Nacimiento */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Cronología</label>
                  <div className="relative group">
                    <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                      <Calendar className="text-brand-primario" size={16} />
                    </div>
                    <input 
                      type="date"
                      name="fecha_nacimiento"
                      value={formData.fecha_nacimiento ? formData.fecha_nacimiento.split('T')[0] : ''}
                      onChange={handleChange}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none appearance-none"
                    />
                  </div>
                </div>

                {/* Estado */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Estatus Operativo</label>
                  <div className="relative group">
                    <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                      <HeartPulse className="text-brand-primario" size={16} />
                    </div>
                    <select 
                      name="estado"
                      value={formData.estado || 'activo'}
                      onChange={handleChange}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none appearance-none"
                    >
                      <option value="activo">ACTIVO (ACCESO PERMITIDO)</option>
                      <option value="inactivo">INACTIVO</option>
                      <option value="suspendido">SUSPENDIDO (RESTRINGIDO)</option>
                      <option value="prospecto">PROSPECTO</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Objetivos */}
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Enfoque de Entrenamiento</label>
                <div className="relative group">
                  <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                    <Target className="text-brand-primario" size={16} />
                  </div>
                  <input 
                    name="objetivos"
                    value={formData.objetivos || ''}
                    onChange={handleChange}
                    placeholder="HIEROTROFIA, PÉRDIDA DE PESO, RENDIMIENTO..."
                    className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none uppercase"
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  type="button"
                  onClick={onClose}
                  disabled={guardando}
                  className="flex-1 h-16 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/40 hover:bg-white/5 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={guardando}
                  className="flex-[2] h-16 rounded-2xl bg-brand-primario text-black text-[11px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all flex items-center justify-center gap-3 shadow-[0_20px_40px_rgba(193,244,41,0.2)] disabled:opacity-50 group/btn"
                >
                  {guardando ? (
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                      Sincronizando...
                    </span>
                  ) : (
                    <>
                      <Save size={18} className="group-hover/btn:scale-110 transition-transform" />
                      Guardar Cambios
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

