'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Users, Target, TrendingUp, 
  MessageSquare, UserPlus, Filter,
  Download, Plus, Search, Zap, Activity,
  ChevronRight, ArrowUpRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import GlassCard from '@/components/shared/GlassCard';
import { SEO } from '@/components/shared/SEO';
import { LeadPipeline } from '@/modules/crm/components/LeadPipeline';
import { ModalNuevoLead } from '@/modules/crm/components/ModalNuevoLead';
import { crmService, Lead } from '@/modules/crm/services/crmService';
import { useAuthStore } from '@/store/useAuthStore';
import { cn } from '@/lib/utils';

export default function PaginaCRM() {
  const router = useRouter();
  const { perfil } = useAuthStore();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [cargando, setCargando] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (perfil?.gimnasio_id) {
      cargarDatos();
    }
  }, [perfil?.gimnasio_id]);

  async function cargarDatos() {
    setCargando(true);
    try {
      const [data, met] = await Promise.all([
        crmService.getLeads(perfil?.gimnasio_id as string),
        crmService.getConversionMetrics(perfil?.gimnasio_id as string)
      ]);
      setLeads(data);
      setMetrics(met);
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="max-w-[1600px] mx-auto pb-32 px-4 relative">
      <SEO title="Lead Engine Elite — Admin HQ" description="Gestión de prospectos y embudo de ventas Zenith Excellence" />

      {/* Luces Ambientales */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none -z-10 overflow-hidden">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-brand-primario/5 blur-[150px] rounded-full" />
        <div className="absolute bottom-[10%] left-[-5%] w-[30%] h-[30%] bg-blue-500/5 blur-[120px] rounded-full" />
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10 mb-20 relative z-10">
        <motion.div 
          initial={{ opacity: 0, x: -30 }} 
          animate={{ opacity: 1, x: 0 }}
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-14 h-14 rounded-3xl bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20 shadow-[0_0_30px_rgba(193,244,41,0.15)]">
              <Target size={28} className="text-brand-primario" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">Growth & Performance</p>
              <h2 className="text-xs font-bold text-brand-primario/60 uppercase tracking-widest leading-none">Sales Pipeline</h2>
            </div>
          </div>
          <h1 className="text-7xl lg:text-9xl font-black italic uppercase tracking-tighter leading-[0.8] text-white">
            LEAD <span className="text-brand-primario">ENGINE</span>
          </h1>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }} 
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col sm:flex-row gap-4"
        >
          <button 
            onClick={() => setShowModal(true)}
            className="btn-zenith px-10 h-14 bg-brand-primario text-black flex items-center gap-2"
          >
            <Plus size={20} /> NUEVO PROSPECTO
          </button>
        </motion.div>
      </div>

      {/* Metrics Bar Premium */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-20 relative z-10">
        {[
          { label: 'Prospectos Activos', val: metrics?.activos || 0, icon: Users, color: 'text-info', trend: 'Flow' },
          { label: 'Tasa de Conversión', val: `${metrics?.tasaConversion.toFixed(1) || 0}%`, icon: Target, color: 'text-brand-primario', trend: '+2.4%' },
          { label: 'Ventas Cerradas', val: metrics?.convertidos || 0, icon: TrendingUp, color: 'text-exito', trend: 'Mensual' },
          { label: 'Citas Programadas', val: leads.filter(l => l.estado === 'visita_agendada').length, icon: MessageSquare, color: 'text-brand-terciario', trend: 'Hoy' },
        ].map((m, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <GlassCard className="p-10 border-white/5 hover:border-white/15 transition-all group relative overflow-hidden">
              <div className="absolute top-0 right-0 p-6 opacity-[0.02] group-hover:opacity-10 transition-opacity">
                <m.icon size={80} />
              </div>
              <div className="flex justify-between items-start mb-8">
                <div className={cn("w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center", m.color)}>
                  <m.icon size={24} />
                </div>
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/5">
                   <ArrowUpRight size={10} className={m.color} />
                   <span className="text-[9px] font-black uppercase opacity-40">{m.trend}</span>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase opacity-30 tracking-[0.2em] mb-2">{m.label}</p>
                <p className="text-5xl font-black italic tracking-tighter text-white">{m.val}</p>
              </div>
            </GlassCard>
          </motion.div>
        ))}
      </div>

      {/* Pipeline Board */}
      <div className="relative z-10">
        <div className="flex items-center justify-between gap-8 mb-12">
          <div className="flex items-center gap-4">
            <div className="w-2 h-2 rounded-full bg-brand-primario animate-pulse" />
            <h2 className="text-xs font-black uppercase tracking-[0.4em] text-white/30">Sales Funnel Pipeline</h2>
          </div>
          <div className="h-px flex-1 bg-white/5" />
          <div className="flex gap-3">
            <button className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-center hover:border-white/20 transition-all text-white/40 hover:text-white">
              <Filter size={18} />
            </button>
            <button className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-center hover:border-white/20 transition-all text-white/40 hover:text-white">
              <Download size={18} />
            </button>
          </div>
        </div>

        {cargando ? (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {Array(6).fill(0).map((_, i) => (
              <div key={i} className="space-y-4">
                <div className="h-10 rounded-xl bg-white/5 animate-pulse" />
                <div className="h-[500px] rounded-[40px] bg-white/5 animate-pulse" />
              </div>
            ))}
          </div>
        ) : (
          <LeadPipeline leads={leads} onUpdate={cargarDatos} />
        )}
      </div>

      {/* Campaign Placeholder Section */}
      <motion.div 
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mt-24"
      >
        <GlassCard className="p-16 lg:p-24 overflow-hidden relative border-white/5">
          <div className="absolute top-[-20%] right-[-10%] opacity-[0.03] pointer-events-none">
            <Zap size={600} className="text-brand-primario" />
          </div>
          <div className="relative z-10 max-w-3xl">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20">
                <Zap size={24} className="text-brand-primario" />
              </div>
              <p className="text-[10px] font-black uppercase tracking-[0.5em] text-brand-primario">Zenith Automations</p>
            </div>
            <h2 className="text-5xl lg:text-7xl font-black italic uppercase tracking-tighter mb-8 leading-none">Marketing <span className="text-brand-primario">Hub</span></h2>
            <p className="text-lg opacity-40 leading-relaxed mb-12 font-medium">
              Potencia tus conversiones con campañas automáticas de WhatsApp y Email. 
              Segmenta a tus prospectos por interés, fuente o estado en el embudo y mantén el contacto de forma inteligente.
            </p>
            <div className="flex flex-col sm:flex-row gap-6">
              <button 
                onClick={() => router.push('/comunicaciones')}
                className="btn-zenith px-10 h-14 bg-brand-primario text-black flex items-center justify-center gap-2 w-full sm:w-auto"
              >
                CONFIGURAR CAMPAÑAS <ChevronRight size={18} />
              </button>
              <button 
                onClick={() => router.push('/comunicaciones')}
                className="btn-zenith-outline px-10 h-14 bg-white/5 border border-white/10 text-white flex items-center justify-center gap-2 w-full sm:w-auto hover:bg-white/10"
              >
                PLANTILLAS WHATSAPP
              </button>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      <ModalNuevoLead 
        isOpen={showModal} 
        onClose={() => setShowModal(false)} 
        onExito={cargarDatos} 
      />
    </div>
  );
}

