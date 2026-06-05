'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check } from 'lucide-react';
import type { IntegracionConfig, IntegracionId } from '@/modules/settings/types';
import { INTEGRACIONES_META } from '@/modules/settings/types';

type Props = {
  abierto: boolean;
  integracionId: IntegracionId | null;
  valor?: IntegracionConfig;
  onCerrar: () => void;
  onGuardar: (id: IntegracionId, data: IntegracionConfig) => void;
};

export function ModalIntegracion({ abierto, integracionId, valor, onCerrar, onGuardar }: Props) {
  const meta = INTEGRACIONES_META.find((m) => m.id === integracionId);
  const [conectado, setConectado] = useState(false);
  const [instancia, setInstancia] = useState('');
  const [proveedor, setProveedor] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [notas, setNotas] = useState('');

  useEffect(() => {
    if (!abierto || !valor) return;
    setConectado(valor.conectado ?? false);
    setInstancia(valor.instancia ?? '');
    setProveedor(valor.proveedor ?? meta?.proveedorDefault ?? '');
    setApiKey('');
    setNotas(valor.notas ?? '');
  }, [abierto, valor, meta?.proveedorDefault]);

  if (!abierto || !integracionId || !meta) return null;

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
          className="relative w-full max-w-lg bg-[#0A0A0B] border border-white/10 p-8 rounded-[32px] shadow-2xl"
        >
          <div className="flex justify-between items-start mb-8">
            <div>
              <span className="text-2xl">{meta.icono}</span>
              <h2 className="text-2xl font-black italic uppercase text-white mt-2">{meta.nombre}</h2>
              <p className="text-[10px] font-bold uppercase text-white/30 mt-1">Credenciales e instancia</p>
            </div>
            <button type="button" onClick={onCerrar} className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
              <X size={18} />
            </button>
          </div>

          <div className="space-y-4">
            <label className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/10 cursor-pointer">
              <span className="text-[10px] font-black uppercase text-white">Marcar como conectado</span>
              <input type="checkbox" checked={conectado} onChange={(e) => setConectado(e.target.checked)} className="accent-brand-primario w-5 h-5" />
            </label>
            <div>
              <label className="text-[9px] font-black uppercase text-white/40 mb-2 block">Proveedor</label>
              <input
                value={proveedor}
                onChange={(e) => setProveedor(e.target.value)}
                className="w-full h-12 px-4 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-[9px] font-black uppercase text-white/40 mb-2 block">Instancia / ID público</label>
              <input
                value={instancia}
                onChange={(e) => setInstancia(e.target.value)}
                placeholder="Ej. INSTANCIA-9283 o pk_live_..."
                className="w-full h-12 px-4 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-[9px] font-black uppercase text-white/40 mb-2 block">
                API Key {valor?.api_key_configurada && '(ya guardada — deja vacío para mantener)'}
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="••••••••••••"
                className="w-full h-12 px-4 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-[9px] font-black uppercase text-white/40 mb-2 block">Notas internas</label>
              <textarea
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                className="w-full min-h-[80px] p-4 rounded-xl bg-white/5 border border-white/10 text-white text-xs resize-none"
              />
            </div>
          </div>

          <div className="flex gap-3 mt-8">
            <button type="button" onClick={onCerrar} className="flex-1 h-12 rounded-xl border border-white/10 text-[10px] font-black uppercase text-white/40">
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onGuardar(integracionId, {
                  conectado,
                  instancia: instancia.trim() || undefined,
                  proveedor: proveedor.trim() || meta.proveedorDefault,
                  api_key: apiKey.trim() || undefined,
                  api_key_configurada: valor?.api_key_configurada || !!apiKey.trim(),
                  notas: notas.trim() || undefined,
                });
                onCerrar();
              }}
              className="flex-[2] h-12 rounded-xl bg-brand-primario text-black text-[10px] font-black uppercase flex items-center justify-center gap-2"
            >
              <Check size={16} /> Guardar integración
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
