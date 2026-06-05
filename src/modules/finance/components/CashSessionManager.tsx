'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Lock, Unlock, Calculator, 
  ArrowUpRight, ArrowDownRight, History, 
  RefreshCw
} from 'lucide-react';
import { InputMonto } from '@/components/shared/InputMonto';
import GlassCard from '@/components/shared/GlassCard';
import { financeService } from '../services/financeService';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { formatearMoneda, cn } from '@/lib/utils';

interface MovimientoCaja {
  id: string;
  tipo: 'ingreso' | 'egreso';
  concepto: string;
  creado_en: string;
  metodo_pago: string;
  monto: number | string;
}

type CashSessionManagerProps = {
  onCajaChange?: (caja: { id: string } | null) => void;
  abrirModalApertura?: boolean;
  onAbrirModalAperturaHandled?: () => void;
};

export function CashSessionManager({
  onCajaChange,
  abrirModalApertura,
  onAbrirModalAperturaHandled,
}: CashSessionManagerProps = {}) {
  const { perfil } = useAuthStore();
  const gimnasio_id = perfil?.gimnasio_id;
  const usuario_id = perfil?.id;

  const [caja, setCaja] = useState<{ id: string; monto_apertura: number; fecha_apertura: string } | null>(null);
  const [cargando, setCargando] = useState(true);
  const [movimientos, setMovimientos] = useState<MovimientoCaja[]>([]);
  
  // Modals / Inputs
  const [showAbrir, setShowAbrir] = useState(false);
  const [showCerrar, setShowCerrar] = useState(false);
  const [montoApertura, setMontoApertura] = useState('');
  const [montoCierre, setMontoCierre] = useState('');

  const cargarEstado = useCallback(async () => {
    setCargando(true);
    try {
      const active = await financeService.getCajaActiva(gimnasio_id!);
      setCaja(active);
      onCajaChange?.(active ?? null);
      if (active) {
        const movs = await financeService.getMovimientosCaja(active.id);
        setMovimientos(movs as MovimientoCaja[]);
      } else {
        setMovimientos([]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al cargar la caja';
      toast.error(msg);
    } finally {
      setCargando(false);
    }
  }, [gimnasio_id, onCajaChange]);

  useEffect(() => {
    if (gimnasio_id) {
      const timer = setTimeout(() => {
        cargarEstado();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [gimnasio_id, cargarEstado]);

  useEffect(() => {
    if (abrirModalApertura && !caja) {
      const timer = setTimeout(() => {
        setShowAbrir(true);
        onAbrirModalAperturaHandled?.();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [abrirModalApertura, caja, onAbrirModalAperturaHandled]);

  async function handleAbrir() {
    if (!montoApertura || isNaN(Number(montoApertura)) || Number(montoApertura) < 0) {
      toast.error('Ingresa un monto inicial válido');
      return;
    }
    try {
      await financeService.abrirCaja(gimnasio_id!, Number(montoApertura), usuario_id!);
      toast.success('Caja abierta correctamente');
      setShowAbrir(false);
      setMontoApertura('');
      cargarEstado();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al abrir caja';
      toast.error(msg);
    }
  }

  async function handleCerrar() {
    if (!montoCierre || isNaN(Number(montoCierre)) || Number(montoCierre) < 0) {
      toast.error('Ingresa el monto de arqueo');
      return;
    }
    if (!caja?.id) {
      toast.error('No hay caja activa para cerrar');
      return;
    }
    try {
      await financeService.cerrarCaja(caja.id, Number(montoCierre));
      toast.success('Caja cerrada correctamente');
      setShowCerrar(false);
      setMontoCierre('');
      cargarEstado();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al cerrar caja';
      toast.error(msg);
    }
  }

  const totalIngresos = movimientos.filter(m => m.tipo === 'ingreso').reduce((s, m) => s + Number(m.monto), 0);
  const totalEgresos = movimientos.filter(m => m.tipo === 'egreso').reduce((s, m) => s + Number(m.monto), 0);
  const balanceCaja = (caja?.monto_apertura || 0) + totalIngresos - totalEgresos;

  if (cargando) return <div className="h-64 flex items-center justify-center opacity-20 animate-pulse">Sincronizando estado de caja...</div>;

  return (
    <div className="space-y-8">
      {!caja ? (
        <GlassCard className="p-12 text-center border-brand-terciario/20">
          <div className="w-20 h-20 rounded-[32px] bg-brand-terciario/10 text-brand-terciario flex items-center justify-center mx-auto mb-6 border border-brand-terciario/20">
            <Lock size={32} />
          </div>
          <h2 className="text-3xl font-black italic uppercase tracking-tighter mb-2">Caja Cerrada</h2>
          <p className="text-[10px] font-bold uppercase opacity-30 tracking-[0.3em] mb-8">Debes realizar la apertura para procesar pagos</p>
          <button 
            onClick={() => setShowAbrir(true)}
            className="btn-zenith py-4 px-10 flex items-center gap-3 mx-auto"
          >
            <Unlock size={18} /> APERTURA DE CAJA
          </button>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Status Column */}
          <div className="lg:col-span-4 space-y-6">
            <GlassCard className="p-8 border-exito/20">
              <div className="flex justify-between items-start mb-8">
                <div className="w-14 h-14 rounded-2xl bg-exito/10 text-exito flex items-center justify-center border border-exito/20">
                  <Unlock size={24} />
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-black uppercase opacity-40 mb-1">Estado</p>
                  <span className="badge bg-exito/10 text-exito border-exito/20 text-[9px]">EN SESIÓN</span>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <p className="text-[10px] font-black uppercase opacity-40 tracking-widest mb-1">Balance en Efectivo</p>
                  <p className="text-4xl font-black italic tracking-tighter text-white">{formatearMoneda(balanceCaja)}</p>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-6 border-t border-white/5">
                  <div>
                    <p className="text-[9px] font-black uppercase opacity-30 mb-1">Apertura</p>
                    <p className="text-xs font-bold">{formatearMoneda(caja.monto_apertura)}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-black uppercase opacity-30 mb-1">Hora</p>
                    <p className="text-xs font-bold">{new Date(caja.fecha_apertura).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setShowCerrar(true)}
                className="w-full mt-8 py-4 bg-peligro/10 text-peligro hover:bg-peligro text-[10px] font-black uppercase tracking-widest rounded-2xl border border-peligro/20 hover:text-white transition-all flex items-center justify-center gap-3"
              >
                <Lock size={16} /> FINALIZAR TURNO / CIERRE
              </button>
            </GlassCard>

            <div className="grid grid-cols-2 gap-4">
              <GlassCard className="p-4 border-exito/10">
                <p className="text-[9px] font-black uppercase opacity-30 mb-2">Ingresos</p>
                <div className="flex items-center gap-2 text-exito">
                  <ArrowUpRight size={14} />
                  <p className="text-sm font-black italic">{formatearMoneda(totalIngresos)}</p>
                </div>
              </GlassCard>
              <GlassCard className="p-4 border-peligro/10">
                <p className="text-[9px] font-black uppercase opacity-30 mb-2">Egresos</p>
                <div className="flex items-center gap-2 text-peligro">
                  <ArrowDownRight size={14} />
                  <p className="text-sm font-black italic">{formatearMoneda(totalEgresos)}</p>
                </div>
              </GlassCard>
            </div>
          </div>

          {/* Movements Column */}
          <div className="lg:col-span-8">
            <GlassCard className="h-full flex flex-col p-8">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <History className="text-brand-primario" size={20} />
                  <h3 className="text-xs font-black uppercase tracking-widest">Movimientos de Sesión</h3>
                </div>
                <div className="flex items-center gap-4">
                  <button onClick={cargarEstado} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-all">
                    <RefreshCw size={14} className={cargando ? 'animate-spin' : ''} />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-hide">
                {movimientos.map((m) => (
                  <div key={m.id} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 group hover:border-white/10 transition-all">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center border",
                        m.tipo === 'ingreso' ? "bg-exito/10 text-exito border-exito/20" : "bg-peligro/10 text-peligro border-peligro/20"
                      )}>
                        {m.tipo === 'ingreso' ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase">{m.concepto}</p>
                        <p className="text-[9px] opacity-30 font-mono tracking-widest">{new Date(m.creado_en).toLocaleTimeString()} • {m.metodo_pago}</p>
                      </div>
                    </div>
                    <p className={cn(
                      "text-sm font-black italic",
                      m.tipo === 'ingreso' ? "text-exito" : "text-peligro"
                    )}>
                      {m.tipo === 'ingreso' ? '+' : '-'}{formatearMoneda(m.monto)}
                    </p>
                  </div>
                ))}

                {movimientos.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center opacity-20">
                    <Calculator size={48} className="mb-4" />
                    <p className="text-[10px] font-black uppercase tracking-[0.3em]">Sin movimientos registrados</p>
                  </div>
                )}
              </div>
            </GlassCard>
          </div>
        </div>
      )}

      {/* Modals */}
      <AnimatePresence mode="wait">
        {showAbrir && (
          <motion.div
            key="modal-abrir-caja"
            className="fixed inset-0 z-[100] flex items-center justify-center p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowAbrir(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md bg-[#0A0A0B] border border-white/10 p-10 rounded-[40px] shadow-2xl"
            >
              <h2 className="text-2xl font-black italic uppercase tracking-tighter mb-8">Apertura de Caja</h2>
              <div className="space-y-6">
                <div>
                  <label className="text-[9px] font-black uppercase opacity-40 tracking-[0.2em] mb-2 block ml-1">Monto inicial en efectivo</label>
                  <InputMonto
                    value={montoApertura}
                    onChange={setMontoApertura}
                    accent="primario"
                  />
                </div>
                <button type="button" onClick={handleAbrir} className="btn-zenith w-full h-16">ABRIR CAJA</button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {showCerrar && (
          <motion.div
            key="modal-cerrar-caja"
            className="fixed inset-0 z-[100] flex items-center justify-center p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowCerrar(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md bg-[#0A0A0B] border border-white/10 p-10 rounded-[40px] shadow-2xl"
            >
              <h2 className="text-2xl font-black italic uppercase tracking-tighter mb-8">Cierre de Turno</h2>
              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-white/5 border border-white/5 space-y-3">
                  <div className="flex justify-between">
                    <span className="text-[9px] font-black uppercase opacity-40">Monto Esperado</span>
                    <span className="text-xs font-bold">{formatearMoneda(balanceCaja)}</span>
                  </div>
                </div>
                <div>
                  <label className="text-[9px] font-black uppercase opacity-40 tracking-[0.2em] mb-2 block ml-1">Monto de arqueo (real en caja)</label>
                  <InputMonto
                    value={montoCierre}
                    onChange={setMontoCierre}
                    accent="terciario"
                  />
                </div>
                <button type="button" onClick={handleCerrar} className="w-full h-16 bg-brand-terciario text-black font-black uppercase text-[10px] tracking-widest rounded-2xl hover:bg-white transition-all">FINALIZAR SESIÓN</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
