'use client';

import { useState, useEffect } from 'react';
import { Search, Plus, Check } from 'lucide-react';
import { exerciseService } from '@/modules/exercises/services/exerciseService';
import { Exercise } from '@/modules/exercises/types';
import { useAuthStore } from '@/store/useAuthStore';

interface ExerciseSelectorProps {
  onSelect: (exercise: Exercise) => void;
  selectedIds: string[];
}

export function ExerciseSelector({ onSelect, selectedIds }: ExerciseSelectorProps) {
  const { perfil } = useAuthStore();
  const gimnasio_id = perfil?.gimnasio_id;
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (gimnasio_id) {
      exerciseService.getAll(gimnasio_id).then(setExercises).finally(() => setLoading(false));
    }
  }, [gimnasio_id]);

  const filtered = exercises.filter(e => 
    e.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    e.grupo_muscular.some(g => g.toLowerCase().includes(busqueda.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={18} />
        <input 
          placeholder="BUSCAR EJERCICIO..." 
          className="input-base pl-12 h-14 uppercase text-xs font-bold tracking-widest rounded-xl"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      <div className="flex-grow overflow-y-auto space-y-2 pr-2 scrollbar-hide">
        {loading ? (
          Array(5).fill(0).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-white/5 animate-pulse" />
          ))
        ) : filtered.map((ejer) => {
          const isSelected = selectedIds.includes(ejer.id);
          return (
            <div 
              key={ejer.id}
              className={`p-3 rounded-xl border transition-all flex items-center justify-between group ${
                isSelected ? 'bg-brand-terciario/20 border-brand-terciario/40' : 'bg-white/5 border-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => onSelect(ejer)}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                    isSelected ? 'bg-brand-primario text-black' : 'bg-white/5 text-white/40 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {isSelected ? <Check size={18} /> : <Plus size={18} />}
                </button>
                <div>
                  <p className={`text-xs font-bold uppercase ${isSelected ? 'text-brand-terciario' : 'text-white'}`}>{ejer.nombre}</p>
                  <p className="text-[8px] font-black uppercase opacity-30 tracking-widest">{ejer.grupo_muscular.join(', ')}</p>
                </div>
              </div>
              {isSelected ? (
                <Check size={16} className="text-brand-terciario" />
              ) : (
                <span className="badge border-brand-primario/30 text-brand-primario text-[8px] uppercase">
                  {ejer.grupo_muscular[0]}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
