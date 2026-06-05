'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, User, Phone, Mail, Tag, MessageSquare, 
  Trash2, Save, Calendar, ArrowRight, CheckCircle2,
  AlertCircle, Star, Target, Zap, UserPlus, ShieldCheck,
  TrendingUp, Fingerprint, MapPin, Hash, Sparkles, XCircle,
  AlignJustify, Edit3
} from 'lucide-react';
import { Lead, LeadStatus, crmService } from '../services/crmService';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface ModalDetalleLeadProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
  onEdit: () => void;
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
}

const StatCard = ({ label, value, icon: Icon, colorClass, href }: any) => {
  const CardContent = (
    <div className="relative z-10 flex flex-col items-center text-center">
      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-4 border transition-all shadow-lg", colorClass)}>
        <Icon size={20} />
      </div>
      <p className="text-[9px] font-black uppercase tracking-[0.3em] text-white/20 mb-1">{label}</p>
      <p className="text-sm font-bold text-white tracking-tight truncate w-full">{value}</p>
    </div>
  );

  const wrapperClass = "group relative p-6 rounded-[2.5rem] bg-white/[0.02] border border-white/5 hover:border-white/10 transition-all overflow-hidden flex flex-col items-center justify-center";

  if (href) {
    return (
      <motion.a 
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        variants={itemVariants}
        className={wrapperClass}
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/[0.01] rounded-full -mr-16 -mt-16 group-hover:bg-white/[0.03] transition-all" />
        {CardContent}
      </motion.a>
    );
  }

  return (
    <motion.div 
      variants={itemVariants}
      className={wrapperClass}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/[0.01] rounded-full -mr-16 -mt-16 group-hover:bg-white/[0.03] transition-all" />
      {CardContent}
    </motion.div>
  );
}

export function ModalDetalleLead({ lead, isOpen, onClose, onUpdate, onEdit }: ModalDetalleLeadProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Partial<Lead>>({});

  useEffect(() => {
    if (lead) {
      setFormData(lead);
    }
  }, [lead]);

  if (!lead) return null;

  const handleSave = async () => {
    setLoading(true);
    try {
      await crmService.upsertLead({ ...formData, id: lead.id, gimnasio_id: (lead as any).gimnasio_id });
      toast.success('EXPEDIENTE ACTUALIZADO');
      onUpdate();
      onClose();
    } catch (err) {
      toast.error('ERROR AL SINCRONIZAR');
    } finally {
      setLoading(false);
    }
  };

  const handleCambiarEstado = async (nuevoEstado: LeadStatus) => {
    try {
      await crmService.cambiarEstado(lead.id, nuevoEstado);
      toast.success(`PROSPECTO MOVIDO A: ${nuevoEstado.toUpperCase()}`);
      onUpdate();
      onClose();
    } catch (err) {
      toast.error('ERROR EN EL PIPELINE');
    }
  };

  const PIPELINE_STEPS: { id: LeadStatus; label: string; icon: any }[] = [
    { id: 'nuevo', label: 'Nuevo Ingreso', icon: Sparkles },
    { id: 'contactado', label: 'Primer Contacto', icon: MessageSquare },
    { id: 'visita_agendada', label: 'Cita Confirmada', icon: Calendar },
    { id: 'visito', label: 'Prueba Realizada', icon: Target },
    { id: 'convertido', label: 'Venta Exitosa', icon: ShieldCheck },
    { id: 'perdido', label: 'Descartado', icon: XCircle }
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 lg:p-10">
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/95 backdrop-blur-3xl" 
          />
          
          <motion.div 
            initial={{ scale: 0.9, opacity: 0, y: 40 }} 
            animate={{ scale: 1, opacity: 1, y: 0 }} 
            exit={{ scale: 0.9, opacity: 0, y: 40 }}
            className="relative w-full max-w-6xl h-full lg:h-auto lg:max-h-[85vh] bg-[#0A0A0B] border border-white/10 rounded-[40px] lg:rounded-[50px] shadow-[0_80px_160px_rgba(0,0,0,1)] overflow-hidden flex flex-col lg:row-span-1 lg:flex-row"
          >
            {/* Decoración de Fondo Global */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-brand-primario/5 blur-[120px] rounded-full" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-brand-terciario/5 blur-[120px] rounded-full" />
            </div>

            {/* SIDEBAR: TRACKER DE PIPELINE CINEMÁTICO */}
            <div className="w-full lg:w-[320px] bg-white/[0.02] border-r border-white/5 p-8 lg:p-10 flex flex-col relative z-10">
              <div className="mb-10">
                <div className="flex items-center gap-4 mb-10 px-2">
                   <div className="w-10 h-10 rounded-xl bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20">
                      <TrendingUp size={20} className="text-brand-primario" />
                   </div>
                   <div>
                      <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-white">Pipeline</h3>
                      <p className="text-[8px] font-bold text-white/20 uppercase tracking-widest mt-0.5">Ventas Core</p>
                   </div>
                </div>

                <div className="space-y-4 relative">
                   {/* Línea de Conexión del Pipeline Centrada Matemática */}
                   <div className="absolute left-[32px] top-4 bottom-4 w-[1px] bg-white/5" />
                   
                   {PIPELINE_STEPS.map((step, idx) => {
                      const isActive = lead.estado === step.id;
                      const isPast = PIPELINE_STEPS.findIndex(s => s.id === lead.estado) > idx;

                      return (
                        <button
                          key={step.id}
                          onClick={() => handleCambiarEstado(step.id)}
                          className={cn(
                            "w-full flex items-center gap-4 p-3 rounded-2xl transition-all group relative",
                            isActive ? "bg-white/[0.05] border border-white/10 shadow-lg" : "hover:bg-white/[0.02]"
                          )}
                        >
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center border transition-all z-10 shrink-0",
                            isActive ? "bg-brand-primario border-brand-primario text-black shadow-[0_0_15px_rgba(193,244,41,0.3)]" : 
                            isPast ? "bg-exito/10 border-exito/20 text-exito" : "bg-[#0A0A0B] border-white/5 text-white/20"
                          )}>
                             <step.icon size={16} />
                          </div>
                          <div className="text-left hidden lg:block">
                             <p className={cn(
                               "text-[9px] font-black uppercase tracking-widest",
                               isActive ? "text-white" : "text-white/20 group-hover:text-white/40"
                             )}>
                               {step.label}
                             </p>
                          </div>
                          {isActive && (
                            <motion.div layoutId="activeStep" className="absolute inset-0 border border-brand-primario/20 rounded-2xl pointer-events-none" />
                          )}
                        </button>
                      )
                   })}
                </div>
              </div>

              <div className="mt-auto pt-6 border-t border-white/5">
                <button className="w-full h-14 rounded-2xl bg-peligro/5 text-peligro/30 border border-peligro/10 text-[9px] font-black uppercase tracking-[0.2em] hover:bg-peligro hover:text-white transition-all flex items-center justify-center gap-3 group">
                   <Trash2 size={14} /> Eliminar
                </button>
              </div>
            </div>

            {/* MAIN CONTENT AREA */}
            <div className="flex-1 p-8 lg:p-12 flex flex-col relative z-10 overflow-y-auto no-scrollbar">
              
              {/* HEADER ESTRATÉGICO */}
              <div className="flex justify-between items-start gap-8 mb-12">
                <motion.div initial="hidden" animate="visible" className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full bg-brand-primario/10 border border-brand-primario/20 text-[9px] font-black uppercase text-brand-primario tracking-[0.3em]">
                      Lead Intel
                    </span>
                    <span className="text-[9px] font-mono font-bold text-white/20 uppercase tracking-widest">ID: {lead.id.slice(0, 8)}</span>
                  </div>
                  <h2 className="text-5xl lg:text-7xl font-black italic uppercase tracking-tighter text-white leading-[0.85]">
                    {lead.nombre_completo.split(' ')[0]} <br/>
                    <span className="text-brand-primario">{lead.nombre_completo.split(' ').slice(1).join(' ')}</span>
                  </h2>
                </motion.div>
                
                <div className="flex items-center gap-4">
                  <button 
                    onClick={onEdit}
                    className="hidden sm:flex px-6 h-14 rounded-2xl bg-brand-primario/10 text-brand-primario border border-brand-primario/20 text-[10px] font-black uppercase tracking-[0.2em] hover:bg-brand-primario hover:text-black transition-all items-center gap-3 shadow-lg"
                  >
                    <Edit3 size={16} /> EDITAR LEADS
                  </button>
                  <button 
                    onClick={onClose}
                    className="w-14 h-14 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
                  >
                    <X size={24} className="group-hover:rotate-90 transition-transform" />
                  </button>
                </div>
              </div>

              {/* DATA GRID: SMART WIDGETS (Centrados) */}
              <motion.div 
                initial="hidden" animate="visible"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10"
              >
                <StatCard 
                  label="WhatsApp" 
                  value={lead.telefono} 
                  icon={Phone} 
                  colorClass="bg-info/10 border-info/20 text-info"
                  href={`https://wa.me/${lead.telefono.replace(/\s+/g, '')}`}
                />
                <StatCard 
                  label="Email" 
                  value={lead.email || 'SIN EMAIL'} 
                  icon={Mail} 
                  colorClass="bg-brand-terciario/10 border-brand-terciario/20 text-brand-terciario"
                />
                <StatCard 
                  label="Fuente" 
                  value={lead.fuente.toUpperCase()} 
                  icon={Zap} 
                  colorClass="bg-brand-primario/10 border-brand-primario/20 text-brand-primario"
                />
                <StatCard 
                  label="Interés" 
                  value={lead.interesado_en?.toUpperCase() || 'MEMBRESÍA'} 
                  icon={Star} 
                  colorClass="bg-advertencia/10 border-advertencia/20 text-advertencia"
                />
              </motion.div>

              {/* NOTES PANEL (Ocupa más espacio vertical) */}
              <motion.div variants={itemVariants} className="flex-1 min-h-[200px] space-y-4 mb-12">
                 <div className="flex items-center justify-between px-2">
                    <label className="text-[9px] font-black uppercase text-white/20 tracking-[0.4em] flex items-center gap-3">
                       <AlignJustify size={12} /> Bitácora de Seguimiento
                    </label>
                    <span className="text-[8px] font-bold text-brand-primario/30 uppercase tracking-widest">En la nube</span>
                 </div>
                 <div className="relative group h-full">
                    <div className="absolute inset-0 bg-white/[0.01] rounded-[2rem] border border-white/5 group-focus-within:border-brand-primario/20 group-focus-within:bg-white/[0.02] transition-all" />
                    <textarea 
                      value={formData.notas || ''}
                      onChange={(e) => setFormData({...formData, notas: e.target.value})}
                      className="relative w-full h-full min-h-[200px] bg-transparent rounded-[2rem] p-8 text-sm font-medium text-white/70 placeholder:text-white/5 outline-none resize-none leading-relaxed"
                      placeholder="Reporte de interacciones..."
                    />
                 </div>
              </motion.div>

              {/* PANEL HORIZONTAL DE CONVERSIÓN (Rediseñado con más margen) */}
              <motion.div variants={itemVariants} className="p-8 rounded-[2.5rem] bg-gradient-to-r from-brand-primario/10 via-brand-primario/[0.02] to-transparent border border-brand-primario/10 flex items-center justify-between gap-8 mb-10 group/panel">
                 <div className="flex items-center gap-6">
                    <div className="w-14 h-14 rounded-2xl bg-brand-primario flex items-center justify-center text-black shadow-[0_0_25px_rgba(193,244,41,0.3)] shrink-0 group-hover/panel:scale-110 transition-transform">
                       <UserPlus size={24} />
                    </div>
                    <div className="hidden md:block">
                       <h4 className="text-xl font-black italic uppercase tracking-tighter text-white">CONVERTIR EN MIEMBRO</h4>
                       <p className="text-[10px] text-white/30 font-bold uppercase tracking-widest mt-1">Finalizar embudo de ventas</p>
                    </div>
                 </div>
                 
                 <div className="flex items-center gap-6">
                    <div className="hidden lg:flex items-center gap-2 text-white/20">
                       <ShieldCheck size={14} />
                       <span className="text-[9px] font-black uppercase tracking-widest">Proceso Seguro</span>
                    </div>
                    <button 
                      onClick={() => {
                        const params = new URLSearchParams({
                          nombre: lead.nombre_completo,
                          telefono: lead.telefono,
                          email: lead.email || '',
                          lead_id: lead.id
                        });
                        window.location.href = `/miembros/nuevo?${params.toString()}`;
                      }}
                      className="px-10 h-16 rounded-2xl bg-white text-black text-[11px] font-black uppercase tracking-[0.2em] hover:bg-brand-primario transition-all flex items-center justify-center gap-3 group/btn shadow-xl whitespace-nowrap"
                    >
                      REGISTRO RÁPIDO <ArrowRight size={18} className="group-hover/btn:translate-x-1 transition-transform" />
                    </button>
                 </div>
              </motion.div>

              {/* FOOTER ACTIONS (Más compacto) */}
              <div className="pt-8 border-t border-white/5 flex justify-end gap-6">
                 <button 
                   onClick={onClose}
                   className="px-8 h-16 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-white/20 hover:text-white transition-all"
                 >
                   SALIR
                 </button>
                 <button 
                   onClick={handleSave}
                   disabled={loading}
                   className="px-10 h-16 rounded-2xl bg-brand-primario/5 text-brand-primario border border-brand-primario/10 text-[10px] font-black uppercase tracking-[0.2em] hover:bg-brand-primario hover:text-black transition-all flex items-center justify-center gap-3 shadow-xl disabled:opacity-50"
                 >
                   {loading ? (
                     <div className="w-5 h-5 border-2 border-brand-primario/30 border-t-brand-primario rounded-full animate-spin" />
                   ) : (
                     <><Save size={18} /> ACTUALIZAR</>
                   )}
                 </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
