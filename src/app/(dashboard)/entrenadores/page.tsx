'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Plus, Search, Filter, ShieldCheck, Mail, Phone,
  Award, Trash2, Edit3, ExternalLink, LayoutGrid, List, ChevronRight
} from 'lucide-react';
import GlassCard from '@/components/shared/GlassCard';
import { PremiumCard } from '@/components/shared/PremiumCard';
import { trainerService } from '@/modules/trainers/services/trainerService';
import { Trainer } from '@/modules/trainers/types';
import { useAuthStore } from '@/store/useAuthStore';
import { toast } from 'sonner';
import { ModalNuevoEntrenador } from '@/components/modals/ModalNuevoEntrenador';
import { ModalConfirmacionEliminar } from '@/components/modals/ModalConfirmacionEliminar';
import { ModalEditarPerfilEntrenador } from '@/components/modals/ModalEditarPerfilEntrenador';
import { SEO } from '@/components/shared/SEO';
import { cn } from '@/lib/utils';

export default function PaginaEntrenadores() {
  const router = useRouter();
  const { perfil } = useAuthStore();
  const gimnasio_id = perfil?.gimnasio_id;
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState('');
  const [vistaGrid, setVistaGrid] = useState(true);
  const [modalNuevoAbierto, setModalNuevoAbierto] = useState(false);
  const [trainerAEliminar, setTrainerAEliminar] = useState<Trainer | null>(null);
  const [trainerAEditar, setTrainerAEditar] = useState<Trainer | null>(null);

  useEffect(() => {
    if (gimnasio_id) cargarTrainers();
  }, [gimnasio_id]);

  async function cargarTrainers() {
    setCargando(true);
    try {
      const data = await trainerService.getAllByGym(gimnasio_id!);
      setTrainers(data);
    } catch (err) {
      toast.error('Error al cargar entrenadores');
    } finally {
      setCargando(false);
    }
  }

  const eliminarEntrenador = async () => {
    if (!trainerAEliminar) return;
    try {
      await trainerService.softDelete(trainerAEliminar.id);
      toast.success('Entrenador eliminado exitosamente');
      cargarTrainers();
    } catch (error) {
      toast.error('Error al eliminar entrenador');
    }
  };

  const trainersFiltrados = trainers.filter(t =>
    t.perfil?.nombre_completo?.toLowerCase().includes(filtro.toLowerCase()) ||
    t.especialidad?.toLowerCase().includes(filtro.toLowerCase())
  );

  return (
    <div className="space-y-10 max-w-7xl mx-auto pb-20">
      <SEO title="Staff Zenith — Gestión de Entrenadores" description="Perfiles y especialidades del staff deportivo" />

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20 shadow-[0_0_20px_rgba(193,244,41,0.1)]">
              <Users size={24} className="text-brand-primario" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">Staff ecosystem</p>
              <h2 className="text-xs font-bold text-brand-primario/60 uppercase tracking-widest">Active Roster</h2>
            </div>
          </div>
          <h1 className="text-7xl lg:text-8xl font-black italic uppercase tracking-tighter leading-[0.8] text-white">
            STAFF <span className="text-brand-primario">ZENITH</span>
          </h1>
        </motion.div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => setVistaGrid(!vistaGrid)}
            className="w-14 h-14 rounded-3xl bg-white/[0.03] border border-white/5 flex items-center justify-center hover:border-white/20 transition-all text-white/40 hover:text-white"
          >
            {vistaGrid ? <List size={20} /> : <LayoutGrid size={20} />}
          </button>
          <button
            onClick={() => setModalNuevoAbierto(true)}
            className="btn-zenith px-10 h-14 bg-brand-primario text-black"
          >
            <Plus size={20} />
            NUEVO ENTRENADOR
          </button>
        </div>
      </div>

      {/* Search toolbar */}
      <PremiumCard className="p-4" accent="primario">
        <div className="flex flex-col lg:flex-row items-center gap-4">
          <div className="relative flex-1 group w-full">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-brand-primario transition-colors" size={18} />
            <input
              placeholder="BUSCAR POR NOMBRE O ESPECIALIDAD..."
              className="w-full h-16 pl-16 pr-8 bg-white/[0.02] border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 transition-all text-xs font-black uppercase tracking-widest text-white placeholder:text-white/10"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 bg-black/40 p-1.5 rounded-[20px] border border-white/5 overflow-x-auto no-scrollbar">
            {['todos', 'activos'].map(est => (
              <button
                key={est}
                onClick={() => setFiltro(est === 'todos' ? '' : filtro)}
                className={cn(
                  "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap",
                  est === 'todos' && filtro === '' ? "bg-white/10 text-white shadow-xl" : "text-white/20 hover:text-white/40"
                )}
              >
                {est}
              </button>
            ))}
          </div>
        </div>
      </PremiumCard>

      {/* Cards Grid */}
      <div className="min-h-[400px]">
        <AnimatePresence mode="wait">
          {cargando ? (
            <div key="loading" className={vistaGrid ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8 items-stretch" : "space-y-4"}>
              {Array(6).fill(0).map((_, i) => (
                <div key={i} className="h-[340px] rounded-[32px] bg-white/[0.03] animate-pulse border border-white/5" />
              ))}
            </div>
          ) : trainersFiltrados.length > 0 ? (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={vistaGrid
                ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8 items-stretch"
                : "space-y-4"
              }
            >
              {trainersFiltrados.map((trainer, idx) =>
                vistaGrid ? (
                  <CardEntrenadorElite
                    key={trainer.id}
                    trainer={trainer}
                    index={idx}
                    onClick={() => router.push(`/entrenadores/${trainer.id}`)}
                    onEdit={() => setTrainerAEditar(trainer)}
                    onDelete={() => setTrainerAEliminar(trainer)}
                  />
                ) : (
                  <FilaEntrenadorElite
                    key={trainer.id}
                    trainer={trainer}
                    index={idx}
                    onClick={() => router.push(`/entrenadores/${trainer.id}`)}
                    onEdit={() => setTrainerAEditar(trainer)}
                    onDelete={() => setTrainerAEliminar(trainer)}
                  />
                )
              )}
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="h-96 flex flex-col items-center justify-center bg-white/[0.02] rounded-[40px] border border-white/5 border-dashed"
            >
              <Users size={48} className="text-white/10 mb-4" />
              <p className="text-sm font-black uppercase tracking-[0.4em] text-white/20">No se encontraron entrenadores</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Modals */}
      {gimnasio_id && (
        <ModalNuevoEntrenador
          abierto={modalNuevoAbierto}
          onCerrar={() => setModalNuevoAbierto(false)}
          gimnasioId={gimnasio_id}
          onExito={cargarTrainers}
        />
      )}

      <ModalEditarPerfilEntrenador
        isOpen={!!trainerAEditar}
        onClose={() => setTrainerAEditar(null)}
        trainer={trainerAEditar}
        onSuccess={() => { cargarTrainers(); setTrainerAEditar(null); }}
      />

      <ModalConfirmacionEliminar
        isOpen={!!trainerAEliminar}
        onClose={() => setTrainerAEliminar(null)}
        onConfirm={eliminarEntrenador}
        titulo="Eliminar Entrenador"
        mensaje={`¿Estás seguro de que deseas eliminar al entrenador ${trainerAEliminar?.perfil?.nombre_completo || ''}?`}
        consejos={[
          "Se marcará al entrenador como inactivo.",
          "El entrenador no podrá ser asignado a nuevas clases o rutinas.",
          "El historial y registros previos permanecerán archivados de forma segura."
        ]}
        botonConfirmarText="Confirmar Eliminación"
      />
    </div>
  );
}

// ──────────────────────────────────────────────
// Card Premium: Vista Grid
// ──────────────────────────────────────────────
function CardEntrenadorElite({ trainer, index, onClick, onEdit, onDelete }: any) {
  const perfilObj = Array.isArray(trainer.perfil) ? trainer.perfil[0] : trainer.perfil;
  const nombre = perfilObj?.nombre_completo || 'Sin nombre';
  const iniciales = nombre.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase();
  const totalCerts = trainer.certificaciones?.length || 0;
  
  const actividad = perfilObj?.esta_activo ? 100 : 0;
  const colorActividad = perfilObj?.esta_activo ? 'bg-[#C1F429]' : 'bg-red-500';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="h-full"
    >
      <div 
        onClick={onClick}
        className="relative flex flex-col h-full bg-[#030303] rounded-[32px] border border-white/5 overflow-hidden hover:border-[#C1F429]/30 hover:shadow-[0_0_40px_rgba(193,244,41,0.1)] transition-all duration-500 group cursor-pointer"
      >
        {/* ── PORTADA CYBER ── */}
        <div className="h-32 w-full relative shrink-0">
          <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-[#030303]/40 to-transparent z-10" />
          <div className="absolute inset-0 bg-[#C1F429]/10 mix-blend-overlay z-0 group-hover:bg-[#C1F429]/20 transition-all duration-500" />
          <img 
            src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1470&auto=format&fit=crop" 
            alt="Gym Cyber Cover" 
            className="w-full h-full object-cover grayscale opacity-40 group-hover:grayscale-0 group-hover:opacity-70 transition-all duration-700"
          />
          
          <div className="absolute top-4 right-4 z-20">
            <span className="inline-block px-3 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/60">
              STAFF ELITE
            </span>
          </div>
        </div>

        {/* ── CUERPO DE LA CARD ── */}
        <div className="flex-1 px-6 pb-6 flex flex-col relative z-20 mt-[-45px]">
          
          {/* Avatar & Certs */}
          <div className="flex justify-between items-end mb-4">
            <div className="relative">
              {/* Iluminación verde detrás del perfil (Sutil) */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 bg-[#C1F429] blur-[32px] opacity-20 rounded-full mix-blend-screen pointer-events-none group-hover:opacity-40 transition-opacity duration-500 z-0" />
              
              <div className="w-[72px] h-[72px] rounded-[24px] bg-black border-4 border-[#030303] overflow-hidden flex items-center justify-center shadow-xl group-hover:border-[#C1F429]/40 transition-colors duration-500 relative z-10">
                {perfilObj?.url_avatar ? (
                  <img src={perfilObj.url_avatar} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500" alt="avatar" />
                ) : (
                  <span className="text-2xl font-black italic text-[#C1F429]">{iniciales}</span>
                )}
              </div>
              {/* Aro con punto (Status Ring) */}
              <div className={cn(
                "absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-[3px] border-[#030303] flex items-center justify-center z-20",
                perfilObj?.esta_activo 
                  ? "bg-[#C1F429] shadow-[0_0_10px_rgba(193,244,41,0.5)]" 
                  : "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]"
              )}>
                {perfilObj?.esta_activo && <div className="w-1.5 h-1.5 rounded-full bg-black animate-pulse" />}
              </div>
            </div>
            
            <div className="text-right pb-1">
              <span className="block text-[8px] text-white/40 font-black uppercase tracking-[0.2em] mb-0.5">Certs</span>
              <span className="text-xl leading-none font-black italic text-white group-hover:text-[#C1F429] transition-colors">{totalCerts}</span>
            </div>
          </div>

          {/* Información Principal */}
          <div className="text-left mb-5">
            <h3 className="text-xl font-black italic uppercase tracking-tighter text-white truncate mb-1">
              {nombre}
            </h3>
            <p className="text-[10px] font-mono font-bold text-[#C1F429]/80 uppercase tracking-widest truncate">
              {trainer.especialidad || 'ZENITH COACH'}
            </p>
          </div>

          {/* Contacto Minimalista (Pills) */}
          <div className="flex flex-col gap-2 mb-6 text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-brand-terciario/20 bg-brand-terciario/5 w-fit">
              <Mail size={12} className="text-brand-terciario/80" />
              <span className="text-[10px] font-mono font-bold text-brand-terciario/90 truncate">
                {perfilObj?.email || 'Sin correo'}
              </span>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-brand-terciario/20 bg-brand-terciario/5 w-fit">
              <Phone size={12} className="text-brand-terciario/80" />
              <span className="text-[10px] font-mono font-bold text-brand-terciario/90 truncate">
                {perfilObj?.telefono || 'Sin teléfono'}
              </span>
            </div>
          </div>

          {/* Nivel Operativo */}
          <div className="mb-6 relative z-10">
            <div className="flex justify-between items-center mb-2">
              <span className="text-[9px] font-black uppercase tracking-widest text-white/50">Nivel Operativo</span>
              <span className="text-[10px] font-black italic text-white">{actividad}%</span>
            </div>
            <div className="h-1.5 w-full bg-[#0a0a0c] rounded-full overflow-hidden border border-white/5">
              <motion.div 
                initial={{ width: 0 }}
                whileInView={{ width: `${actividad}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className={cn("h-full rounded-full shadow-[0_0_10px_currentColor]", colorActividad)} 
              />
            </div>
          </div>

          {/* Acciones */}
          <div className="mt-auto pt-4 border-t border-white/5 flex gap-2">
            <button 
              className="flex-1 h-11 rounded-xl bg-white/5 hover:bg-[#C1F429] text-white/60 hover:text-black text-[10px] font-black uppercase tracking-widest transition-all border border-white/10 hover:border-[#C1F429] shadow-lg"
            >
              Ver Perfil
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); onEdit(); }}
              className="w-11 h-11 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all text-white/50 hover:text-white"
              title="Editar"
            >
              <Edit3 size={16} />
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              className="w-11 h-11 flex items-center justify-center rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition-all text-red-500"
              title="Eliminar"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ──────────────────────────────────────────────
// Fila Premium: Vista Lista
// ──────────────────────────────────────────────
function FilaEntrenadorElite({ trainer, index, onClick, onEdit, onDelete }: any) {
  const perfilObj = Array.isArray(trainer.perfil) ? trainer.perfil[0] : trainer.perfil;
  const nombre = perfilObj?.nombre_completo || 'Sin nombre';
  const iniciales = nombre.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase();

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.03 }}
      onClick={onClick}
      className="group cursor-pointer"
    >
      <PremiumCard className="p-4 bg-black/40 backdrop-blur-md hover:border-brand-primario/20 hover:bg-black/60 transition-all duration-300" hover={true} glow={true}>
        <div className="flex items-center gap-5">
          {/* Avatar with dynamic glowing target rings */}
          <div className="relative shrink-0">
            <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-tr from-brand-primario via-brand-terciario to-transparent opacity-20 group-hover:opacity-60 transition-all duration-500" />
            <div className="relative w-12 h-12 rounded-xl bg-zinc-900 border border-white/10 overflow-hidden flex items-center justify-center group-hover:border-brand-primario/30 transition-all">
              {perfilObj?.url_avatar ? (
                <img src={perfilObj.url_avatar} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500" alt={nombre} />
              ) : (
                <span className="text-sm font-black italic text-brand-primario">{iniciales}</span>
              )}
            </div>
            {perfilObj?.esta_activo && (
              <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-brand-primario border-2 border-black shadow-[0_0_6px_rgba(193,244,41,0.5)] animate-pulse" />
            )}
          </div>

          {/* Name + role */}
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-black uppercase tracking-tight text-white group-hover:text-brand-primario transition-colors truncate">
              {nombre}
            </h3>
            <p className="text-[9px] font-mono text-white/30 uppercase tracking-widest">
              {trainer.especialidad || 'General'}
            </p>
          </div>

          {/* Email */}
          <div className="hidden lg:flex items-center gap-2 w-56 min-w-0">
            <Mail size={12} className="text-brand-primario shrink-0" />
            <p className="text-[10px] font-bold text-white/40 truncate">{perfilObj?.email || 'Sin email'}</p>
          </div>

          {/* Status badge */}
          <div className="hidden sm:block w-24 text-center">
            <div className={cn(
              "inline-flex px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all duration-300",
              trainer.esta_activo
                ? "bg-brand-primario/10 text-brand-primario border-brand-primario/20 shadow-[0_0_10px_rgba(193,244,41,0.05)]"
                : "bg-red-500/10 text-red-500 border-red-500/20"
            )}>
              {trainer.esta_activo ? 'Activo' : 'Inactivo'}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300">
            <button
              onClick={(e) => { e.stopPropagation(); onEdit(); }}
              className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-white/50 hover:text-white transition-all duration-300"
              title="Editar Perfil"
            >
              <Edit3 size={15} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              className="w-10 h-10 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 flex items-center justify-center text-red-500 transition-all duration-300"
              title="Eliminar Entrenador"
            >
              <Trash2 size={15} />
            </button>
            <div className="w-10 h-10 rounded-xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center text-brand-primario ml-2 group-hover:translate-x-0.5 transition-all">
              <ChevronRight size={18} />
            </div>
          </div>
        </div>
      </PremiumCard>
    </motion.div>
  );
}
