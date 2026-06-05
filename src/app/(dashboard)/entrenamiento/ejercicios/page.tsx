'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Dumbbell, Plus, Search, Filter, Play, Info } from 'lucide-react';
import GlassCard from '@/components/shared/GlassCard';
import { exerciseService } from '@/modules/exercises/services/exerciseService';
import { Exercise } from '@/modules/exercises/types';
import { useAuthStore } from '@/store/useAuthStore';
import { toast } from 'sonner';

import { SEO } from '@/components/shared/SEO';

export default function PaginaEjercicios() {
  const { perfil } = useAuthStore();
  const gimnasio_id = perfil?.gimnasio_id;
  const [ejercicios, setEjercicios] = useState<Exercise[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState('');

  useEffect(() => {
    if (gimnasio_id) cargarEjercicios();
  }, [gimnasio_id]);

  async function cargarEjercicios() {
    try {
      const data = await exerciseService.getAll(gimnasio_id!);
      setEjercicios(data);
    } catch (err) {
      toast.error('Error al cargar catálogo de ejercicios');
    } finally {
      setCargando(false);
    }
  }

  const filtered = ejercicios.filter(e => 
    e.nombre.toLowerCase().includes(filtro.toLowerCase()) ||
    e.grupo_muscular.some(g => g.toLowerCase().includes(filtro.toLowerCase()))
  );

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-20">
      <SEO title="Catálogo de Ejercicios" description="Biblioteca multimedia de movimientos y técnicas" />
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-5xl font-black italic uppercase tracking-tighter">
            Catálogo <span className="text-brand-terciario">Ejercicios</span>
          </h1>
          <p className="text-[10px] font-bold uppercase tracking-[0.4em] opacity-30 mt-1">Biblioteca de movimientos y técnicas</p>
        </div>
        <button className="btn-zenith h-14 px-8 gap-3 bg-brand-terciario text-black hover:bg-brand-terciario/80 shadow-[0_0_20px_rgba(255,255,255,0.1)]">
          <Plus size={20} />
          NUEVO EJERCICIO
        </button>
      </div>

      <GlassCard className="p-4 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full md:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={18} />
          <input 
            placeholder="BUSCAR EJERCICIO O MÚSCULO..." 
            className="input-base pl-12 bg-white/5 border-white/10 h-14 w-full uppercase text-xs font-bold tracking-widest rounded-xl"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
          />
        </div>
        <div className="flex gap-4">
          <button className="btn-zenith-outline h-14 px-8 gap-3 border-white/10 uppercase text-[10px] font-black tracking-widest">
            <Filter size={20} />
            FILTRAR
          </button>
          <button className="btn-zenith h-14 px-8 gap-3">
            <Plus size={20} />
            NUEVO EJERCICIO
          </button>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cargando ? (
           Array(8).fill(0).map((_, i) => (
             <div key={i} className="h-[260px] rounded-[32px] bg-white/5 animate-pulse" />
           ))
        ) : (
          filtered.map((ejer, i) => (
            <motion.div
              key={ejer.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
            >
              <GlassCard className="group relative aspect-[3/4] overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10" />
                
                {ejer.miniatura ? (
                  <img src={ejer.miniatura} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={ejer.nombre} />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/5">
                    <Dumbbell size={60} className="text-white/10" />
                  </div>
                )}

                <div className="absolute inset-0 p-6 flex flex-col justify-end z-20">
                  <div className="flex gap-2 mb-3">
                    {ejer.grupo_muscular.slice(0, 2).map((g, j) => (
                      <span key={j} className="badge border-brand-primario/30 text-brand-primario text-[9px] uppercase font-black">
                        {g}
                      </span>
                    ))}
                  </div>
                  
                  <h3 className="text-lg font-black italic uppercase leading-none mb-4 group-hover:text-brand-terciario transition-colors">
                    {ejer.nombre}
                  </h3>

                  <div className="flex gap-3">
                    <button className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-black uppercase tracking-widest h-10 rounded-xl transition-all flex items-center justify-center gap-2">
                      <Play size={14} /> Tutorial
                    </button>
                    <button className="w-10 h-10 rounded-xl border border-white/10 flex items-center justify-center hover:bg-white/5 transition-all">
                      <Info size={16} />
                    </button>
                  </div>
                </div>
                
                {ejer.es_global && (
                  <div className="absolute top-4 left-4 z-20">
                    <span className="badge bg-white/10 text-white/60 border-none text-[8px] uppercase">Original</span>
                  </div>
                )}
              </GlassCard>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
