'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar, Search, Plus, Trash2,
  Clock, User, LogIn, LogOut, Activity,
  Users, TrendingUp, Timer, CheckCircle2,
  XCircle, ChevronDown, Download, RefreshCw
} from 'lucide-react';
import { attendanceService } from '@/modules/attendance/services/attendanceService';
import { memberService } from '@/modules/memberships/services/memberService';
import { useAuthStore } from '@/store/useAuthStore';
import { PremiumCard } from '@/components/shared/PremiumCard';
import GlassCard from '@/components/shared/GlassCard';
import { toast } from 'sonner';
import { format, formatDuration, intervalToDuration } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { SEO } from '@/components/shared/SEO';
import { useConfirm } from '@/components/shared/ConfirmDialog';

const METODO_LABELS: Record<string, string> = {
  qr: 'QR',
  biometrico: 'Biométrico',
  finger: 'Huella',
  face: 'Facial',
  nfc: 'NFC',
  pin: 'PIN',
  manual: 'Manual',
};

function duracionFormato(entrada: string, salida?: string | null) {
  if (!salida) return null;
  const mins = Math.round((new Date(salida).getTime() - new Date(entrada).getTime()) / 60000);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m > 0 ? `${m}m` : ''}`;
}

export default function PaginaGestionAsistencia() {
  const { perfil } = useAuthStore();
  const gimnasio_id = perfil?.gimnasio_id;

  const [logs, setLogs]           = useState<any[]>([]);
  const [miembros, setMiembros]   = useState<any[]>([]);
  const [cargando, setCargando]   = useState(true);
  const [stats, setStats]         = useState({ total: 0, activos: 0, promedio: 0, metodos: {} as Record<string,number> });
  const [filtros, setFiltros]     = useState({
    fecha: format(new Date(), 'yyyy-MM-dd'),
    busqueda: ''
  });
  const [modalManual, setModalManual]   = useState(false);
  const [selMiembro, setSelMiembro]     = useState('');
  const [accionId, setAccionId]         = useState<string | null>(null);
  const [busquedaModal, setBusquedaModal] = useState('');
  const { confirm, dialog } = useConfirm();

  useEffect(() => {
    if (gimnasio_id) cargarDatos();
  }, [gimnasio_id, filtros.fecha]);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [logsData, miembrosData] = await Promise.all([
        attendanceService.getAllLogs(gimnasio_id!, { date: filtros.fecha }),
        memberService.getAll(gimnasio_id!, { por_pagina: 200 })
      ]);
      setLogs(logsData);
      setMiembros(miembrosData.data);

      // Calcular stats locales
      const activos  = logsData.filter((l: any) => !l.salida).length;
      const conSalida = logsData.filter((l: any) => l.salida);
      const promedio = conSalida.length > 0
        ? Math.round(conSalida.reduce((acc: number, l: any) =>
            acc + (new Date(l.salida).getTime() - new Date(l.entrada).getTime()) / 60000, 0
          ) / conSalida.length)
        : 0;
      const metodos = logsData.reduce((acc: any, l: any) => {
        acc[l.metodo || 'manual'] = (acc[l.metodo || 'manual'] || 0) + 1;
        return acc;
      }, {} as Record<string,number>);
      setStats({ total: logsData.length, activos, promedio, metodos });
    } catch {
      toast.error('Error al cargar asistencias');
    } finally {
      setCargando(false);
    }
  };

  const handleManualCheckIn = async () => {
    if (!selMiembro) return;
    const miembro = miembros.find(m => m.id === selMiembro);
    if (!miembro?.codigo_miembro) {
      toast.error('El miembro no tiene código QR asignado');
      return;
    }
    setAccionId('modal');
    try {
      await attendanceService.registerCheckIn(miembro.codigo_miembro, gimnasio_id!, 'manual');
      toast.success(`Entrada registrada — ${miembro.nombre_completo}`);
      setModalManual(false);
      setSelMiembro('');
      setBusquedaModal('');
      cargarDatos();
    } catch (e: any) {
      toast.error(e?.message || 'Error al registrar');
    } finally {
      setAccionId(null);
    }
  };

  const handleCheckOut = async (id: string) => {
    setAccionId(id);
    try {
      await attendanceService.updateAttendance(id, { salida: new Date().toISOString() });
      toast.success('Salida registrada ✓');
      cargarDatos();
    } catch {
      toast.error('Error al registrar salida');
    } finally {
      setAccionId(null);
    }
  };

  const eliminar = async (id: string) => {
    const ok = await confirm({
      title: 'Eliminar Registro',
      message: 'Se eliminará permanentemente este registro de asistencia. Esta acción no se puede deshacer.',
      confirmLabel: 'Eliminar',
      variant: 'danger',
    });
    if (!ok) return;
    setAccionId(id);
    try {
      await attendanceService.deleteAttendance(id);
      toast.success('Registro eliminado');
      cargarDatos();
    } catch {
      toast.error('Error al eliminar');
    } finally {
      setAccionId(null);
    }
  };

  const logsFiltrados = useMemo(() => {
    if (!filtros.busqueda.trim()) return logs;
    const q = filtros.busqueda.toLowerCase();
    return logs.filter(l => {
      const nombre = (l.miembro?.nombre_completo || '').toLowerCase();
      const codigo = (l.miembro?.codigo_miembro || '').toLowerCase();
      return nombre.includes(q) || codigo.includes(q);
    });
  }, [logs, filtros.busqueda]);

  const KPI = ({ label, value, sub, icon, color = 'text-brand-primario', border = 'border-brand-primario/10' }: any) => (
    <GlassCard className={cn('p-5 flex items-center gap-5 border', border)}>
      <div className={cn('w-12 h-12 rounded-2xl flex items-center justify-center shrink-0', `bg-white/5`)}>
        <span className={color}>{icon}</span>
      </div>
      <div className="min-w-0">
        <p className="text-[9px] font-black uppercase tracking-widest text-white/30 mb-0.5">{label}</p>
        <p className={cn('text-2xl font-black italic leading-none', color)}>{value}</p>
        {sub && <p className="text-[9px] font-bold text-white/20 mt-1 uppercase tracking-wider">{sub}</p>}
      </div>
    </GlassCard>
  );

  return (
    <div className="space-y-8 pb-24">
      {dialog}
      <SEO title="Gestión de Asistencia | GymCRM" description="Control y auditoría de registros de acceso" />

      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-[9px] font-black uppercase tracking-[0.5em] text-brand-primario/50 mb-2">Control de acceso</p>
          <h1 className="text-5xl font-black italic uppercase tracking-tighter leading-none text-white">
            Gestión <span className="text-brand-primario">Asistencia</span>
          </h1>
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/30 mt-2">
            Auditoría y registro manual de accesos — {format(new Date(filtros.fecha + 'T12:00:00'), "EEEE d 'de' MMMM", { locale: es })}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={cargarDatos}
            className="w-11 h-11 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 hover:text-brand-primario hover:border-brand-primario/20 transition-all"
          >
            <RefreshCw size={18} className={cargando ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={() => setModalManual(true)}
            className="h-11 px-6 rounded-2xl bg-brand-primario text-black text-[10px] font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all flex items-center gap-2.5 shadow-[0_8px_25px_rgba(212,255,0,0.2)]"
          >
            <Plus size={16} /> Registrar Entrada
          </button>
        </div>
      </div>

      {/* ── KPIs ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPI
          label="Visitas hoy"
          value={stats.total}
          sub="Registros del día"
          icon={<Users size={22} />}
          color="text-brand-primario"
          border="border-brand-primario/10"
        />
        <KPI
          label="Activos ahora"
          value={stats.activos}
          sub="Sin salida marcada"
          icon={<Activity size={22} className="animate-pulse" />}
          color="text-brand-terciario"
          border="border-brand-terciario/10"
        />
        <KPI
          label="Permanencia media"
          value={stats.promedio > 0 ? `${stats.promedio}m` : '--'}
          sub="Promedio por visita"
          icon={<Timer size={22} />}
          color="text-orange-400"
          border="border-orange-400/10"
        />
        <KPI
          label="Método principal"
          value={Object.entries(stats.metodos).sort((a, b) => b[1] - a[1])[0]?.[0]
            ? METODO_LABELS[Object.entries(stats.metodos).sort((a, b) => b[1] - a[1])[0][0]] || 'Manual'
            : '--'}
          sub="Acceso más usado"
          icon={<TrendingUp size={22} />}
          color="text-purple-400"
          border="border-purple-400/10"
        />
      </div>

      {/* ── Filtros ── */}
      <GlassCard className="p-4 border-white/5">
        <div className="flex flex-wrap items-center gap-4">
          {/* Fecha */}
          <div className="flex items-center gap-3 bg-white/[0.03] border border-white/10 rounded-2xl px-4 py-2.5 hover:border-brand-primario/30 transition-all">
            <Calendar size={16} className="text-brand-primario shrink-0" />
            <input
              type="date"
              value={filtros.fecha}
              onChange={e => setFiltros({ ...filtros, fecha: e.target.value })}
              className="bg-transparent border-none outline-none text-xs font-black uppercase text-white/80 cursor-pointer"
            />
          </div>

          {/* Búsqueda */}
          <div className="flex-1 min-w-[200px] relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 pointer-events-none" size={16} />
            <input
              type="text"
              placeholder="Buscar por nombre o código GYM-..."
              value={filtros.busqueda}
              onChange={e => setFiltros({ ...filtros, busqueda: e.target.value })}
              className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-11 pr-4 py-2.5 text-xs font-bold uppercase outline-none focus:border-brand-primario/30 transition-all placeholder:text-white/15"
            />
          </div>

          <span className="text-[9px] font-black uppercase tracking-widest text-white/20 whitespace-nowrap">
            {logsFiltrados.length} registros
          </span>
        </div>
      </GlassCard>

      {/* ── Tabla principal ── */}
      <GlassCard className="overflow-hidden border-white/5">
        {cargando ? (
          <div className="p-20 flex flex-col items-center justify-center gap-4">
            <div className="w-12 h-12 rounded-full border-4 border-white/5 border-t-brand-primario animate-spin" />
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20">Cargando registros...</p>
          </div>
        ) : logsFiltrados.length === 0 ? (
          <div className="p-20 flex flex-col items-center justify-center gap-4 text-center">
            <div className="w-20 h-20 rounded-3xl bg-white/[0.03] border border-white/5 flex items-center justify-center">
              <Clock size={36} className="text-white/10" />
            </div>
            <div>
              <p className="text-lg font-black italic uppercase tracking-tighter text-white/30">Sin registros</p>
              <p className="text-[10px] font-bold text-white/15 uppercase tracking-widest mt-1">
                {filtros.busqueda ? 'No hay coincidencias con la búsqueda' : 'No hay asistencias para esta fecha'}
              </p>
            </div>
            <button
              onClick={() => setModalManual(true)}
              className="mt-2 px-6 py-2.5 rounded-xl bg-brand-primario/10 border border-brand-primario/20 text-brand-primario text-[10px] font-black uppercase tracking-widest hover:bg-brand-primario hover:text-black transition-all flex items-center gap-2"
            >
              <Plus size={14} /> Registrar entrada manual
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.04] bg-white/[0.01]">
                  {['Miembro', 'Entrada', 'Salida', 'Duración', 'Método', 'Estado', ''].map(h => (
                    <th key={h} className={cn(
                      'p-5 text-[8px] font-black uppercase tracking-[0.2em] text-white/20',
                      h === '' && 'text-right'
                    )}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {logsFiltrados.map((log, i) => {
                    const esSalida  = !!log.salida;
                    const isActivo  = accionId === log.id;
                    const duracion  = duracionFormato(log.entrada, log.salida);
                    const nombre    = log.miembro?.nombre_completo || 'Sin nombre';
                    const codigo    = log.miembro?.codigo_miembro || log.miembro?.codigo_qr || '--';
                    const foto      = log.miembro?.foto_perfil;
                    const inicial   = nombre[0]?.toUpperCase() || '?';

                    return (
                      <motion.tr
                        key={log.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className={cn(
                          'group border-b border-white/[0.03] transition-all duration-200',
                          esSalida ? 'hover:bg-white/[0.01]' : 'hover:bg-brand-primario/[0.03]'
                        )}
                      >
                        {/* Miembro */}
                        <td className="p-5">
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              'w-10 h-10 rounded-xl border overflow-hidden flex items-center justify-center shrink-0 text-sm font-black italic',
                              esSalida
                                ? 'bg-white/[0.03] border-white/5 text-white/20'
                                : 'bg-brand-primario/10 border-brand-primario/20 text-brand-primario'
                            )}>
                              {foto
                                ? <img src={foto} className="w-full h-full object-cover" alt="" />
                                : inicial}
                            </div>
                            <div>
                              <p className={cn(
                                'text-xs font-black uppercase tracking-tight leading-none mb-1',
                                esSalida ? 'text-white/50' : 'text-white group-hover:text-brand-primario transition-colors'
                              )}>
                                {nombre}
                              </p>
                              <p className="text-[9px] font-mono text-white/20">{codigo}</p>
                            </div>
                          </div>
                        </td>

                        {/* Entrada */}
                        <td className="p-5">
                          <div className="flex items-center gap-2">
                            <LogIn size={13} className="text-brand-primario shrink-0" />
                            <div>
                              <p className="text-[11px] font-black text-white/80">
                                {format(new Date(log.entrada), 'hh:mm aa')}
                              </p>
                              <p className="text-[9px] font-bold text-white/20 uppercase">
                                {format(new Date(log.entrada), 'dd MMM', { locale: es })}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Salida */}
                        <td className="p-5">
                          {esSalida ? (
                            <div className="flex items-center gap-2">
                              <LogOut size={13} className="text-white/30 shrink-0" />
                              <p className="text-[11px] font-black text-white/40">
                                {format(new Date(log.salida), 'hh:mm aa')}
                              </p>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleCheckOut(log.id)}
                              disabled={!!accionId}
                              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-brand-terciario/10 border border-brand-terciario/20 text-brand-terciario text-[9px] font-black uppercase tracking-widest hover:bg-brand-terciario hover:text-black transition-all disabled:opacity-40 whitespace-nowrap"
                            >
                              {isActivo
                                ? <span className="w-3 h-3 rounded-full border-2 border-current border-t-transparent animate-spin" />
                                : <LogOut size={12} />}
                              Marcar salida
                            </button>
                          )}
                        </td>

                        {/* Duración */}
                        <td className="p-5">
                          <p className="text-[10px] font-black italic text-white/30">
                            {duracion || (esSalida ? '--' : (
                              <span className="text-brand-primario/60 animate-pulse">En curso</span>
                            ))}
                          </p>
                        </td>

                        {/* Método */}
                        <td className="p-5">
                          <span className={cn(
                            'px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest border',
                            log.metodo === 'qr'
                              ? 'bg-brand-primario/10 text-brand-primario border-brand-primario/20'
                              : (log.metodo === 'finger' || log.metodo === 'face' || log.metodo === 'biometrico')
                              ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                              : 'bg-white/5 text-white/30 border-white/10'
                          )}>
                            {METODO_LABELS[log.metodo] || log.metodo || 'Manual'}
                          </span>
                        </td>

                        {/* Estado */}
                        <td className="p-5">
                          <div className={cn(
                            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest border',
                            esSalida
                              ? 'bg-white/5 text-white/20 border-white/5'
                              : 'bg-brand-primario/10 text-brand-primario border-brand-primario/20'
                          )}>
                            <span className={cn(
                              'w-1.5 h-1.5 rounded-full',
                              esSalida ? 'bg-white/20' : 'bg-brand-primario animate-pulse'
                            )} />
                            {esSalida ? 'Completado' : 'Presente'}
                          </div>
                        </td>

                        {/* Acciones */}
                        <td className="p-5 text-right">
                          <button
                            onClick={() => eliminar(log.id)}
                            disabled={!!accionId}
                            className="w-8 h-8 rounded-xl flex items-center justify-center text-white/15 hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-40"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {/* ── Modal Entrada Manual ── */}
      <AnimatePresence>
        {modalManual && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setModalManual(false); setBusquedaModal(''); }}
              className="absolute inset-0 bg-black/80 backdrop-blur-xl"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-md relative z-10"
            >
              <PremiumCard accent="primario" className="p-8">
                <div className="flex justify-between items-center mb-8">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-[0.4em] text-brand-primario/50 mb-1">Terminal</p>
                    <h3 className="text-2xl font-black italic uppercase tracking-tighter">
                      Entrada <span className="text-brand-primario">Manual</span>
                    </h3>
                  </div>
                  <button
                    onClick={() => { setModalManual(false); setBusquedaModal(''); }}
                    className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center text-white/30 hover:text-white transition-colors"
                  >
                    <XCircle size={20} />
                  </button>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 block mb-3">
                      Seleccionar miembro
                    </label>
                    <div className="space-y-2">
                      {/* Buscador */}
                      <div className="relative">
                        <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 pointer-events-none" />
                        <input
                          type="text"
                          placeholder="Buscar miembro..."
                          value={busquedaModal}
                          onChange={e => setBusquedaModal(e.target.value)}
                          className="w-full bg-white/[0.04] border border-white/10 rounded-2xl pl-10 pr-4 py-3 text-sm font-bold outline-none focus:border-brand-primario/40 transition-all placeholder:text-white/20"
                        />
                      </div>
                      {/* Lista filtrada */}
                      <div className="max-h-48 overflow-y-auto rounded-2xl border border-white/[0.08] divide-y divide-white/[0.04] scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                        {miembros
                          .filter(m => m.estado === 'activo')
                          .filter(m => {
                            const q = busquedaModal.toLowerCase();
                            return !q
                              || (m.nombre_completo || '').toLowerCase().includes(q)
                              || (m.codigo_miembro || '').toLowerCase().includes(q);
                          })
                          .map(m => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => { setSelMiembro(m.id); setBusquedaModal(''); }}
                              className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all hover:bg-brand-primario/5 ${selMiembro === m.id ? 'bg-brand-primario/10 border-l-2 border-brand-primario' : ''}`}
                            >
                              <div className="w-8 h-8 rounded-xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center text-brand-primario text-xs font-black shrink-0">
                                {(m.nombre_completo || '?')[0].toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-black uppercase truncate text-white">{m.nombre_completo}</p>
                                <p className="text-[9px] font-mono text-brand-primario/50">{m.codigo_miembro || 'Sin código'}</p>
                              </div>
                              {selMiembro === m.id && (
                                <CheckCircle2 size={14} className="text-brand-primario ml-auto shrink-0" />
                              )}
                            </button>
                          ))}
                        {miembros.filter(m => m.estado === 'activo').filter(m => {
                          const q = busquedaModal.toLowerCase();
                          return !q || (m.nombre_completo || '').toLowerCase().includes(q) || (m.codigo_miembro || '').toLowerCase().includes(q);
                        }).length === 0 && (
                          <div className="py-6 text-center text-[10px] text-white/20 uppercase tracking-widest">Sin resultados</div>
                        )}
                      </div>
                      {/* Preview del seleccionado */}
                      {selMiembro && (() => {
                        const m = miembros.find(x => x.id === selMiembro);
                        return m ? (
                          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-brand-primario/10 border border-brand-primario/20">
                            <CheckCircle2 size={14} className="text-brand-primario shrink-0" />
                            <span className="text-xs font-black text-brand-primario uppercase truncate">{m.nombre_completo}</span>
                            <span className="text-[9px] font-mono text-brand-primario/50 ml-auto shrink-0">{m.codigo_miembro}</span>
                          </div>
                        ) : null;
                      })()}
                    </div>
                  </div>

                  <button
                    onClick={handleManualCheckIn}
                    disabled={!selMiembro || accionId === 'modal'}
                    className="w-full h-14 rounded-2xl bg-brand-primario text-black font-black uppercase tracking-[0.2em] text-xs hover:scale-[1.02] active:scale-95 transition-all shadow-[0_0_30px_rgba(212,255,0,0.25)] disabled:opacity-40 disabled:scale-100 disabled:grayscale flex items-center justify-center gap-3"
                  >
                    {accionId === 'modal' ? (
                      <span className="w-5 h-5 rounded-full border-3 border-black/30 border-t-black animate-spin" />
                    ) : (
                      <><CheckCircle2 size={18} /> Confirmar Ingreso</>
                    )}
                  </button>
                </div>
              </PremiumCard>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
