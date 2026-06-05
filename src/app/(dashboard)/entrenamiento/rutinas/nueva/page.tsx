'use client';

import { useState } from 'react';
import { motion, Reorder } from 'framer-motion';
import { Dumbbell, Save, Trash2, GripVertical, Settings2, Plus, ArrowLeft } from 'lucide-react';
import GlassCard from '@/components/shared/GlassCard';
import { ExerciseSelector } from '@/modules/routines/components/ExerciseSelector';
import { Exercise } from '@/modules/exercises/types';
import { RoutineExercise } from '@/modules/routines/types';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { SEO } from '@/components/shared/SEO';

export default function PaginaNuevaRutina() {
  const router = useRouter();
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [items, setItems] = useState<(Partial<RoutineExercise> & { ejercicio: Exercise })[]>([]);

  const agregarEjercicio = (ex: Exercise) => {
    if (items.find(i => i.ejercicio.id === ex.id)) {
      setItems(items.filter(i => i.ejercicio.id !== ex.id));
      return;
    }
    setItems([...items, { 
      ejercicio: ex, 
      series: 3, 
      repeticiones: 12, 
      orden: items.length 
    }]);
  };

  const actualizarItem = (id: string, campo: string, valor: any) => {
    setItems(items.map(i => i.ejercicio.id === id ? { ...i, [campo]: valor } : i));
  };

  const eliminarItem = (id: string) => {
    setItems(items.filter(i => i.ejercicio.id !== id));
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-20">
      <SEO title="Constructor de Rutinas" description="Diseño de entrenamiento personalizado" />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="h-12 w-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-all">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-4xl font-black italic uppercase tracking-tighter">
              Routine <span className="text-brand-cuaternario">Builder</span>
            </h1>
          </div>
        </div>
        <button className="btn-zenith h-14 px-10 gap-3 shadow-[0_0_30px_rgba(123,97,255,0.2)]" onClick={() => toast.success('Rutina guardada')}>
          <Save size={20} />
          GUARDAR RUTINA
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Panel Izquierdo: Configuración General */}
        <div className="lg:col-span-4 space-y-8">
          <GlassCard className="p-8 space-y-6">
            <div className="flex items-center gap-4 mb-2">
              <Settings2 className="text-brand-primario" size={20} />
              <h3 className="font-black italic uppercase tracking-widest text-xs">Ajustes del Plan</h3>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest opacity-30 ml-1">Nombre de la Rutina</label>
                <input 
                  placeholder="EJ. HIPERTROFIA AVANZADA A..." 
                  className="input-base h-16 text-xl font-black italic uppercase"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-widest opacity-40 ml-1">Descripción / Notas</label>
                <textarea 
                  placeholder="INDICACIONES ESPECIALES PARA EL MIEMBRO..." 
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 min-h-[120px] text-sm outline-none focus:border-brand-primario/50 transition-all uppercase font-bold"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                />
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-8 h-[500px] flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <Dumbbell className="text-brand-terciario" size={20} />
                <h3 className="font-black italic uppercase tracking-widest text-xs">Catálogo de Ejercicios</h3>
              </div>
              <div className="badge bg-brand-terciario/10 text-brand-terciario border-none">{items.length} Seleccionados</div>
            </div>
            <ExerciseSelector 
              selectedIds={items.map(i => i.ejercicio.id)}
              onSelect={agregarEjercicio}
            />
          </GlassCard>
        </div>

        {/* Panel Derecho: Lista de Ejercicios (Reorder) */}
        <div className="lg:col-span-8">
          <GlassCard className="p-0 overflow-hidden min-h-[700px]">
            <div className="p-8 border-b border-white/5 bg-gradient-to-r from-white/[0.02] to-transparent">
              <h3 className="font-black italic uppercase tracking-tighter text-xl">Secuencia de Entrenamiento</h3>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-30 mt-1">Arrastra para reordenar la ejecución</p>
            </div>

            <div className="p-8">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-40 opacity-10 space-y-6">
                  <Dumbbell size={120} strokeWidth={0.5} />
                  <p className="text-sm font-black uppercase tracking-[0.4em]">Selecciona ejercicios para comenzar</p>
                </div>
              ) : (
                <Reorder.Group axis="y" values={items} onReorder={setItems} className="space-y-4">
                  {items.map((item) => (
                    <Reorder.Item 
                      key={item.ejercicio.id} 
                      value={item}
                      className="group"
                    >
                      <GlassCard className="p-6 flex items-center gap-6 border-white/5 hover:border-brand-primario/20 transition-all cursor-grab active:cursor-grabbing">
                        <GripVertical className="text-white/10 group-hover:text-brand-primario/50" size={24} />
                        
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-1">
                            <h4 className="text-lg font-black italic uppercase text-white group-hover:text-brand-primario transition-colors">
                              {item.ejercicio.nombre}
                            </h4>
                            <span className="badge border-brand-primario/30 text-brand-primario text-[9px] uppercase font-black">
                              {item.ejercicio.grupo_muscular[0]}
                            </span>
                          </div>
                          <p className="text-[9px] font-black uppercase opacity-30 tracking-widest">
                            {item.ejercicio.equipo.join(' • ')}
                          </p>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="flex flex-col items-center">
                            <label className="text-[8px] font-black uppercase opacity-30 mb-1">Series</label>
                            <input 
                              type="number" 
                              value={item.series} 
                              onChange={(e) => actualizarItem(item.ejercicio.id, 'series', e.target.value)}
                              className="w-16 h-12 bg-white/5 border border-white/10 rounded-xl text-center font-bold text-sm outline-none focus:border-brand-primario/50"
                            />
                          </div>
                          <div className="flex flex-col items-center">
                            <label className="text-[8px] font-black uppercase opacity-30 mb-1">Reps</label>
                            <input 
                              type="number" 
                              value={item.repeticiones} 
                              onChange={(e) => actualizarItem(item.ejercicio.id, 'repeticiones', e.target.value)}
                              className="w-16 h-12 bg-white/5 border border-white/10 rounded-xl text-center font-bold text-sm outline-none focus:border-brand-primario/50"
                            />
                          </div>
                          <div className="flex flex-col items-center">
                            <label className="text-[8px] font-black uppercase opacity-30 mb-1">Peso (Kg)</label>
                            <input 
                              type="text" 
                              placeholder="AUT"
                              value={item.peso || ''} 
                              onChange={(e) => actualizarItem(item.ejercicio.id, 'peso', e.target.value)}
                              className="w-16 h-12 bg-white/5 border border-white/10 rounded-xl text-center font-bold text-sm outline-none focus:border-brand-primario/50"
                            />
                          </div>
                          <button 
                            onClick={() => eliminarItem(item.ejercicio.id)}
                            className="h-12 w-12 rounded-xl text-peligro/40 hover:text-peligro hover:bg-peligro/10 transition-all flex items-center justify-center"
                          >
                            <Trash2 size={20} />
                          </button>
                        </div>
                      </GlassCard>
                    </Reorder.Item>
                  ))}
                </Reorder.Group>
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
