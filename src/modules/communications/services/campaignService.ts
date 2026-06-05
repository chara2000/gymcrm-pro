import { crearClienteSupabase } from '@/lib/supabase/cliente';
import type { Campana, EstadoCampana, TipoCampana } from '@/lib/tipos';
import { notificationService } from '@/modules/notifications/services/notificationService';

const supabase = crearClienteSupabase();

export type SegmentoCampana = {
  tipo: 'todos' | 'activos' | 'morosos' | 'prospectos' | 'inactivos';
};

export type CrearCampanaDTO = {
  gimnasio_id: string;
  nombre: string;
  tipo: TipoCampana;
  asunto?: string;
  contenido: string;
  segmento: SegmentoCampana;
  programada_para?: string | null;
  creado_por?: string;
};

function personalizar(texto: string, vars: Record<string, string>) {
  let out = texto;
  for (const [k, v] of Object.entries(vars)) {
    out = out.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'gi'), v);
  }
  return out;
}

export const campaignService = {
  async getByGym(gimnasio_id: string): Promise<Campana[]> {
    const { data, error } = await supabase
      .from('campanas')
      .select('*')
      .eq('gimnasio_id', gimnasio_id)
      .order('creado_en', { ascending: false });

    if (error) throw error;
    return (data ?? []) as Campana[];
  },

  async create(dto: CrearCampanaDTO): Promise<Campana> {
    const estado: EstadoCampana = dto.programada_para ? 'programada' : 'borrador';
    const { data, error } = await supabase
      .from('campanas')
      .insert({
        gimnasio_id: dto.gimnasio_id,
        nombre: dto.nombre,
        tipo: dto.tipo,
        estado,
        asunto: dto.asunto ?? dto.nombre,
        contenido: dto.contenido,
        segmento: dto.segmento,
        programada_para: dto.programada_para ?? null,
        creado_por: dto.creado_por ?? null,
        enviados_count: 0,
      })
      .select()
      .single();

    if (error) throw error;
    return data as Campana;
  },

  async updateEstado(id: string, estado: EstadoCampana): Promise<Campana> {
    const { data, error } = await supabase
      .from('campanas')
      .update({ estado })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as Campana;
  },

  async cancelar(id: string): Promise<Campana> {
    return this.updateEstado(id, 'cancelada');
  },

  async countSegmento(gimnasio_id: string, segmento: SegmentoCampana): Promise<number> {
    const ids = await this.getSegmentPerfilIds(gimnasio_id, segmento);
    return ids.length;
  },

  async getSegmentPerfilIds(
    gimnasio_id: string,
    segmento: SegmentoCampana
  ): Promise<string[]> {
    if (segmento.tipo === 'morosos') {
      const { data: membresias } = await supabase
        .from('membresias')
        .select('miembro_id')
        .eq('gimnasio_id', gimnasio_id)
        .eq('estado', 'vencido');

      const miembroIds = [
        ...new Set(
          (membresias ?? []).map((m: { miembro_id: string }) => m.miembro_id)
        ),
      ];
      if (!miembroIds.length) return [];

      const { data: miembros, error: errM } = await supabase
        .from('miembros')
        .select('perfil_id')
        .eq('gimnasio_id', gimnasio_id)
        .in('id', miembroIds)
        .not('perfil_id', 'is', null);

      if (errM) throw errM;
      return (miembros ?? [])
        .map((r: { perfil_id: string | null }) => r.perfil_id)
        .filter((id: string | null): id is string => Boolean(id));
    }

    let query = supabase
      .from('miembros')
      .select('perfil_id')
      .eq('gimnasio_id', gimnasio_id)
      .not('perfil_id', 'is', null);

    if (segmento.tipo === 'activos') query = query.eq('estado', 'activo');
    else if (segmento.tipo === 'prospectos') query = query.eq('estado', 'prospecto');
    else if (segmento.tipo === 'inactivos') query = query.eq('estado', 'inactivo');
    // 'todos' = sin filtro extra de estado

    const { data, error } = await query;
    if (error) throw error;
    return (data ?? [])
      .map((r: { perfil_id: string | null }) => r.perfil_id)
      .filter((id: string | null): id is string => Boolean(id));
  },

  /**
   * Envía la campaña creando notificaciones in-app por cada destinatario del segmento.
   * Integración externa (WhatsApp API) queda reflejada en configuracion.integraciones.
   */
  async lanzar(
    campana: Campana,
    opciones?: { nombreGym?: string }
  ): Promise<{ enviados: number }> {
    const segmento = (campana.segmento ?? { tipo: 'activos' }) as SegmentoCampana;
    const perfilIds = await this.getSegmentPerfilIds(campana.gimnasio_id, segmento);

    let enviados = 0;
    const tituloBase = campana.asunto || campana.nombre;

    const { data: gym } = await supabase
      .from('gimnasios')
      .select('configuracion')
      .eq('id', campana.gimnasio_id)
      .single();
    const config = gym?.configuracion as Record<string, unknown> | null;
    const integraciones = (config?.integraciones ?? {}) as Record<string, any>;
    const estaIntegrado = Boolean(
      campana.tipo === 'whatsapp'
        ? integraciones.whatsapp?.conectado
        : integraciones.email?.conectado
    );

    for (const usuario_id of perfilIds) {
      const { data: perfil } = await supabase
        .from('perfiles')
        .select('nombre_completo')
        .eq('id', usuario_id)
        .maybeSingle();

      const nombreCompleto = perfil?.nombre_completo as string | undefined;
      const nombre = nombreCompleto?.split(' ')[0] ?? 'Miembro';
      const cuerpo = personalizar(campana.contenido, {
        nombre,
        vencimiento: 'próximamente',
        gimnasio: opciones?.nombreGym ?? 'tu gimnasio',
      });

      try {
        await notificationService.create({
          usuario_id,
          titulo: tituloBase,
          cuerpo,
          tipo: 'info',
          url_accion: '/comunicaciones',
        });
        enviados++;
      } catch {
        /* omitir fallos individuales */
      }
    }
    if (enviados > 0 && estaIntegrado && campana.creado_por) {
      await notificationService.create({
        usuario_id: campana.creado_por,
        titulo: `Campaña ${campana.nombre} enviada`,
        cuerpo: `La campaña se envió a ${enviados} contactos y la integración externa está activa.`,
        tipo: 'exito',
        url_accion: '/comunicaciones',
      });
    }

    const { error } = await supabase
      .from('campanas')
      .update({
        estado: 'enviada',
        enviados_count: enviados,
        programada_para: null,
      })
      .eq('id', campana.id);

    if (error) throw error;
    return { enviados };
  },
};
