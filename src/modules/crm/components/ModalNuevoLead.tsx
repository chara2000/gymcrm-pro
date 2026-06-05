'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, User, Phone, Mail, Tag, Send, Star, MessageSquare, ChevronRight, Target } from 'lucide-react';
import { LeadStatus, crmService, Lead } from '../services/crmService';
import { useAuthStore } from '@/store/useAuthStore';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface ModalNuevoLeadProps {
  isOpen: boolean;
  onClose: () => void;
  onExito: () => void;
  lead?: Lead | null;
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
}

const ZenithInput = ({ icon: Icon, label, required, ...props }: any) => (
  <motion.div variants={itemVariants} className="space-y-2">
    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">
      {label} {required && <span className="text-brand-primario">*</span>}
    </label>
    <div className="relative group">
      <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
        <Icon className="text-brand-primario" size={16} />
      </div>
      <input 
        {...props}
        required={required}
        className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none"
      />
    </div>
  </motion.div>
)

const ZenithSelect = ({ icon: Icon, label, children, ...props }: any) => (
  <motion.div variants={itemVariants} className="space-y-2">
    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">{label}</label>
    <div className="relative group">
      <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
        <Icon className="text-brand-primario" size={16} />
      </div>
      <select 
        {...props}
        className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-12 h-16 text-sm font-bold text-white focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none appearance-none cursor-pointer"
      >
        {children}
      </select>
      <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-white/20">
        <ChevronRight size={18} className="rotate-90" />
      </div>
    </div>
  </motion.div>
)

export function ModalNuevoLead({ isOpen, onClose, onExito, lead }: ModalNuevoLeadProps) {
  const { perfil } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    nombre_completo: '',
    telefono: '',
    email: '',
    fuente: 'presencial',
    interesado_en: 'Membresía General',
    notas: ''
  });

  // Efecto para cargar datos si estamos editando
  useState(() => {
    if (lead) {
      setFormData({
        nombre_completo: lead.nombre_completo,
        telefono: lead.telefono,
        email: lead.email || '',
        fuente: lead.fuente,
        interesado_en: lead.interesado_en || 'Membresía General',
        notas: lead.notas || ''
      });
    }
  });

  // Sincronizar si el lead cambia mientras el modal está abierto
  const [prevLeadId, setPrevLeadId] = useState<string | undefined>(undefined);
  if (lead?.id !== prevLeadId) {
    if (lead) {
      setFormData({
        nombre_completo: lead.nombre_completo,
        telefono: lead.telefono,
        email: lead.email || '',
        fuente: lead.fuente,
        interesado_en: lead.interesado_en || 'Membresía General',
        notas: lead.notas || ''
      });
    } else {
        setFormData({
            nombre_completo: '',
            telefono: '',
            email: '',
            fuente: 'presencial',
            interesado_en: 'Membresía General',
            notas: ''
        });
    }
    setPrevLeadId(lead?.id);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!perfil?.gimnasio_id) {
      toast.error('Sesión no válida o gimnasio no identificado');
      return;
    }

    setLoading(true);
    try {
      await crmService.upsertLead({
        id: lead?.id, // Incluir ID si estamos editando
        nombre_completo: formData.nombre_completo.toUpperCase(),
        telefono: formData.telefono,
        email: formData.email.toLowerCase() || undefined,
        fuente: formData.fuente,
        interesado_en: formData.interesado_en,
        notas: formData.notas,
        gimnasio_id: perfil.gimnasio_id as string,
        estado: lead?.estado || 'nuevo'
      });
      
      toast.success(lead ? '¡Expediente actualizado con éxito!' : '¡Lead registrado en el ecosistema!');
      onExito();
      onClose();
      
      if (!lead) {
        setFormData({
            nombre_completo: '',
            telefono: '',
            email: '',
            fuente: 'presencial',
            interesado_en: 'Membresía General',
            notas: ''
        });
      }
    } catch (err: any) {
      console.error('Error al procesar lead:', err);
      toast.error(err.message || 'Error al conectar con el servidor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/90 backdrop-blur-xl" 
          />
          
          <motion.div 
            initial={{ scale: 0.9, opacity: 0, y: 30 }} 
            animate={{ scale: 1, opacity: 1, y: 0 }} 
            exit={{ scale: 0.9, opacity: 0, y: 30 }}
            className="relative w-full max-w-2xl bg-[#0A0A0B] border border-white/10 p-10 lg:p-16 rounded-[40px] shadow-[0_40px_80px_rgba(0,0,0,0.8)] overflow-hidden"
          >
            {/* Decoración de Fondo */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-brand-primario/5 blur-[120px] -z-10" />
            
            <div className="flex justify-between items-center mb-12">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-xl bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20">
                      <Target size={20} className="text-brand-primario" />
                   </div>
                   <p className="text-[10px] font-black uppercase tracking-[0.4em] text-brand-primario">New Acquisition</p>
                </div>
                <h2 className="text-4xl lg:text-5xl font-black italic uppercase tracking-tighter text-white leading-none">
                  {lead ? 'Actualizar' : 'Capturar'} <span className="text-brand-primario">Lead</span>
                </h2>
              </div>
              <button 
                onClick={onClose} 
                className="w-14 h-14 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
              >
                <X size={24} className="group-hover:rotate-90 transition-transform" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-10">
              <motion.div 
                initial="hidden" animate="visible"
                className="grid grid-cols-1 gap-8"
              >
                <ZenithInput 
                  name="nombre_completo" label="Identidad del Prospecto" icon={User} required 
                  value={formData.nombre_completo}
                  onChange={(e: any) => setFormData({...formData, nombre_completo: e.target.value})}
                  placeholder="ESCRIBE EL NOMBRE COMPLETO..."
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <ZenithInput 
                    name="telefono" label="Teléfono / WhatsApp" icon={Phone} required 
                    value={formData.telefono}
                    onChange={(e: any) => setFormData({...formData, telefono: e.target.value})}
                    placeholder="300 000 0000"
                  />
                  <ZenithSelect 
                    name="fuente" label="Origen del Lead" icon={Tag}
                    value={formData.fuente}
                    onChange={(e: any) => setFormData({...formData, fuente: e.target.value})}
                  >
                    <option value="presencial">Directo / Walk-in</option>
                    <option value="instagram">Instagram</option>
                    <option value="facebook">Facebook</option>
                    <option value="referido">Referido</option>
                    <option value="whatsapp">WhatsApp</option>
                  </ZenithSelect>
                </div>

                <ZenithInput 
                  name="email" type="email" label="Email de Contacto" icon={Mail} 
                  value={formData.email}
                  onChange={(e: any) => setFormData({...formData, email: e.target.value})}
                  placeholder="CLIENTE@EMAIL.COM"
                />

                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Observaciones Estratégicas</label>
                  <div className="relative group">
                    <div className="absolute left-5 top-8 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                      <MessageSquare className="text-brand-primario" size={16} />
                    </div>
                    <textarea 
                      value={formData.notas}
                      onChange={(e) => setFormData({...formData, notas: e.target.value})}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-3xl pl-16 pr-6 py-6 min-h-[140px] text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none resize-none"
                      placeholder="DETALLES O INTERESES PARTICULARES..."
                    />
                  </div>
                </div>
              </motion.div>

              <div className="flex flex-col sm:flex-row gap-6 pt-4">
                <button 
                  type="button" 
                  onClick={onClose}
                  className="flex-1 h-20 rounded-[2rem] border border-white/5 text-[11px] font-black uppercase tracking-widest text-white/30 hover:bg-white/5 hover:text-white transition-all"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="flex-[2] h-20 rounded-[2rem] bg-brand-primario text-black text-[11px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all flex items-center justify-center gap-4 shadow-[0_20px_40px_rgba(193,244,41,0.3)] disabled:opacity-50 disabled:cursor-not-allowed group/btn"
                >
                  {loading ? (
                    <span className="flex items-center gap-3">
                      <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                      SINCRONIZANDO...
                    </span>
                  ) : (
                    <>
                      <Send size={20} className="group-hover/btn:translate-x-1 group-hover/btn:-translate-y-1 transition-transform" />
                      {lead ? 'ACTUALIZAR DATOS' : 'REGISTRAR LEAD'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

