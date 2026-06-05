'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Users, Calendar } from 'lucide-react';
import type { SegmentoCampana } from '@/modules/communications/services/campaignService';
import type { PlantillaMensaje } from '@/modules/settings/types';

const SEGMENTOS: { id: SegmentoCampana['tipo']; label: string; desc: string }[] = [
  { id: 'activos', label: 'Activos', desc: 'Miembros con estado activo' },
  { id: 'todos', label: 'Todos', desc: 'Base completa del gimnasio' },
  { id: 'morosos', label: 'En mora', desc: 'Membresía vencida' },
  { id: 'prospectos', label: 'Prospectos', desc: 'Sin membresía activa' },
  { id: 'inactivos', label: 'Inactivos', desc: 'Baja temporal' },
];

export function ModalSegmentosCampana({
  abierto,
  onCerrar,
  valor,
  onAplicar,
  alcance,
}: {
  abierto: boolean;
  onCerrar: () => void;
  valor: SegmentoCampana;
  onAplicar: (s: SegmentoCampana) => void;
  alcance: number;
}) {
  const [tipo, setTipo] = useState<SegmentoCampana['tipo']>(valor.tipo);

  useEffect(() => {
    if (abierto) setTipo(valor.tipo);
  }, [abierto, valor.tipo]);

  if (!abierto) return null;

  return (
    <ModalShell titulo="Segmentación" subtitulo="Audiencia de la campaña" accent="primario" onCerrar={onCerrar}>
      <div className="space-y-3">
        {SEGMENTOS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setTipo(s.id)}
            className={`w-full p-4 rounded-2xl border text-left transition-all ${
              tipo === s.id
                ? 'bg-brand-primario/15 border-brand-primario/40'
                : 'bg-white/5 border-white/10 hover:border-white/20'
            }`}
          >
            <p className="text-[10px] font-black uppercase text-white">{s.label}</p>
            <p className="text-[9px] text-white/40 mt-1">{s.desc}</p>
          </button>
        ))}
      </div>
      <p className="text-[10px] font-black uppercase text-brand-primario mt-6 flex items-center gap-2">
        <Users size={14} /> Alcance estimado: {alcance.toLocaleString('es-CO')}
      </p>
      <ModalFooter
        onCancelar={onCerrar}
        onConfirmar={() => {
          onAplicar({ tipo });
          onCerrar();
        }}
        labelConfirmar="Aplicar segmento"
      />
    </ModalShell>
  );
}

export function ModalProgramarCampana({
  abierto,
  onCerrar,
  valor,
  onAplicar,
}: {
  abierto: boolean;
  onCerrar: () => void;
  valor: string;
  onAplicar: (iso: string | null) => void;
}) {
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('09:00');

  useEffect(() => {
    if (abierto && valor) {
      const d = new Date(valor);
      setFecha(d.toISOString().slice(0, 10));
      setHora(d.toTimeString().slice(0, 5));
    } else if (abierto) {
      setFecha('');
      setHora('09:00');
    }
  }, [abierto, valor]);

  if (!abierto) return null;

  return (
    <ModalShell titulo="Programar" subtitulo="Envío diferido" accent="primario" onCerrar={onCerrar}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-[9px] font-black uppercase text-white/40">Fecha</label>
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="w-full h-12 px-4 rounded-xl bg-white/5 border border-white/10 text-white text-xs"
          />
        </div>
        <div className="space-y-2">
          <label className="text-[9px] font-black uppercase text-white/40">Hora</label>
          <input
            type="time"
            value={hora}
            onChange={(e) => setHora(e.target.value)}
            className="w-full h-12 px-4 rounded-xl bg-white/5 border border-white/10 text-white text-xs"
          />
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          onAplicar(null);
          onCerrar();
        }}
        className="mt-4 text-[9px] font-black uppercase text-white/40 hover:text-white"
      >
        Quitar programación (envío inmediato)
      </button>
      <ModalFooter
        onCancelar={onCerrar}
        onConfirmar={() => {
          if (!fecha) {
            onAplicar(null);
          } else {
            onAplicar(new Date(`${fecha}T${hora}:00`).toISOString());
          }
          onCerrar();
        }}
        labelConfirmar="Guardar fecha"
        icono={<Calendar size={16} />}
      />
    </ModalShell>
  );
}

export function ModalPlantillaComunicacion({
  abierto,
  onCerrar,
  onGuardar,
  plantilla,
}: {
  abierto: boolean;
  onCerrar: () => void;
  onGuardar: (p: PlantillaMensaje) => void;
  plantilla?: PlantillaMensaje | null;
}) {
  const [nombre, setNombre] = useState('');
  const [cuerpo, setCuerpo] = useState('');

  useEffect(() => {
    if (abierto) {
      setNombre(plantilla?.nombre ?? '');
      setCuerpo(plantilla?.cuerpo ?? '');
    }
  }, [abierto, plantilla]);

  if (!abierto) return null;

  return (
    <ModalShell
      titulo={plantilla ? 'Editar plantilla' : 'Nueva plantilla'}
      subtitulo="Variables: {{nombre}}, {{vencimiento}}"
      accent="primario"
      onCerrar={onCerrar}
    >
      <input
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        placeholder="Nombre de la plantilla"
        className="w-full h-12 px-4 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold mb-4"
      />
      <textarea
        value={cuerpo}
        onChange={(e) => setCuerpo(e.target.value)}
        placeholder="Cuerpo del mensaje..."
        className="w-full min-h-[140px] p-4 rounded-xl bg-white/5 border border-white/10 text-white text-sm resize-none"
      />
      <ModalFooter
        onCancelar={onCerrar}
        onConfirmar={() => {
          if (!nombre.trim() || !cuerpo.trim()) return;
          onGuardar({
            id: plantilla?.id ?? `tpl-${Date.now()}`,
            nombre: nombre.trim(),
            cuerpo: cuerpo.trim(),
          });
          onCerrar();
        }}
        labelConfirmar="Guardar plantilla"
      />
    </ModalShell>
  );
}

function ModalShell({
  titulo,
  subtitulo,
  accent,
  onCerrar,
  children,
}: {
  titulo: string;
  subtitulo: string;
  accent: 'primario' | 'terciario';
  onCerrar: () => void;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/90 backdrop-blur-md"
          onClick={onCerrar}
        />
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="relative w-full max-w-md bg-[#0A0A0B] border border-white/10 p-8 rounded-[32px] shadow-2xl"
        >
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-2xl font-black italic uppercase text-white">{titulo}</h2>
              <p className="text-[10px] font-bold uppercase text-white/30 mt-1">{subtitulo}</p>
            </div>
            <button
              type="button"
              onClick={onCerrar}
              className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center"
            >
              <X size={18} />
            </button>
          </div>
          {children}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

function ModalFooter({
  onCancelar,
  onConfirmar,
  labelConfirmar,
  icono,
}: {
  onCancelar: () => void;
  onConfirmar: () => void;
  labelConfirmar: string;
  icono?: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 mt-8">
      <button
        type="button"
        onClick={onCancelar}
        className="flex-1 h-12 rounded-xl border border-white/10 text-[10px] font-black uppercase text-white/40"
      >
        Cancelar
      </button>
      <button
        type="button"
        onClick={onConfirmar}
        className="flex-[2] h-12 rounded-xl bg-brand-primario text-black text-[10px] font-black uppercase flex items-center justify-center gap-2"
      >
        {icono ?? <Check size={16} />}
        {labelConfirmar}
      </button>
    </div>
  );
}
