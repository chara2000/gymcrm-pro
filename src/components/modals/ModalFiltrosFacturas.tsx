'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check } from 'lucide-react';

export type FiltrosFacturasForm = {
  metodo: string;
  fechaDesde: string;
  fechaHasta: string;
  origen: string;
};

const METODOS = ['todos', 'efectivo', 'tarjeta', 'transferencia', 'nequi', 'daviplata'] as const;
const ORIGENES = [
  { id: 'todos', label: 'Todos' },
  { id: 'factura', label: 'En BD' },
  { id: 'pago', label: 'Solo pago' },
] as const;

type Props = {
  abierto: boolean;
  onCerrar: () => void;
  onAplicar: (filtros: FiltrosFacturasForm) => void;
  valoresIniciales?: FiltrosFacturasForm;
};

export function ModalFiltrosFacturas({ abierto, onCerrar, onAplicar, valoresIniciales }: Props) {
  const [metodo, setMetodo] = useState('todos');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [origen, setOrigen] = useState('todos');

  useEffect(() => {
    if (abierto && valoresIniciales) {
      setMetodo(valoresIniciales.metodo);
      setFechaDesde(valoresIniciales.fechaDesde);
      setFechaHasta(valoresIniciales.fechaHasta);
      setOrigen(valoresIniciales.origen);
    }
  }, [abierto, valoresIniciales]);

  if (!abierto) return null;

  const pillActivo =
    'bg-info/25 text-info border border-info/50 shadow-[0_0_20px_rgba(0,209,255,0.15)]';
  const pillInactivo =
    'bg-white/5 text-white/45 hover:text-white hover:bg-white/10 border border-white/5';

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
          initial={{ scale: 0.9, opacity: 0, y: 30 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 30 }}
          className="relative w-full max-w-md bg-[#0A0A0B] border border-white/10 p-6 md:p-10 rounded-[40px] shadow-[0_30px_60px_rgba(0,0,0,0.6)] overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-info/10 blur-[100px] -z-10 pointer-events-none" />

          <div className="flex justify-between items-center mb-10">
            <div className="space-y-1">
              <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white">
                Filtrar <span className="text-info">Facturas</span>
              </h2>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">
                Método, fechas y origen del comprobante
              </p>
            </div>
            <button
              type="button"
              onClick={onCerrar}
              className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 flex items-center justify-center"
            >
              <X size={20} />
            </button>
          </div>

          <div className="space-y-8">
            <div className="space-y-4">
              <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">
                Método de pago
              </label>
              <div className="flex flex-wrap gap-2">
                {METODOS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMetodo(m)}
                    className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      metodo === m ? pillActivo : pillInactivo
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">
                Origen del registro
              </label>
              <div className="flex flex-wrap gap-2">
                {ORIGENES.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setOrigen(o.id)}
                    className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      origen === o.id ? pillActivo : pillInactivo
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">
                  Desde
                </label>
                <input
                  type="date"
                  value={fechaDesde}
                  onChange={(e) => setFechaDesde(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold focus:border-info/40 outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">
                  Hasta
                </label>
                <input
                  type="date"
                  value={fechaHasta}
                  onChange={(e) => setFechaHasta(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold focus:border-info/40 outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-4 mt-10">
            <button
              type="button"
              onClick={() => {
                setMetodo('todos');
                setFechaDesde('');
                setFechaHasta('');
                setOrigen('todos');
                onAplicar({ metodo: 'todos', fechaDesde: '', fechaHasta: '', origen: 'todos' });
                onCerrar();
              }}
              className="flex-1 h-14 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white"
            >
              Limpiar
            </button>
            <button
              type="button"
              onClick={() => {
                onAplicar({ metodo, fechaDesde, fechaHasta, origen });
                onCerrar();
              }}
              className="flex-[2] h-14 rounded-2xl bg-info text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-[0_10px_30px_rgba(0,209,255,0.25)]"
            >
              <Check size={18} />
              Aplicar filtros
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
