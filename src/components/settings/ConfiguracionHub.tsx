'use client';
// ConfiguracionHub — includes SuperAdmin gym creation panel

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings,
  Building2,
  MapPin,
  Shield,
  Bell,
  Save,
  CreditCard,
  Palette,
  Zap,
  Lock,
  AlertCircle,
  Trash2,
  Plus,
  FileText,
  Plug,
  MoreVertical,
  Globe,
  CheckCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useAuthStore } from '@/store/useAuthStore';
import { PremiumCard } from '@/components/shared/PremiumCard';
import { SEO } from '@/components/shared/SEO';
import { cn, formatearMoneda } from '@/lib/utils';
import { toast } from 'sonner';
import { settingsService } from '@/modules/settings/services/settingsService';
import { planService } from '@/modules/membership_plans/services/planService';
import {
  CONFIG_DEFAULT,
  EVENTOS_NOTIFICACION_DEFAULT,
  INTEGRACIONES_META,
  type GymConfiguracion,
  type IntegracionId,
  type SedeConfig,
} from '@/modules/settings/types';
import { ModalIntegracion } from '@/components/settings/ModalIntegracion';

const SECCIONES = [
  { id: 'general', label: 'Ecosistema Gym', icon: Building2 },
  { id: 'sucursales', label: 'Sedes y HQ', icon: MapPin },
  { id: 'planes', label: 'Planes', icon: CreditCard },
  { id: 'seguridad', label: 'Roles y Acceso', icon: Shield },
  { id: 'pagos', label: 'Facturación & IVA', icon: CreditCard },
  { id: 'notificaciones', label: 'Alertas & SMS', icon: Bell },
  { id: 'integraciones', label: 'Integraciones', icon: Plug },
  { id: 'apariencia', label: 'Branding Elite', icon: Palette },
  { id: 'crear_gimnasio', label: 'Crear Gimnasio', icon: Globe },
] as const;

type SeccionId = (typeof SECCIONES)[number]['id'];

const ROL_LABEL: Record<string, string> = {
  super_admin: 'Super Admin',
  admin: 'Administrador',
  entrenador: 'Entrenador',
  recepcionista: 'Recepcionista',
  miembro: 'Miembro',
};

const ROL_COLOR: Record<string, string> = {
  super_admin: 'text-brand-cuaternario',
  admin: 'text-brand-primario',
  entrenador: 'text-brand-terciario',
  recepcionista: 'text-info',
  miembro: 'text-white/40',
};

const COLORES_PRESET = ['#E8FF00', '#FF4D00', '#00FFC2', '#a855f7', '#3b82f6', '#f59e0b'];

export function ConfiguracionHub() {
  const { perfil } = useAuthStore();
  const gimnasio_id = perfil?.gimnasio_id ?? '';
  const queryClient = useQueryClient();
  const [seccion, setSeccion] = useState<SeccionId>('general');
  const [guardando, setGuardando] = useState(false);
  const [modalInteg, setModalInteg] = useState<IntegracionId | null>(null);

  const [nombre, setNombre] = useState('');
  const [nit, setNit] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [zonaHoraria, setZonaHoraria] = useState('America/Bogota');
  const [capacidad, setCapacidad] = useState(100);
  const [colorMarca, setColorMarca] = useState('#E8FF00');
  const [config, setConfig] = useState<GymConfiguracion>(CONFIG_DEFAULT);

  const { data: gymBundle, isLoading } = useQuery({
    queryKey: ['gym-config', gimnasio_id],
    queryFn: () => settingsService.getGym(gimnasio_id),
    enabled: !!gimnasio_id,
  });

  const { data: roleCounts = {} } = useQuery({
    queryKey: ['role-counts', gimnasio_id],
    queryFn: () => settingsService.getRoleCounts(gimnasio_id),
    enabled: !!gimnasio_id,
  });

  const { data: planes = [] } = useQuery({
    queryKey: ['planes-config', gimnasio_id],
    queryFn: () => planService.getAllByGym(gimnasio_id),
    enabled: !!gimnasio_id && seccion === 'planes',
  });

  useEffect(() => {
    if (!gymBundle) return;
    setNombre(gymBundle.nombre);
    setEmail(gymBundle.email ?? '');
    setTelefono(gymBundle.telefono ?? '');
    setDireccion(gymBundle.direccion ?? '');
    setCiudad(gymBundle.ciudad ?? '');
    setZonaHoraria(gymBundle.zona_horaria);
    setCapacidad(gymBundle.capacidad_maxima);
    setColorMarca(gymBundle.color_marca);
    setConfig(gymBundle.config);
    setNit(gymBundle.config.nit ?? '');
  }, [gymBundle]);

  async function consolidarCambios() {
    if (!gimnasio_id) return;
    setGuardando(true);
    try {
      await settingsService.updateGym(gimnasio_id, {
        nombre,
        email,
        telefono,
        direccion,
        ciudad,
        zona_horaria: zonaHoraria,
        capacidad_maxima: capacidad,
        color_marca: colorMarca,
      });
      const saved = await settingsService.updateConfig(gimnasio_id, { ...config, nit });
      setConfig(saved);
      await queryClient.invalidateQueries({ queryKey: ['gym-config'] });
      toast.success('CONFIGURACIÓN SINCRONIZADA', {
        className: 'bg-brand-primario text-black border-none font-black tracking-widest uppercase',
      });
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Error al guardar en BD');
    } finally {
      setGuardando(false);
    }
  }

  function patchConfig(partial: Partial<GymConfiguracion>) {
    setConfig((c) => {
      const next = { ...c, ...partial };
      if (partial.horarios) next.horarios = { ...c.horarios, ...partial.horarios };
      if (partial.fiscal) next.fiscal = { ...c.fiscal, ...partial.fiscal };
      if (partial.notificaciones)
        next.notificaciones = { ...c.notificaciones, ...partial.notificaciones };
      if (partial.eventos) next.eventos = { ...c.eventos, ...partial.eventos };
      if (partial.integraciones) next.integraciones = { ...c.integraciones, ...partial.integraciones };
      if (partial.sedes) next.sedes = partial.sedes;
      return next;
    });
  }

  async function guardarIntegracion(id: IntegracionId, data: import('@/modules/settings/types').IntegracionConfig) {
    if (!gimnasio_id) return;
    try {
      const saved = await settingsService.setIntegracion(gimnasio_id, id, data);
      setConfig(saved);
      await queryClient.invalidateQueries({ queryKey: ['gym-config'] });
      toast.success(`${INTEGRACIONES_META.find((m) => m.id === id)?.nombre} actualizada`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar');
    }
  }

  if (!gimnasio_id) {
    return (
      <p className="text-white/40 text-center py-20 uppercase text-[10px] font-black">
        Sin gimnasio asignado al perfil
      </p>
    );
  }

  return (
    <div className="space-y-12">
      <SEO title="Configuración Elite — Admin HQ" description="Gobernanza global del sistema" />

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20">
              <Settings size={24} className="text-brand-primario" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">Global Governance</p>
              <h2 className="text-xs font-bold text-brand-primario/60 uppercase tracking-widest">System Control Unit</h2>
            </div>
          </div>
          <h1 className="text-7xl lg:text-8xl font-black italic uppercase tracking-tighter leading-[0.8] text-white">
            CONFIG <span className="text-brand-primario">HUB</span>
          </h1>
        </motion.div>

        <button
          type="button"
          onClick={consolidarCambios}
          disabled={guardando || isLoading}
          className="btn-zenith px-10 h-16 bg-brand-primario text-black shadow-[0_0_30px_rgba(193,244,41,0.2)] disabled:opacity-40 flex items-center gap-2"
        >
          {guardando ? <RefreshIcon /> : <Save size={20} />}
          CONSOLIDAR CAMBIOS
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-3 space-y-4">
          <PremiumCard className="p-4" accent="primario">
            <div className="flex flex-col gap-2">
              {SECCIONES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSeccion(item.id)}
                  className={cn(
                    'flex items-center gap-4 px-6 py-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all group',
                    seccion === item.id
                      ? 'bg-brand-primario text-black shadow-xl'
                      : 'text-white/30 hover:bg-white/5 hover:text-white'
                  )}
                >
                  <item.icon size={18} className={cn(seccion === item.id && 'scale-110')} />
                  {item.label}
                </button>
              ))}
            </div>
          </PremiumCard>

          <PremiumCard className="p-6 bg-brand-primario/5 border-brand-primario/20" hover={false}>
            <div className="flex items-center gap-3 mb-3">
              <Zap size={16} className="text-brand-primario" />
              <span className="text-[10px] font-black uppercase tracking-widest text-brand-primario">Soporte VIP</span>
            </div>
            <p className="text-[10px] font-bold text-white/40 leading-relaxed">
              Los cambios se guardan en <span className="text-white/60">gimnasios</span> y{' '}
              <span className="text-white/60">configuracion</span> JSONB.
            </p>
          </PremiumCard>
        </div>

        <div className="lg:col-span-9 space-y-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={seccion}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <PremiumCard className="p-10" accent="primario">
                {isLoading ? (
                  <p className="text-center py-16 text-[10px] font-black uppercase text-white/30">
                    Cargando desde Supabase...
                  </p>
                ) : (
                  <>
                    {seccion === 'general' && (
                      <SeccionGeneral
                        nombre={nombre}
                        setNombre={setNombre}
                        nit={nit}
                        setNit={setNit}
                        email={email}
                        setEmail={setEmail}
                        telefono={telefono}
                        setTelefono={setTelefono}
                        direccion={direccion}
                        setDireccion={setDireccion}
                        ciudad={ciudad}
                        setCiudad={setCiudad}
                        capacidad={capacidad}
                        setCapacidad={setCapacidad}
                        horarios={config.horarios!}
                        onHorarios={(h) => patchConfig({ horarios: h })}
                      />
                    )}
                    {seccion === 'sucursales' && (
                      <SeccionSedes sedes={config.sedes ?? []} onSedes={(sedes) => patchConfig({ sedes })} />
                    )}
                    {seccion === 'planes' && <SeccionPlanes planes={planes} />}
                    {seccion === 'seguridad' && <SeccionSeguridad roleCounts={roleCounts} />}
                    {seccion === 'pagos' && (
                      <SeccionPagos fiscal={config.fiscal!} onFiscal={(fiscal) => patchConfig({ fiscal })} />
                    )}
                    {seccion === 'notificaciones' && (
                      <SeccionNotificaciones
                        prefs={config.notificaciones!}
                        eventos={config.eventos ?? {}}
                        onPrefs={(notificaciones) => patchConfig({ notificaciones })}
                        onEventos={(eventos) => patchConfig({ eventos })}
                      />
                    )}
                    {seccion === 'integraciones' && (
                      <SeccionIntegraciones
                        integraciones={config.integraciones ?? {}}
                        onAbrir={(id) => setModalInteg(id)}
                        onToggle={async (id, conectado) => {
                          await guardarIntegracion(id, {
                            ...(config.integraciones?.[id] ?? { conectado: false }),
                            conectado,
                          });
                        }}
                      />
                    )}
                    {seccion === 'apariencia' && (
                      <SeccionApariencia color={colorMarca} onColor={setColorMarca} />
                    )}
                    {seccion === 'crear_gimnasio' && perfil?.rol === 'super_admin' && (
                      <SeccionCrearGimnasio />
                    )}
                    {seccion === 'crear_gimnasio' && perfil?.rol !== 'super_admin' && (
                      <div className="flex flex-col items-center justify-center py-20 gap-4">
                        <Lock size={32} className="text-white/20" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-white/20 text-center">
                          Solo el Super Admin puede crear gimnasios
                        </p>
                      </div>
                    )}
                  </>
                )}
              </PremiumCard>
            </motion.div>
          </AnimatePresence>

          <PremiumCard className="p-10 border-red-500/20 bg-red-500/5" accent="terciario">
            <div className="flex flex-col md:flex-row items-center justify-between gap-8">
              <div>
                <div className="flex items-center gap-3 text-red-500 mb-2">
                  <AlertCircle size={20} />
                  <h3 className="text-xl font-black italic uppercase tracking-tighter">Zona de Restricción Máxima</h3>
                </div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/20">
                  Acciones críticas del ecosistema
                </p>
              </div>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={async () => {
                    const { crearClienteSupabase } = await import('@/lib/supabase/cliente');
                    const { notificationService } = await import(
                      '@/modules/notifications/services/notificationService'
                    );
                    const supabase = crearClienteSupabase();
                    const { data } = await supabase.auth.getUser();
                    if (!data.user) return;
                    const n = await notificationService.deleteAllRead(data.user.id);
                    toast.success(`${n} notificaciones leídas eliminadas`);
                  }}
                  className="px-8 h-14 rounded-2xl bg-white/5 border border-white/5 text-[10px] font-black uppercase tracking-widest text-white/40 hover:bg-red-500 hover:text-white transition-all"
                >
                  Borrar Historial
                </button>
              </div>
            </div>
          </PremiumCard>
        </div>
      </div>

      <ModalIntegracion
        abierto={!!modalInteg}
        integracionId={modalInteg}
        valor={modalInteg ? config.integraciones?.[modalInteg] : undefined}
        onCerrar={() => setModalInteg(null)}
        onGuardar={guardarIntegracion}
      />
    </div>
  );
}

function RefreshIcon() {
  return <Zap className="animate-spin" size={20} />;
}

function inputClass() {
  return 'w-full h-16 pl-16 pr-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 transition-all text-sm font-bold text-white';
}

function SeccionGeneral(props: {
  nombre: string;
  setNombre: (v: string) => void;
  nit: string;
  setNit: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  telefono: string;
  setTelefono: (v: string) => void;
  direccion: string;
  setDireccion: (v: string) => void;
  ciudad: string;
  setCiudad: (v: string) => void;
  capacidad: number;
  setCapacidad: (v: number) => void;
  horarios: NonNullable<GymConfiguracion['horarios']>;
  onHorarios: (h: NonNullable<GymConfiguracion['horarios']>) => void;
}) {
  return (
    <div className="space-y-12">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">
            Identidad Corporativa
          </label>
          <div className="relative group">
            <Building2 className="absolute left-6 top-1/2 -translate-y-1/2 text-white/10 group-focus-within:text-brand-primario transition-colors" size={20} />
            <input className={inputClass()} value={props.nombre} onChange={(e) => props.setNombre(e.target.value)} />
          </div>
        </div>
        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">Documento Legal / NIT</label>
          <div className="relative group">
            <FileText className="absolute left-6 top-1/2 -translate-y-1/2 text-white/10 group-focus-within:text-brand-primario transition-colors" size={20} />
            <input className={inputClass()} value={props.nit} onChange={(e) => props.setNit(e.target.value)} />
          </div>
        </div>
        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">Soporte Técnico Email</label>
          <input className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-sm font-bold text-white" value={props.email} onChange={(e) => props.setEmail(e.target.value)} />
        </div>
        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">Teléfono de Contacto</label>
          <input className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-sm font-mono font-bold text-white" value={props.telefono} onChange={(e) => props.setTelefono(e.target.value)} />
        </div>
        <div className="space-y-4 md:col-span-2">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">Dirección HQ</label>
          <input className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-sm font-bold text-white" value={props.direccion} onChange={(e) => props.setDireccion(e.target.value)} />
        </div>
        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">Ciudad</label>
          <input className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-sm font-bold text-white" value={props.ciudad} onChange={(e) => props.setCiudad(e.target.value)} />
        </div>
        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">Aforo máximo</label>
          <input type="number" className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-sm font-mono font-bold text-white" value={props.capacidad} onChange={(e) => props.setCapacidad(Number(e.target.value))} />
        </div>
      </div>
      <div className="pt-12 border-t border-white/5">
        <h4 className="text-xs font-black uppercase tracking-widest text-brand-primario mb-8">Horarios de Operación</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            { key: 'semana' as const, label: 'Lunes-Viernes' },
            { key: 'sabado' as const, label: 'Sábados' },
            { key: 'domingo' as const, label: 'Domingos' },
          ].map(({ key, label }) => (
            <div key={key} className="p-6 rounded-2xl bg-white/[0.02] border border-white/5">
              <p className="text-[10px] font-black uppercase tracking-widest text-white/20 mb-3">{label}</p>
              <input
                className="w-full bg-transparent text-lg font-black italic uppercase text-white outline-none"
                value={props.horarios[key]}
                onChange={(e) => props.onHorarios({ ...props.horarios, [key]: e.target.value })}
              />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 max-w-md">
          <div>
            <label className="text-[10px] font-black uppercase text-white/20 mb-2 block">Apertura (referencia)</label>
            <input type="time" className="w-full h-12 px-4 rounded-xl bg-black/40 border border-white/5 text-white" value={props.horarios.apertura ?? '05:00'} onChange={(e) => props.onHorarios({ ...props.horarios, apertura: e.target.value })} />
          </div>
          <div>
            <label className="text-[10px] font-black uppercase text-white/20 mb-2 block">Cierre (referencia)</label>
            <input type="time" className="w-full h-12 px-4 rounded-xl bg-black/40 border border-white/5 text-white" value={props.horarios.cierre ?? '22:00'} onChange={(e) => props.onHorarios({ ...props.horarios, cierre: e.target.value })} />
          </div>
        </div>
      </div>
    </div>
  );
}

function SeccionSedes({ sedes, onSedes }: { sedes: SedeConfig[]; onSedes: (s: SedeConfig[]) => void }) {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white">Sedes y HQ</h3>
        <button type="button" onClick={() => onSedes([...sedes, { id: `sede-${Date.now()}`, nombre: 'Nueva sede', es_principal: sedes.length === 0 }])} className="btn-zenith-outline px-6 h-12 flex items-center gap-2">
          <Plus size={14} /> NUEVA SEDE
        </button>
      </div>
      {sedes.length === 0 ? (
        <p className="text-[10px] font-black uppercase text-white/25 text-center py-12 border border-dashed border-white/10 rounded-2xl">
          Sin sedes — consolidar guarda en configuracion.sedes
        </p>
      ) : (
        sedes.map((s, i) => (
          <div key={s.id} className="p-6 rounded-[24px] bg-white/[0.02] border border-white/5 space-y-3">
            <input className="w-full h-14 px-6 bg-black/40 border border-white/5 rounded-2xl text-white font-black uppercase" value={s.nombre} onChange={(e) => { const n = [...sedes]; n[i] = { ...s, nombre: e.target.value }; onSedes(n); }} />
            <input className="w-full h-14 px-6 bg-black/40 border border-white/5 rounded-2xl text-white text-sm" placeholder="Dirección" value={s.direccion ?? ''} onChange={(e) => { const n = [...sedes]; n[i] = { ...s, direccion: e.target.value }; onSedes(n); }} />
            <button type="button" onClick={() => onSedes(sedes.filter((x) => x.id !== s.id))} className="text-[9px] font-black uppercase text-peligro/80">Eliminar</button>
          </div>
        ))
      )}
    </div>
  );
}

function SeccionPlanes({ planes }: { planes: import('@/modules/membership_plans/types').MembershipPlan[] }) {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white">Planes de membresía</h3>
        <Link href="/pagos/planes" className="btn-zenith px-6 h-12 bg-brand-primario text-black text-[10px] font-black uppercase">
          Gestionar planes
        </Link>
      </div>
      {planes.length === 0 ? (
        <p className="text-[10px] uppercase text-white/30 text-center py-10">No hay planes en BD</p>
      ) : (
        <div className="space-y-4">
          {planes.map((p) => (
            <div key={p.id} className="p-6 rounded-[24px] bg-white/[0.02] border border-white/5 flex items-center justify-between gap-4" style={{ borderColor: `${p.color}30` }}>
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-1.5 h-12 rounded-full shrink-0" style={{ background: p.color }} />
                <div>
                  <p className="text-lg font-black italic uppercase text-white">{p.nombre}</p>
                  <p className="text-[10px] text-white/30 uppercase">{p.duracion_dias} días · {p.esta_activo ? 'Activo' : 'Inactivo'}</p>
                </div>
              </div>
              <p className="text-xl font-black italic text-brand-primario shrink-0">{formatearMoneda(p.precio)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SeccionSeguridad({ roleCounts }: { roleCounts: Record<string, number> }) {
  const roles = [
    { id: 'admin', nombre: 'Administrador' },
    { id: 'recepcionista', nombre: 'Recepcionista' },
    { id: 'entrenador', nombre: 'Entrenador' },
    { id: 'miembro', nombre: 'Miembro' },
    { id: 'super_admin', nombre: 'Super Admin' },
  ];

  return (
    <div className="space-y-12">
      <div className="flex items-center justify-between">
        <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white">Gestión de Roles (RBAC)</h3>
        <Link href="/perfiles/nuevo" className="btn-zenith-outline px-6 h-12 text-[10px] font-black uppercase bg-white/5 hover:bg-white/10 transition-all">
          NUEVO ROL
        </Link>
      </div>
      <div className="space-y-4">
        {roles.map((rol) => {
          const count = roleCounts[rol.id] ?? 0;
          if (rol.id === 'super_admin' && count === 0) return null;
          return (
            <div key={rol.id} className="p-6 rounded-[24px] bg-white/[0.02] border border-white/5 flex items-center justify-between group hover:bg-white/5 transition-all">
              <div className="flex items-center gap-6">
                <div className={cn('w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center border border-white/5', ROL_COLOR[rol.id])}>
                  <Shield size={24} />
                </div>
                <div>
                  <p className="text-lg font-black italic uppercase tracking-tight text-white">{rol.nombre}</p>
                  <p className="text-[10px] font-black uppercase tracking-widest text-white/20">{count} usuarios asignados</p>
                </div>
              </div>
              <Link
                href={`/perfiles?rol=${rol.id}`}
                className="px-5 py-2 rounded-xl bg-white/5 text-[9px] font-black uppercase tracking-widest hover:bg-brand-primario hover:text-black transition-all"
              >
                Ver en perfiles
              </Link>
            </div>
          );
        })}
      </div>
      <div className="p-8 rounded-[32px] bg-brand-terciario/5 border border-brand-terciario/20">
        <div className="flex items-start gap-6">
          <div className="w-12 h-12 rounded-2xl bg-brand-terciario/10 flex items-center justify-center text-brand-terciario">
            <Lock size={24} />
          </div>
          <div>
            <h4 className="text-sm font-black uppercase tracking-widest text-white mb-2">Política de Contraseñas</h4>
            <p className="text-xs font-bold text-white/40 leading-relaxed mb-6">
              MFA y políticas avanzadas se gestionan en Supabase Auth.
            </p>
            <a href="https://supabase.com/docs/guides/auth/auth-mfa" target="_blank" rel="noopener noreferrer" className="text-[10px] font-black uppercase tracking-widest text-brand-terciario border-b border-brand-terciario/20 pb-1">
              Configurar MFA
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function SeccionPagos({ fiscal, onFiscal }: { fiscal: NonNullable<GymConfiguracion['fiscal']>; onFiscal: (f: NonNullable<GymConfiguracion['fiscal']>) => void }) {
  return (
    <div className="space-y-12">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="space-y-6">
          <h4 className="text-xs font-black uppercase tracking-widest text-brand-primario">Parámetros Fiscales</h4>
          <div className="space-y-4">
            <label className="text-[10px] font-black uppercase tracking-widest text-white/20">Moneda del Sistema</label>
            <select className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-white font-black" value={fiscal.moneda} onChange={(e) => onFiscal({ ...fiscal, moneda: e.target.value })}>
              <option value="COP">PESO COLOMBIANO (COP)</option>
              <option value="USD">DÓLAR AMERICANO (USD)</option>
              <option value="EUR">EURO (EUR)</option>
            </select>
          </div>
          <div className="space-y-4">
            <label className="text-[10px] font-black uppercase tracking-widest text-white/20">IVA / Impuesto de Venta (%)</label>
            <input type="number" className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-white font-mono font-bold" value={fiscal.iva} onChange={(e) => onFiscal({ ...fiscal, iva: Number(e.target.value) })} />
          </div>
        </div>
        <div className="space-y-6">
          <h4 className="text-xs font-black uppercase tracking-widest text-brand-primario">Prefijos de Facturación</h4>
          <div className="space-y-4">
            <label className="text-[10px] font-black uppercase tracking-widest text-white/20">Prefijo Factura</label>
            <input className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-white font-black" value={fiscal.prefijo_factura} onChange={(e) => onFiscal({ ...fiscal, prefijo_factura: e.target.value })} />
          </div>
          <div className="space-y-4">
            <label className="text-[10px] font-black uppercase tracking-widest text-white/20">Resolución DIAN</label>
            <input className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-white font-mono" value={fiscal.resolucion_dian} onChange={(e) => onFiscal({ ...fiscal, resolucion_dian: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black uppercase text-white/20 mb-2 block">Desde</label>
              <input type="number" className="w-full h-14 px-4 rounded-xl bg-black/40 border border-white/5 text-white font-mono" value={fiscal.rango_desde ?? 1} onChange={(e) => onFiscal({ ...fiscal, rango_desde: Number(e.target.value) })} />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase text-white/20 mb-2 block">Hasta</label>
              <input type="number" className="w-full h-14 px-4 rounded-xl bg-black/40 border border-white/5 text-white font-mono" value={fiscal.rango_hasta ?? 5000} onChange={(e) => onFiscal({ ...fiscal, rango_hasta: Number(e.target.value) })} />
            </div>
          </div>
          <Link href="/facturas" className="text-[10px] font-black uppercase text-brand-primario">Ir a facturación →</Link>
        </div>
      </div>
    </div>
  );
}

function SeccionNotificaciones({
  prefs,
  eventos,
  onPrefs,
  onEventos,
}: {
  prefs: NonNullable<GymConfiguracion['notificaciones']>;
  eventos: NonNullable<GymConfiguracion['eventos']>;
  onPrefs: (p: NonNullable<GymConfiguracion['notificaciones']>) => void;
  onEventos: (e: NonNullable<GymConfiguracion['eventos']>) => void;
}) {
  return (
    <div className="space-y-10">
      <h3 className="text-2xl font-black italic uppercase text-white">Configurar notificaciones</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
        {[
          ['Email operativo', 'email_activo'] as const,
          ['SMS', 'sms_activo'] as const,
          ['Push in-app', 'push_activo'] as const,
          ['Recordatorio pago', 'recordatorio_pago'] as const,
          ['Alerta mora', 'alerta_mora'] as const,
          ['Alerta stock', 'alerta_stock'] as const,
        ].map(([label, key]) => (
          <ToggleRow key={key} label={label} checked={prefs[key]} onChange={(v) => onPrefs({ ...prefs, [key]: v })} />
        ))}
      </div>
      <div className="space-y-3">
        {EVENTOS_NOTIFICACION_DEFAULT.map((ev) => {
          const cfg = eventos[ev.id] ?? { activo: false, canales: ev.canales };
          return (
            <div key={ev.id} className="flex items-center gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/5">
              <div className="flex-1">
                <p className="text-[11px] font-black uppercase text-white">{ev.nombre}</p>
                <p className="text-[9px] text-white/30 uppercase mt-1">{cfg.canales}</p>
              </div>
              <button type="button" onClick={() => onEventos({ ...eventos, [ev.id]: { ...cfg, activo: !cfg.activo } })} className={cn('w-10 h-6 rounded-full relative transition-colors', cfg.activo ? 'bg-brand-primario' : 'bg-white/10')}>
                <span className={cn('absolute top-1 w-4 h-4 rounded-full bg-black transition-all', cfg.activo ? 'left-5' : 'left-1')} />
              </button>
            </div>
          );
        })}
      </div>
      <Link href="/comunicaciones" className="text-[10px] font-black uppercase text-brand-primario">Centro de comunicaciones →</Link>
    </div>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className={cn('flex items-center justify-between p-4 rounded-2xl border transition-all', checked ? 'bg-brand-primario/10 border-brand-primario/30' : 'bg-white/[0.02] border-white/5')}>
      <span className="text-[10px] font-black uppercase text-white/70">{label}</span>
      <span className={cn('w-10 h-6 rounded-full relative', checked ? 'bg-brand-primario' : 'bg-white/10')}>
        <span className={cn('absolute top-1 w-4 h-4 rounded-full bg-black transition-all', checked ? 'left-5' : 'left-1')} />
      </span>
    </button>
  );
}

function SeccionIntegraciones({
  integraciones,
  onAbrir,
  onToggle,
}: {
  integraciones: NonNullable<GymConfiguracion['integraciones']>;
  onAbrir: (id: IntegracionId) => void;
  onToggle: (id: IntegracionId, conectado: boolean) => void;
}) {
  return (
    <div className="space-y-8">
      <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white">Integraciones conectadas</h3>
      <p className="text-[10px] font-black uppercase text-white/25 tracking-widest">
        Se guardan en configuracion.integraciones — Comunicaciones lee el estado de WhatsApp/Email
      </p>
      <div className="space-y-4">
        {INTEGRACIONES_META.map((meta) => {
          const integ = integraciones[meta.id];
          const ok = integ?.conectado ?? false;
          const estado = settingsService.getEstadoIntegracion(integ);
          return (
            <div key={meta.id} className="flex items-center gap-4 p-5 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-white/10 transition-all">
              <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-2xl shrink-0">{meta.icono}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black uppercase text-white">{meta.nombre}</p>
                <p className={cn('text-[10px] font-bold uppercase mt-1', ok ? 'text-white/35' : 'text-peligro/80')}>{estado}</p>
              </div>
              <button type="button" onClick={() => onToggle(meta.id, !ok)} className={cn('px-4 py-2 rounded-xl text-[9px] font-black uppercase border transition-all', ok ? 'border-white/10 bg-white/5 text-white/50' : 'border-brand-primario/30 bg-brand-primario/10 text-brand-primario')}>
                {ok ? 'Desconectar' : 'Conectar'}
              </button>
              <button type="button" onClick={() => onAbrir(meta.id)} className="p-2 rounded-xl bg-white/5 text-white/30 hover:text-white">
                <MoreVertical size={18} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SeccionApariencia({ color, onColor }: { color: string; onColor: (c: string) => void }) {
  return (
    <div className="space-y-10">
      <h3 className="text-3xl font-black italic uppercase tracking-tighter text-white">Personalización Elite</h3>
      <p className="text-xs font-bold text-white/30 uppercase tracking-widest max-w-md leading-relaxed">
        Color de marca guardado en gimnasios.color_marca al consolidar cambios.
      </p>
      <div>
        <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2 mb-4 block">Color principal</label>
        <div className="flex flex-wrap items-center gap-4">
          {COLORES_PRESET.map((c) => (
            <button key={c} type="button" onClick={() => onColor(c)} className={cn('w-10 h-10 rounded-full border-2 transition-all', color === c ? 'border-white scale-110' : 'border-transparent')} style={{ background: c }} />
          ))}
          <input type="color" value={color} onChange={(e) => onColor(e.target.value)} className="w-10 h-10 rounded-full border-0 cursor-pointer bg-transparent" />
          <span className="text-sm font-mono text-white/50">{color}</span>
        </div>
      </div>
      <div className="flex items-center gap-4 p-6 rounded-2xl bg-white/[0.02] border border-white/5">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl" style={{ background: color }}>🏋️</div>
        <div className="h-3 flex-1 max-w-xs rounded-full" style={{ background: color }} />
      </div>
    </div>
  );
}

function SeccionCrearGimnasio() {
  const [nombre, setNombre] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [pais, setPais] = useState('Colombia');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [capacidad, setCapacidad] = useState(100);
  const [color, setColor] = useState('#E8FF00');
  const [creando, setCreando] = useState(false);
  const [listaGimnasios, setListaGimnasios] = useState<any[]>([]);
  const [cargandoLista, setCargandoLista] = useState(true);

  const cargarGimnasios = async () => {
    try {
      const lista = await settingsService.getAllGimnasios();
      setListaGimnasios(lista);
    } catch (e) {
      console.error('Error al cargar gimnasios:', e);
    } finally {
      setCargandoLista(false);
    }
  };

  useEffect(() => {
    cargarGimnasios();
  }, []);

  const handleCrear = async () => {
    if (!nombre.trim()) {
      toast.error('El nombre del gimnasio es obligatorio');
      return;
    }
    setCreando(true);
    try {
      await settingsService.crearGimnasio({
        nombre: nombre.trim(),
        ciudad: ciudad.trim() || undefined,
        pais: pais.trim() || 'Colombia',
        email: email.trim() || undefined,
        telefono: telefono.trim() || undefined,
        direccion: direccion.trim() || undefined,
        capacidad_maxima: capacidad,
        color_marca: color,
      });
      toast.success('GIMNASIO CREADO', {
        className: 'bg-brand-primario text-black border-none font-black tracking-widest uppercase',
      });
      // Reset form
      setNombre('');
      setCiudad('');
      setEmail('');
      setTelefono('');
      setDireccion('');
      setCapacidad(100);
      setColor('#E8FF00');
      // Reload list
      await cargarGimnasios();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Error al crear gimnasio');
    } finally {
      setCreando(false);
    }
  };

  return (
    <div className="space-y-12">
      <div className="flex items-center gap-4 mb-2">
        <div className="w-12 h-12 rounded-2xl bg-brand-primario/10 flex items-center justify-center border border-brand-primario/20">
          <Globe size={24} className="text-brand-primario" />
        </div>
        <div>
          <h3 className="text-3xl font-black italic uppercase tracking-tighter text-white">Crear Gimnasio</h3>
          <p className="text-[10px] font-black uppercase tracking-widest text-white/20 mt-1">Solo accesible para Super Admin</p>
        </div>
      </div>

      {/* Formulario */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4 md:col-span-2">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">Nombre del Gimnasio *</label>
          <div className="relative group">
            <Building2 className="absolute left-6 top-1/2 -translate-y-1/2 text-white/10 group-focus-within:text-brand-primario transition-colors" size={20} />
            <input
              className="w-full h-16 pl-16 pr-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 transition-all text-sm font-bold text-white"
              placeholder="Ej: GymFit Bogotá"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">Ciudad</label>
          <input className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-sm font-bold text-white" placeholder="Bogotá" value={ciudad} onChange={(e) => setCiudad(e.target.value)} />
        </div>

        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">País</label>
          <input className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-sm font-bold text-white" placeholder="Colombia" value={pais} onChange={(e) => setPais(e.target.value)} />
        </div>

        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">Email de Contacto</label>
          <input type="email" className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-sm font-bold text-white" placeholder="gym@ejemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>

        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">Teléfono</label>
          <input className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-sm font-mono font-bold text-white" placeholder="+57 300 000 0000" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
        </div>

        <div className="space-y-4 md:col-span-2">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">Dirección</label>
          <input className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-sm font-bold text-white" placeholder="Cra 7 #45-12" value={direccion} onChange={(e) => setDireccion(e.target.value)} />
        </div>

        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">Aforo máximo</label>
          <input type="number" className="w-full h-16 px-8 bg-black/40 border border-white/5 rounded-2xl outline-none focus:border-brand-primario/30 text-sm font-mono font-bold text-white" value={capacidad} onChange={(e) => setCapacidad(Number(e.target.value))} />
        </div>

        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 ml-2">Color de Marca</label>
          <div className="flex items-center gap-4">
            {['#E8FF00', '#FF4D00', '#00FFC2', '#a855f7', '#3b82f6'].map((c) => (
              <button key={c} type="button" onClick={() => setColor(c)} className={cn('w-10 h-10 rounded-full border-2 transition-all', color === c ? 'border-white scale-110' : 'border-transparent')} style={{ background: c }} />
            ))}
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-10 h-10 rounded-full border-0 cursor-pointer bg-transparent" />
            <span className="text-xs font-mono text-white/40">{color}</span>
          </div>
        </div>

        <div className="md:col-span-2">
          <button
            type="button"
            onClick={handleCrear}
            disabled={creando || !nombre.trim()}
            className="btn-zenith px-12 h-16 bg-brand-primario text-black shadow-[0_0_30px_rgba(193,244,41,0.2)] disabled:opacity-40 flex items-center gap-3"
          >
            {creando ? <Zap className="animate-spin" size={20} /> : <Plus size={20} />}
            CREAR GIMNASIO
          </button>
        </div>
      </div>

      {/* Lista de gimnasios existentes */}
      <div className="pt-8 border-t border-white/5">
        <h4 className="text-xs font-black uppercase tracking-widest text-brand-primario mb-6">Gimnasios en el Sistema ({listaGimnasios.length})</h4>
        {cargandoLista ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-20 rounded-2xl bg-white/5 animate-pulse" />)}
          </div>
        ) : listaGimnasios.length === 0 ? (
          <p className="text-[10px] uppercase text-white/20 text-center py-10 border border-dashed border-white/10 rounded-2xl">Sin gimnasios registrados aún</p>
        ) : (
          <div className="space-y-3">
            {listaGimnasios.map((gym) => (
              <div key={gym.id} className="p-5 rounded-[20px] bg-white/[0.02] border border-white/5 flex items-center justify-between gap-4" style={{ borderColor: `${gym.color_marca || '#E8FF00'}20` }}>
                <div className="flex items-center gap-4">
                  <div className="w-3 h-10 rounded-full shrink-0" style={{ background: gym.color_marca || '#E8FF00' }} />
                  <div>
                    <p className="text-sm font-black italic uppercase text-white">{gym.nombre}</p>
                    <p className="text-[10px] text-white/30 uppercase mt-0.5">{gym.ciudad || '—'}, {gym.pais || 'Colombia'} · Aforo: {gym.capacidad_maxima}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn('flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border', gym.esta_activo ? 'text-brand-primario border-brand-primario/30 bg-brand-primario/10' : 'text-white/20 border-white/10')}>
                    <CheckCircle size={10} />
                    {gym.esta_activo ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
