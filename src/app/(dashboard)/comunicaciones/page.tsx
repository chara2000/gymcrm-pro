'use client';

import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Send,
  Mail,
  Plus,
  Calendar,
  Users,
  Zap,
  Smartphone,
  Layout,
  MessageSquare,
  RefreshCw,
  Ban,
  CheckCircle2,
  Clock,
  Filter,
  Pencil,
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import GlassCard from '@/components/shared/GlassCard';
import { SEO } from '@/components/shared/SEO';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { campaignService, type SegmentoCampana } from '@/modules/communications/services/campaignService';
import { settingsService } from '@/modules/settings/services/settingsService';
import type { CanalPlantilla } from '@/modules/settings/services/settingsService';
import { WhatsAppPreviewIPhone } from '@/components/communications/WhatsAppPreviewIPhone';
import type { PlantillaMensaje } from '@/modules/settings/types';
import type { Campana, TipoCampana } from '@/lib/tipos';
import {
  ModalPlantillaComunicacion,
  ModalProgramarCampana,
  ModalSegmentosCampana,
} from '@/components/communications/ModalesCampana';
import { ModalNuevoMensaje } from '@/components/modals/ModalNuevoMensaje';

const ESTADO_LABEL: Record<string, string> = {
  borrador: 'Borrador',
  programada: 'Programado',
  enviada: 'Completado',
  cancelada: 'Cancelado',
};

export default function PaginaComunicaciones() {
  const { perfil, cargando: cargandoAuth } = useAuthStore();
  const gimnasio_id = perfil?.gimnasio_id ?? '';
  const queryClient = useQueryClient();

  const [canal, setCanal] = useState<TipoCampana>('whatsapp');
  const canalPlantilla: CanalPlantilla = canal === 'email' ? 'email' : 'whatsapp';
  const [nombreCampana, setNombreCampana] = useState('Campaña');
  const [contenido, setContenido] = useState('');
  const [plantillaSel, setPlantillaSel] = useState<PlantillaMensaje | null>(null);
  const [segmento, setSegmento] = useState<SegmentoCampana>({ tipo: 'activos' });
  const [programadaPara, setProgramadaPara] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const [modalPlantilla, setModalPlantilla] = useState(false);
  const [modalProgramar, setModalProgramar] = useState(false);
  const [modalSegmentos, setModalSegmentos] = useState(false);
  const [modalMensaje, setModalMensaje] = useState(false);
  const [editPlantilla, setEditPlantilla] = useState<PlantillaMensaje | null>(null);
  const [filtroHistorial, setFiltroHistorial] = useState<'todas' | 'enviada' | 'programada' | 'borrador'>('todas');

  const {
    data: gymData,
    isLoading: cargandoGym,
    isError: errorGym,
    refetch: refetchGym,
  } = useQuery({
    queryKey: ['gym-config', gimnasio_id],
    queryFn: () => settingsService.getGym(gimnasio_id),
    enabled: !!gimnasio_id && !cargandoAuth,
    staleTime: 30_000,
  });

  const {
    data: plantillas = [],
    isLoading: cargandoPlantillas,
    isError: errorPlantillas,
    refetch: refetchPlantillas,
  } = useQuery({
    queryKey: ['plantillas-comunicaciones', gimnasio_id, canalPlantilla],
    queryFn: () => settingsService.getPlantillas(gimnasio_id, canalPlantilla),
    enabled: !!gimnasio_id && !cargandoAuth,
    staleTime: 15_000,
  });

  const { data: campanas = [], isLoading: cargandoCampanas, refetch } = useQuery({
    queryKey: ['campanas', gimnasio_id],
    queryFn: () => campaignService.getByGym(gimnasio_id),
    enabled: !!gimnasio_id,
  });

  const { data: alcance = 0 } = useQuery({
    queryKey: ['campana-alcance', gimnasio_id, segmento.tipo],
    queryFn: () => campaignService.countSegmento(gimnasio_id, segmento),
    enabled: !!gimnasio_id,
  });

  const config = gymData?.config;

  const integracion =
    canal === 'whatsapp'
      ? config?.integraciones?.whatsapp
      : config?.integraciones?.email;

  const creditos = config?.creditos_mensajeria ?? 0;

  async function guardarPlantilla(p: PlantillaMensaje) {
    if (!gimnasio_id) {
      toast.error('No hay gimnasio asignado al perfil');
      return;
    }
    const actuales = [...plantillas];
    const idx = actuales.findIndex((x) => x.id === p.id);
    if (idx >= 0) actuales[idx] = p;
    else actuales.push(p);

    try {
      await settingsService.savePlantillas(gimnasio_id, canalPlantilla, actuales);
      await queryClient.invalidateQueries({ queryKey: ['plantillas-comunicaciones'] });
      await queryClient.invalidateQueries({ queryKey: ['gym-config'] });
      toast.success('Plantilla guardada en la base de datos');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar la plantilla');
      throw e;
    }
  }

  async function toggleIntegracion() {
    if (!gimnasio_id || !config) return;
    const key = canal === 'whatsapp' ? 'whatsapp' : 'email';
    const actual = config.integraciones?.[key] ?? { conectado: false };
    try {
      await settingsService.setIntegracion(gimnasio_id, key, {
        ...actual,
        conectado: !actual.conectado,
      });
      await queryClient.invalidateQueries({ queryKey: ['gym-config'] });
      toast.success(
        actual.conectado
          ? 'Integración desconectada en BD'
          : 'Integración conectada — configura credenciales en Configuración'
      );
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Error al actualizar integración');
    }
  }

  const campanasFiltradas = useMemo(() => {
    if (filtroHistorial === 'todas') return campanas;
    return campanas.filter((c) => c.estado === filtroHistorial);
  }, [campanas, filtroHistorial]);

  async function lanzarCampana() {
    if (!gimnasio_id || !contenido.trim()) {
      toast.error('Escribe el contenido del mensaje');
      return;
    }
    setEnviando(true);
    try {
      const campana = await campaignService.create({
        gimnasio_id,
        nombre: nombreCampana || `Campaña ${format(new Date(), 'dd/MM HH:mm')}`,
        tipo: canal,
        contenido: contenido.trim(),
        segmento,
        programada_para: programadaPara,
        creado_por: perfil?.id,
      });

      if (programadaPara && new Date(programadaPara) > new Date()) {
        toast.success('Campaña programada en BD');
      } else {
        const { enviados } = await campaignService.lanzar(campana, {
          nombreGym: gymData?.nombre,
        });
        if (config && enviados > 0) {
          const restantes = Math.max(0, (config.creditos_mensajeria ?? 0) - enviados);
          await settingsService.patchConfig(gimnasio_id, { creditos_mensajeria: restantes });
          await queryClient.invalidateQueries({ queryKey: ['gym-config'] });
        }
        toast.success(
          integracion?.conectado
            ? `${enviados} destinatarios · cola in-app + integración ${canal} activa`
            : `${enviados} miembros notificados en la app`
        );
      }

      await refetch();
      setContenido('');
      setPlantillaSel(null);
      setProgramadaPara(null);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo lanzar la campaña');
    } finally {
      setEnviando(false);
    }
  }

  const previewBody = useMemo(() => {
    return (contenido || plantillaSel?.cuerpo || '')
      .replace(/\{\{nombre\}\}/gi, 'Juan')
      .replace(/\{\{vencimiento\}\}/gi, 'mañana')
      .replace(/\{\{gimnasio\}\}/gi, gymData?.nombre ?? 'Gym');
  }, [contenido, plantillaSel, gymData?.nombre]);

  if (!cargandoAuth && !gimnasio_id) {
    return (
      <div className="py-24 text-center">
        <p className="text-[10px] font-black uppercase text-white/40 tracking-widest">
          Tu perfil no tiene gimnasio asignado — no se pueden cargar plantillas
        </p>
      </div>
    );
  }

  const cargandoLista = cargandoPlantillas || (cargandoGym && !plantillas.length);

  return (
    <div className="space-y-8 pb-24">
      <SEO title="Comunicaciones | GymCRM Pro" description="Centro de mensajería y campañas" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-5xl font-black italic uppercase tracking-tighter text-white">
            Zenith <span className="text-brand-primario">Connect</span>
          </h1>
          <p className="text-[10px] font-bold uppercase tracking-[0.4em] opacity-30 mt-1">
            Centro de mensajería y automatización de marketing
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setModalMensaje(true)}
            className="h-12 px-5 rounded-xl border border-white/10 bg-white/5 text-[10px] font-black uppercase tracking-widest text-white/70 hover:text-white flex items-center gap-2"
          >
            <MessageSquare size={16} /> Mensaje directo
          </button>
          <div className="flex bg-white/5 p-1 rounded-2xl">
            {(['whatsapp', 'email'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setCanal(c);
                  setPlantillaSel(null);
                  setContenido('');
                }}
                className={cn(
                  'px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2',
                  canal === c ? 'bg-brand-primario text-black' : 'text-white/40'
                )}
              >
                {c === 'whatsapp' ? <Smartphone size={14} /> : <Mail size={14} />}
                {c === 'whatsapp' ? 'WhatsApp' : 'Email'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 space-y-6">
          <GlassCard className="p-8 border-brand-primario/10">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xs font-black uppercase tracking-widest text-white">Plantillas</h3>
              <button
                type="button"
                onClick={() => {
                  setEditPlantilla(null);
                  setModalPlantilla(true);
                }}
                className="p-2 rounded-lg bg-white/5 hover:bg-brand-primario/20 transition-all"
              >
                <Plus size={14} className="text-brand-primario" />
              </button>
            </div>
            <div className="space-y-3 max-h-[320px] overflow-y-auto scrollbar-thin">
              {cargandoLista ? (
                <div className="space-y-2 py-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 rounded-2xl bg-white/5 animate-pulse" />
                  ))}
                </div>
              ) : errorPlantillas || errorGym ? (
                <div className="py-6 text-center space-y-3">
                  <p className="text-[10px] font-black uppercase text-peligro/80">
                    Error al cargar plantillas
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      refetchPlantillas();
                      refetchGym();
                    }}
                    className="text-[9px] font-black uppercase text-brand-primario"
                  >
                    Reintentar
                  </button>
                </div>
              ) : plantillas.length === 0 ? (
                <div className="py-6 text-center space-y-3">
                  <p className="text-[10px] font-black uppercase text-white/30">
                    Sin plantillas en BD
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditPlantilla(null);
                      setModalPlantilla(true);
                    }}
                    className="text-[9px] font-black uppercase text-brand-primario"
                  >
                    + Crear primera plantilla
                  </button>
                </div>
              ) : (
                plantillas.map((t) => (
                  <div
                    key={t.id}
                    className={cn(
                      'p-4 rounded-2xl border transition-all group relative',
                      plantillaSel?.id === t.id
                        ? 'bg-brand-primario/10 border-brand-primario/30'
                        : 'bg-white/5 border-white/5 hover:border-white/10'
                    )}
                  >
                    <button
                      type="button"
                      className="w-full text-left"
                      onClick={() => {
                        setPlantillaSel(t);
                        setContenido(t.cuerpo);
                      }}
                    >
                      <p className="text-[10px] font-black uppercase mb-1">{t.nombre}</p>
                      <p className="text-[9px] opacity-40 line-clamp-2">{t.cuerpo}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditPlantilla(t);
                        setModalPlantilla(true);
                      }}
                      className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/5 opacity-0 group-hover:opacity-100 hover:bg-brand-primario/20 transition-all"
                      title="Editar plantilla"
                    >
                      <Pencil size={12} className="text-brand-primario" />
                    </button>
                  </div>
                ))
              )}
            </div>
            {!cargandoLista && plantillas.length > 0 && (
              <p className="text-[8px] font-black uppercase text-white/25 mt-3 tracking-widest">
                {plantillas.length} plantilla(s) · {canalPlantilla} · BD
              </p>
            )}
          </GlassCard>

          <GlassCard className="p-8">
            <h3 className="text-xs font-black uppercase tracking-widest text-white mb-4">
              Estado de integración
            </h3>
            <button
              type="button"
              onClick={toggleIntegracion}
              className={cn(
                'w-full flex items-center justify-between p-4 rounded-2xl border transition-all',
                integracion?.conectado
                  ? 'bg-exito/5 border-exito/20'
                  : 'bg-white/5 border-white/10'
              )}
            >
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    'w-2 h-2 rounded-full',
                    integracion?.conectado ? 'bg-exito animate-pulse' : 'bg-white/30'
                  )}
                />
                <span
                  className={cn(
                    'text-[10px] font-black uppercase',
                    integracion?.conectado ? 'text-exito' : 'text-white/40'
                  )}
                >
                  {integracion?.conectado ? 'Conectado' : 'Sin conectar'}
                </span>
              </div>
              <span className="text-[8px] font-mono opacity-40">
                {integracion?.instancia || integracion?.proveedor || 'CONFIGURAR EN AJUSTES'}
              </span>
            </button>
            <Link
              href="/configuracion"
              onClick={(e) => {
                e.stopPropagation();
              }}
              className="block text-[9px] font-black uppercase text-brand-primario/80 mt-3 hover:text-brand-primario"
            >
              Credenciales en Configuración → Integraciones
            </Link>
          </GlassCard>
        </div>

        <div className="lg:col-span-8">
          <GlassCard className="p-10 flex flex-col min-h-[600px]">
            <div className="flex items-center justify-between mb-8 pb-8 border-b border-white/5">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-brand-primario/10 text-brand-primario flex items-center justify-center">
                  <Send size={24} />
                </div>
                <div>
                  <input
                    value={nombreCampana}
                    onChange={(e) => setNombreCampana(e.target.value)}
                    className="text-xl font-black italic uppercase tracking-tighter bg-transparent border-none outline-none text-white w-full"
                  />
                  <p className="text-[9px] font-bold text-white/30 uppercase tracking-[0.2em]">
                    Difusión · {segmento.tipo}
                    {programadaPara && ` · ${format(new Date(programadaPara), 'dd MMM HH:mm', { locale: es })}`}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setModalProgramar(true)}
                  className="px-4 py-2 rounded-xl bg-white/5 text-[9px] font-black uppercase tracking-widest hover:bg-white/10 flex items-center gap-1"
                >
                  <Calendar size={12} /> Programar
                </button>
                <button
                  type="button"
                  onClick={() => setModalSegmentos(true)}
                  className="px-4 py-2 rounded-xl bg-white/5 text-[9px] font-black uppercase tracking-widest hover:bg-white/10 flex items-center gap-1"
                >
                  <Users size={12} /> Segmentos
                </button>
              </div>
            </div>

            <div className="flex-1 grid grid-cols-1 xl:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-widest mb-3 block">
                    Mensaje ({'{{nombre}}'}, {'{{vencimiento}}'})
                  </label>
                  <textarea
                    className="w-full bg-white/5 border border-white/5 rounded-3xl p-6 h-[220px] text-sm font-bold text-white outline-none focus:border-brand-primario/30 resize-none"
                    placeholder="ESCRIBE TU MENSAJE..."
                    value={contenido}
                    onChange={(e) => setContenido(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-5 rounded-3xl bg-white/5 border border-white/5">
                    <p className="text-[9px] font-black uppercase text-white/30 mb-2">Alcance</p>
                    <div className="flex items-center gap-3">
                      <Users size={22} className="text-brand-primario" />
                      <p className="text-xl font-black italic text-white">
                        {alcance.toLocaleString('es-CO')}
                      </p>
                    </div>
                  </div>
                  <div className="p-5 rounded-3xl bg-white/5 border border-white/5">
                    <p className="text-[9px] font-black uppercase text-white/30 mb-2">Créditos</p>
                    <div className="flex items-center gap-3">
                      <Zap size={22} className="text-brand-terciario" />
                      <p className="text-xl font-black italic text-white">
                        {creditos.toLocaleString('es-CO')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center min-h-[640px]">
                {canal === 'whatsapp' ? (
                  <WhatsAppPreviewIPhone
                    nombreGym={gymData?.nombre ?? 'GymCRM Pro'}
                    mensaje={previewBody}
                  />
                ) : (
                  <div className="w-full max-w-sm p-8 rounded-3xl bg-white/[0.03] border border-white/10">
                    <div className="flex items-center gap-2 mb-4 text-info">
                      <Mail size={20} />
                      <span className="text-[10px] font-black uppercase">Vista previa email</span>
                    </div>
                    <p className="text-xs font-bold text-white/50 uppercase mb-2">Asunto: {nombreCampana}</p>
                    <p className="text-sm text-white/80 whitespace-pre-wrap leading-relaxed">
                      {previewBody || 'Tu mensaje aparecerá aquí...'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={lanzarCampana}
              disabled={enviando || !contenido.trim()}
              className="mt-10 btn-zenith h-16 w-full flex items-center justify-center gap-3 disabled:opacity-40"
            >
              {enviando ? (
                <RefreshCw className="animate-spin" size={20} />
              ) : (
                <Send size={20} />
              )}
              {programadaPara && new Date(programadaPara) > new Date()
                ? 'GUARDAR CAMPAÑA PROGRAMADA'
                : 'LANZAR CAMPAÑA DE DIFUSIÓN'}
            </button>
          </GlassCard>
        </div>
      </div>

      <GlassCard className="p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Layout className="text-brand-primario" size={20} />
            <h2 className="text-xs font-black uppercase tracking-widest text-white">
              Historial de envíos
            </h2>
          </div>
          <div className="flex gap-2 items-center">
            <div className="hidden sm:flex bg-white/5 p-1 rounded-xl">
              {(['todas', 'enviada', 'programada', 'borrador'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFiltroHistorial(f)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest',
                    filtroHistorial === f ? 'bg-brand-primario text-black' : 'text-white/30'
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
            <button type="button" className="p-2 rounded-lg bg-white/5 hover:bg-white/10" title="Filtrar historial">
              <Filter size={14} className="opacity-40" />
            </button>
            <button
              type="button"
              onClick={() => refetch()}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10"
            >
              <RefreshCw size={14} className={cargandoCampanas ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="border-b border-white/5">
                {['Campaña', 'Canal', 'Destinatarios', 'Estado', 'Fecha', ''].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-[9px] font-black uppercase text-white/30 tracking-widest text-left"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cargandoCampanas ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-white/30 text-[10px] uppercase">
                    Cargando historial...
                  </td>
                </tr>
              ) : campanasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-white/30 text-[10px] uppercase">
                    Sin campañas — lanza la primera
                  </td>
                </tr>
              ) : (
                campanasFiltradas.map((c: Campana) => (
                  <tr key={c.id} className="border-b border-white/5 hover:bg-white/[0.03]">
                    <td className="px-4 py-4 text-xs font-bold uppercase text-white">{c.nombre}</td>
                    <td className="px-4 py-4 text-[10px] font-black text-white/50 uppercase">
                      {c.tipo}
                    </td>
                    <td className="px-4 py-4 text-[10px] font-mono text-white/60">
                      {c.enviados_count ?? 0}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={cn(
                          'badge text-[8px] px-2 py-1 rounded-lg font-black uppercase',
                          c.estado === 'enviada' && 'bg-exito/10 text-exito',
                          c.estado === 'programada' && 'bg-brand-primario/10 text-brand-primario',
                          c.estado === 'cancelada' && 'bg-peligro/10 text-peligro',
                          c.estado === 'borrador' && 'bg-white/10 text-white/40'
                        )}
                      >
                        {ESTADO_LABEL[c.estado] ?? c.estado}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-[10px] text-white/40 font-mono">
                      {format(new Date(c.creado_en), 'dd MMM yyyy', { locale: es })}
                    </td>
                    <td className="px-4 py-4">
                      {c.estado === 'programada' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const { enviados } = await campaignService.lanzar(c, {
                                nombreGym: gymData?.nombre,
                              });
                              toast.success(`Enviada a ${enviados} usuarios`);
                              refetch();
                            } catch {
                              toast.error('Error al enviar');
                            }
                          }}
                          className="text-[9px] font-black uppercase text-brand-primario"
                        >
                          Enviar ahora
                        </button>
                      )}
                      {c.estado !== 'cancelada' && c.estado !== 'enviada' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await campaignService.cancelar(c.id);
                            refetch();
                            toast.info('Campaña cancelada');
                          }}
                          className="text-[9px] font-black uppercase text-peligro/80 ml-2"
                        >
                          <Ban size={12} className="inline" />
                        </button>
                      )}
                      {c.estado === 'enviada' && (
                        <CheckCircle2 size={16} className="text-exito inline ml-2" />
                      )}
                      {c.estado === 'programada' && !c.programada_para && (
                        <Clock size={14} className="text-white/30 inline ml-2" />
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <ModalPlantillaComunicacion
        abierto={modalPlantilla}
        onCerrar={() => setModalPlantilla(false)}
        plantilla={editPlantilla}
        onGuardar={async (p) => {
          await guardarPlantilla(p);
        }}
      />
      <ModalProgramarCampana
        abierto={modalProgramar}
        onCerrar={() => setModalProgramar(false)}
        valor={programadaPara ?? ''}
        onAplicar={setProgramadaPara}
      />
      <ModalSegmentosCampana
        abierto={modalSegmentos}
        onCerrar={() => setModalSegmentos(false)}
        valor={segmento}
        onAplicar={setSegmento}
        alcance={alcance}
      />
      <ModalNuevoMensaje abierto={modalMensaje} onCerrar={() => setModalMensaje(false)} onEnviado={() => queryClient.invalidateQueries({ queryKey: ['notificaciones-page'] })} />
    </div>
  );
}
