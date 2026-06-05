'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap, QrCode, ShieldCheck, ShieldAlert,
  Activity, Clock, ArrowRight, Calendar, Fingerprint,
  TrendingUp, Star
} from 'lucide-react';
import { attendanceService } from '@/modules/attendance/services/attendanceService';
import { PremiumCard } from '@/components/shared/PremiumCard';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { cn } from '@/lib/utils';

type Metodo = 'qr' | 'finger' | 'face' | 'manual';

interface RegistroResultado {
  nombre_completo?: string;
  nombres?: string;
  apellidos?: string;
  foto_perfil?: string;
  nombre_plan?: string | null;
  dias_restantes?: number | null;
  visitas_mes?: number;
  total_visitas?: number;
}

const METODOS: { id: Metodo; label: string; icon: React.ReactNode }[] = [
  { id: 'qr',     label: 'QR',     icon: <QrCode size={16} /> },
  { id: 'finger', label: 'Huella', icon: <Fingerprint size={16} /> },
  { id: 'manual', label: 'Manual', icon: <Activity size={16} /> },
];

export default function TerminalAsistencia() {
  const { perfil } = useAuthStore();
  const gimnasio_id = perfil?.gimnasio_id;

  const [codigo, setCodigo]               = useState('');
  const [metodo, setMetodo]               = useState<Metodo>('qr');
  const [cargando, setCargando]           = useState(false);
  const [ultimoRegistro, setUltimoRegistro] = useState<RegistroResultado | null>(null);
  const [error, setError]                 = useState<string | null>(null);
  const [horaActual, setHoraActual]       = useState('');

  // Reloj en tiempo real
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setHoraActual(now.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const procesarAcceso = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!codigo.trim() || !gimnasio_id) return;

    setCargando(true);
    setError(null);
    setUltimoRegistro(null);

    try {
      const { miembro } = await attendanceService.registerCheckIn(codigo.trim(), gimnasio_id, metodo);
      setUltimoRegistro(miembro);
      setCodigo('');
      toast.success(`✓ Acceso concedido: ${miembro.nombre_completo || miembro.nombres || 'Miembro'}`);
      setTimeout(() => setUltimoRegistro(null), 8000);
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message);
      setTimeout(() => setError(null), 6000);
    } finally {
      setCargando(false);
    }
  }, [codigo, gimnasio_id, metodo]);

  // Soporte para lectores de QR que envían Enter automáticamente
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && codigo.trim()) procesarAcceso();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [codigo, procesarAcceso]);

  const nombreMiembro = ultimoRegistro
    ? (ultimoRegistro.nombre_completo || `${ultimoRegistro.nombres || ''} ${ultimoRegistro.apellidos || ''}`.trim())
    : '';

  const diasRestantes = ultimoRegistro?.dias_restantes ?? null;
  const diasColor = diasRestantes === null ? 'text-white/40'
    : diasRestantes <= 5 ? 'text-red-400'
    : diasRestantes <= 15 ? 'text-orange-400'
    : 'text-brand-primario';

  return (
    <div className="min-h-[85vh] flex flex-col items-center justify-center relative overflow-hidden">
      {/* Fondo decorativo */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] bg-brand-primario/4 blur-[140px] rounded-full pointer-events-none" />
      <div className="absolute inset-0 bg-mesh-gradient opacity-50 pointer-events-none" />

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-12 items-start relative z-10 px-4">

        {/* ══ Panel Izquierdo: Entrada ══ */}
        <div className="space-y-8">

          {/* Header */}
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center">
                <QrCode size={24} className="text-brand-primario" />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.5em] text-white/30">Zenith Access Terminal</p>
                <p className="text-[11px] font-bold text-brand-primario/60 font-mono">{horaActual}</p>
              </div>
            </div>
            <h1 className="text-5xl font-black italic uppercase tracking-tighter leading-none text-white">
              SCAN <span className="text-brand-primario">ENTRY</span>
            </h1>
            <p className="text-xs font-bold text-white/30 uppercase tracking-widest mt-3">
              Escanea el QR o ingresa el código del miembro
            </p>
          </div>

          {/* Selector de método */}
          <div className="flex gap-2 p-1 bg-white/[0.03] border border-white/5 rounded-2xl w-fit">
            {METODOS.map(m => (
              <button
                key={m.id}
                onClick={() => setMetodo(m.id)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all',
                  metodo === m.id
                    ? 'bg-brand-primario text-black shadow-[0_4px_15px_rgba(212,255,0,0.3)]'
                    : 'text-white/30 hover:text-white hover:bg-white/5'
                )}
              >
                {m.icon} {m.label}
              </button>
            ))}
          </div>

          {/* Input de código */}
          <form onSubmit={procesarAcceso} className="relative group">
            <input
              autoFocus
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="CÓDIGO QR / ID MIEMBRO..."
              className="w-full h-[72px] bg-white/[0.03] border-2 border-white/5 rounded-[28px] px-8 outline-none focus:border-brand-primario/50 focus:bg-white/[0.05] transition-all text-lg font-black uppercase tracking-widest placeholder:text-white/10"
            />
            <button
              type="submit"
              disabled={cargando || !codigo.trim()}
              className="absolute right-3 top-3 bottom-3 w-[54px] rounded-[20px] bg-brand-primario text-black flex items-center justify-center hover:scale-105 disabled:opacity-40 disabled:scale-100 transition-all shadow-[0_4px_20px_rgba(212,255,0,0.25)]"
            >
              {cargando
                ? <Activity className="animate-spin" size={22} />
                : <ArrowRight size={22} />}
            </button>
          </form>

          {/* Indicadores de estado del sistema */}
          <div className="flex items-center gap-6 pt-2">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
              </span>
              <span className="text-[9px] font-black uppercase tracking-[0.4em] text-white/25">Sensor Activo</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck size={14} className="text-brand-primario" />
              <span className="text-[9px] font-black uppercase tracking-[0.4em] text-white/25">Validación Encriptada</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock size={14} className="text-white/20" />
              <span className="text-[9px] font-black uppercase tracking-[0.4em] text-white/25 font-mono">{metodo.toUpperCase()}</span>
            </div>
          </div>
        </div>

        {/* ══ Panel Derecho: Feedback ══ */}
        <div className="min-h-[400px] flex items-center">
          <AnimatePresence mode="wait">

            {/* Estado: Error / Acceso denegado */}
            {error ? (
              <motion.div
                key="error"
                initial={{ opacity: 0, scale: 0.92, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: -20 }}
                className="w-full"
              >
                <PremiumCard accent="terciario" className="p-10 border-red-500/20 bg-red-500/5">
                  <div className="flex flex-col items-center text-center">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                      className="w-24 h-24 rounded-full bg-red-500/15 border border-red-500/30 flex items-center justify-center mb-8"
                    >
                      <ShieldAlert size={44} className="text-red-500" />
                    </motion.div>
                    <h2 className="text-3xl font-black italic uppercase tracking-tighter text-red-500 mb-3">
                      Acceso Denegado
                    </h2>
                    <p className="text-sm font-bold uppercase tracking-widest text-white/50 max-w-[240px]">{error}</p>
                  </div>
                </PremiumCard>
              </motion.div>

            /* Estado: Éxito / Bienvenida */
            ) : ultimoRegistro ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.92, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: -20 }}
                className="w-full"
              >
                <PremiumCard accent="primario" className="p-8 border-brand-primario/30 overflow-hidden">
                  <div className="flex flex-col items-center text-center">

                    {/* Avatar */}
                    <motion.div
                      initial={{ scale: 0, rotate: -10 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.05 }}
                      className="relative mb-7"
                    >
                      <div className="w-28 h-28 rounded-[36px] overflow-hidden border-4 border-brand-primario shadow-[0_0_50px_rgba(212,255,0,0.35)]">
                        {ultimoRegistro.foto_perfil ? (
                          <img src={ultimoRegistro.foto_perfil} className="w-full h-full object-cover" alt="" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-brand-primario/10 text-4xl font-black italic text-brand-primario">
                            {nombreMiembro[0] || '?'}
                          </div>
                        )}
                      </div>
                      <div className="absolute -bottom-2 -right-2 w-9 h-9 rounded-2xl bg-brand-primario text-black flex items-center justify-center border-4 border-[#0a0a0a] shadow-xl">
                        <ShieldCheck size={18} />
                      </div>
                    </motion.div>

                    {/* Nombre */}
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                      <p className="text-[9px] font-black uppercase tracking-[0.5em] text-brand-primario/60 mb-1">Bienvenido</p>
                      <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white leading-none mb-6">
                        {nombreMiembro}
                      </h2>
                    </motion.div>

                    {/* Stats Grid — todos con datos reales */}
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 }}
                      className="grid grid-cols-2 gap-3 w-full"
                    >
                      {/* Plan */}
                      <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.06] text-left">
                        <div className="flex items-center gap-1.5 mb-1">
                          <Star size={10} className="text-brand-primario" />
                          <p className="text-[8px] font-black uppercase tracking-widest text-white/20">Membresía</p>
                        </div>
                        <p className="text-xs font-black text-brand-terciario uppercase truncate">
                          {ultimoRegistro.nombre_plan || 'Sin plan activo'}
                        </p>
                      </div>

                      {/* Días restantes */}
                      <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.06] text-left">
                        <div className="flex items-center gap-1.5 mb-1">
                          <Clock size={10} className="text-brand-primario" />
                          <p className="text-[8px] font-black uppercase tracking-widest text-white/20">Vence en</p>
                        </div>
                        <p className={cn('text-xs font-black uppercase', diasColor)}>
                          {diasRestantes === null
                            ? 'Sin datos'
                            : diasRestantes <= 0
                              ? '⚠ Vencido'
                              : `${diasRestantes} días`}
                        </p>
                      </div>

                      {/* Visitas este mes */}
                      <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.06] text-left">
                        <div className="flex items-center gap-1.5 mb-1">
                          <Calendar size={10} className="text-brand-primario" />
                          <p className="text-[8px] font-black uppercase tracking-widest text-white/20">Este mes</p>
                        </div>
                        <p className="text-xl font-black italic text-white">
                          {ultimoRegistro.visitas_mes ?? 1}
                          <span className="text-[9px] font-bold text-white/30 ml-1">vis.</span>
                        </p>
                      </div>

                      {/* Total visitas */}
                      <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.06] text-left">
                        <div className="flex items-center gap-1.5 mb-1">
                          <TrendingUp size={10} className="text-brand-primario" />
                          <p className="text-[8px] font-black uppercase tracking-widest text-white/20">Total visitas</p>
                        </div>
                        <p className="text-xl font-black italic text-brand-primario">
                          {ultimoRegistro.total_visitas ?? 1}
                        </p>
                      </div>
                    </motion.div>

                    {/* Barra de progreso de membresía */}
                    {diasRestantes !== null && diasRestantes > 0 && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.25 }}
                        className="w-full mt-4"
                      >
                        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(100, Math.max(2, (diasRestantes / 30) * 100))}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
                            className={cn(
                              'h-full rounded-full',
                              diasRestantes <= 5
                                ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'
                                : 'bg-brand-primario shadow-[0_0_8px_rgba(212,255,0,0.4)]'
                            )}
                          />
                        </div>
                      </motion.div>
                    )}
                  </div>
                </PremiumCard>
              </motion.div>

            /* Estado: En espera */
            ) : (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="w-full h-full flex items-center justify-center"
              >
                <div className="text-center space-y-5">
                  <motion.div
                    animate={{ scale: [1, 1.04, 1], opacity: [0.06, 0.1, 0.06] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <Zap size={90} className="mx-auto text-brand-primario" />
                  </motion.div>
                  <p className="text-sm font-black uppercase tracking-[0.5em] text-white/20">Esperando escaneo...</p>
                  <p className="text-[10px] font-bold text-white/10 uppercase tracking-widest">
                    El sistema validará membresía en tiempo real
                  </p>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
