'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Save, User, Mail, Phone, Award, AlignLeft, ShieldCheck, HeartPulse } from 'lucide-react'
import { Trainer } from '@/modules/trainers/types'
import { trainerService } from '@/modules/trainers/services/trainerService'
import { toast } from 'sonner'

interface ModalEditarPerfilEntrenadorProps {
  isOpen: boolean
  onClose: () => void
  trainer: Trainer | null
  onSuccess: (updatedTrainer?: any) => void
}

export function ModalEditarPerfilEntrenador({ isOpen, onClose, trainer, onSuccess }: ModalEditarPerfilEntrenadorProps) {
  const [guardando, setGuardando] = useState(false)
  const [formData, setFormData] = useState<any>({
    nombre_completo: '',
    email: '',
    telefono: '',
    especialidad: '',
    certificaciones: '',
    bio: '',
    esta_activo: true
  })

  useEffect(() => {
    if (trainer && isOpen) {
      const perfilObj = Array.isArray(trainer.perfil) ? trainer.perfil[0] : trainer.perfil
      setFormData({
        nombre_completo: perfilObj?.nombre_completo || '',
        email: perfilObj?.email || '',
        telefono: perfilObj?.telefono || '',
        especialidad: trainer.especialidad || '',
        certificaciones: Array.isArray(trainer.certificaciones) ? trainer.certificaciones.join(', ') : '',
        bio: trainer.bio || '',
        esta_activo: trainer.esta_activo !== undefined ? trainer.esta_activo : true
      })
    }
  }, [trainer, isOpen])

  if (!trainer) return null

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev: any) => ({ ...prev, [name]: value }))
  }

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev: any) => ({ ...prev, [name]: value === 'true' }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.nombre_completo.trim()) {
      toast.error('El nombre completo es obligatorio')
      return
    }
    if (!formData.email.trim()) {
      toast.error('El correo electrónico es obligatorio')
      return
    }

    try {
      setGuardando(true)
      const dataToSave = {
        nombre_completo: formData.nombre_completo,
        email: formData.email,
        telefono: formData.telefono,
        especialidad: formData.especialidad || 'General',
        certificaciones: formData.certificaciones
          ? formData.certificaciones.split(',').map((c: string) => c.trim()).filter(Boolean)
          : [],
        bio: formData.bio,
        esta_activo: formData.esta_activo
      }

      const updated = await trainerService.update(trainer.id, dataToSave)
      toast.success('¡Perfil del entrenador actualizado!')
      onSuccess(updated)
      onClose()
    } catch (error: any) {
      const msg = error?.message || error?.details || (typeof error === 'object' ? JSON.stringify(error) : String(error))
      console.error('Error al actualizar entrenador:', msg, error)
      toast.error(msg || 'Error al conectar con el servidor')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 backdrop-blur-md"
            onClick={!guardando ? onClose : undefined}
          />
          
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 30 }} 
            animate={{ scale: 1, opacity: 1, y: 0 }} 
            exit={{ scale: 0.9, opacity: 0, y: 30 }}
            className="relative w-full max-w-2xl bg-[#0A0A0B] border border-white/10 p-6 md:p-10 lg:p-14 rounded-[40px] shadow-[0_30px_60px_rgba(0,0,0,0.6)] overflow-hidden z-10"
          >
            {/* Decoración */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-brand-primario/5 blur-[100px] -z-10" />
            
            <div className="flex justify-between items-center mb-10">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20">
                    <ShieldCheck size={16} className="text-brand-primario" />
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-brand-primario">
                    Staff Administration
                  </p>
                </div>
                <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white leading-none">
                  Editar <span className="text-brand-primario">Entrenador</span>
                </h2>
              </div>
              <button 
                onClick={onClose}
                disabled={guardando}
                className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
              >
                <X size={20} className="group-hover:rotate-90 transition-transform text-white" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="max-h-[55vh] overflow-y-auto pr-2 space-y-6 scrollbar-thin scrollbar-thumb-white/10">
                
                {/* Nombre Completo */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Identidad de Staff</label>
                  <div className="relative group">
                    <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                      <User className="text-brand-primario" size={16} />
                    </div>
                    <input 
                      type="text"
                      name="nombre_completo"
                      value={formData.nombre_completo}
                      onChange={handleChange}
                      required
                      className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none uppercase"
                      placeholder="NOMBRE COMPLETO"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                        value={formData.email}
                        onChange={handleChange}
                        required
                        className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none"
                        placeholder="correo@zenith.com"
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
                        value={formData.telefono}
                        onChange={handleChange}
                        className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none"
                        placeholder="300 000 0000"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Especialidad */}
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Área de Especialidad</label>
                    <div className="relative group">
                      <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                        <ShieldCheck className="text-brand-primario" size={16} />
                      </div>
                      <input 
                        type="text"
                        name="especialidad"
                        value={formData.especialidad}
                        onChange={handleChange}
                        className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none uppercase"
                        placeholder="EJ. MUSCULACIÓN, BOXEO, CROSSFIT"
                      />
                    </div>
                  </div>

                  {/* Estado Operativo */}
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Estatus Operativo</label>
                    <div className="relative group">
                      <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                        <HeartPulse className="text-brand-primario" size={16} />
                      </div>
                      <select 
                        name="esta_activo"
                        value={formData.esta_activo ? 'true' : 'false'}
                        onChange={handleSelectChange}
                        className="w-full bg-[#0E0E10] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none appearance-none cursor-pointer"
                      >
                        <option value="true">ACTIVO (STAFF EN SERVICIO)</option>
                        <option value="false">INACTIVO</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Certificaciones */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Credenciales Certificadas (Separa por comas)</label>
                  <div className="relative group">
                    <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                      <Award className="text-brand-primario" size={16} />
                    </div>
                    <input 
                      type="text"
                      name="certificaciones"
                      value={formData.certificaciones}
                      onChange={handleChange}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none uppercase"
                      placeholder="EJ. NSCA-CPT, CROSSFIT L2, CERTIFICADO HIIT"
                    />
                  </div>
                </div>

                {/* Biografía / Resumen */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Biografía / Resumen Deportivo</label>
                  <div className="relative group">
                    <div className="absolute left-5 top-6 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                      <AlignLeft className="text-brand-primario" size={16} />
                    </div>
                    <textarea 
                      name="bio"
                      value={formData.bio}
                      onChange={handleChange}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-3xl pl-16 pr-6 py-4 min-h-[120px] text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none resize-none"
                      placeholder="Breve biografía del entrenador, trayectoria o enfoque deportivo..."
                    />
                  </div>
                </div>
              </div>

              {/* Botones */}
              <div className="flex gap-4 pt-2">
                <button 
                  type="button"
                  onClick={onClose}
                  disabled={guardando}
                  className="flex-1 h-16 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/40 hover:bg-white/5 transition-all active:scale-95"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={guardando}
                  className="flex-[2] h-16 rounded-2xl bg-brand-primario text-black text-[11px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all flex items-center justify-center gap-3 shadow-[0_20px_40px_rgba(193,244,41,0.2)] disabled:opacity-50 group/btn active:scale-95"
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
