import { crearClienteSupabase } from '@/lib/supabase/cliente';
import type { Gimnasio } from '@/lib/tipos';
import {
  CONFIG_DEFAULT,
  INTEGRACIONES_META,
  type GymConfiguracion,
  type IntegracionConfig,
  type IntegracionId,
  type PlantillaMensaje,
} from '../types';

const supabase = crearClienteSupabase();

export type CanalPlantilla = 'whatsapp' | 'email';

function normalizePlantillaItem(t: unknown, index: number): PlantillaMensaje | null {
  if (!t || typeof t !== 'object') return null;
  const o = t as Record<string, unknown>;
  const nombre = String(o.nombre ?? o.name ?? o.titulo ?? '').trim();
  const cuerpo = String(o.cuerpo ?? o.body ?? o.contenido ?? o.text ?? '').trim();
  if (!nombre && !cuerpo) return null;
  return {
    id: String(o.id ?? `tpl-${index}-${Date.now()}`),
    nombre: nombre || 'Sin nombre',
    cuerpo: cuerpo || '',
  };
}

export function normalizePlantillasArray(
  raw: unknown,
  fallback: PlantillaMensaje[] = []
): PlantillaMensaje[] {
  if (!Array.isArray(raw)) return [...fallback];
  const parsed = raw
    .map((t, i) => normalizePlantillaItem(t, i))
    .filter((t): t is PlantillaMensaje => t !== null);
  return parsed.length > 0 ? parsed : [...fallback];
}

function deepMergeConfig(
  base: GymConfiguracion,
  raw: Record<string, unknown> | null | undefined
): GymConfiguracion {
  if (!raw || typeof raw !== 'object') return structuredClone(base);

  const baseHorarios = base.horarios ?? CONFIG_DEFAULT.horarios!;
  const baseFiscal = base.fiscal ?? CONFIG_DEFAULT.fiscal!;
  const baseNotificaciones = base.notificaciones ?? CONFIG_DEFAULT.notificaciones!;
  const baseEventos = base.eventos ?? CONFIG_DEFAULT.eventos!;

  const integraciones: GymConfiguracion['integraciones'] = { ...base.integraciones };
  const rawInt = raw.integraciones as Record<string, IntegracionConfig> | undefined;
  if (rawInt) {
    for (const meta of INTEGRACIONES_META) {
      integraciones[meta.id] = {
        ...base.integraciones?.[meta.id],
        ...rawInt[meta.id],
        api_key: undefined,
      };
    }
  }

  return {
    ...base,
    ...raw,
    horarios: { ...baseHorarios, ...(raw.horarios as object) },
    fiscal: { ...baseFiscal, ...(raw.fiscal as object) },
    notificaciones: { ...baseNotificaciones, ...(raw.notificaciones as object) },
    eventos: { ...baseEventos, ...(raw.eventos as object) },
    integraciones,
    plantillas_whatsapp: normalizePlantillasArray(
      raw.plantillas_whatsapp ??
        raw.plantillasWhatsApp ??
        (raw.comunicaciones as Record<string, unknown> | undefined)?.plantillas_whatsapp,
      base.plantillas_whatsapp ?? []
    ),
    plantillas_email: normalizePlantillasArray(
      raw.plantillas_email ??
        raw.plantillasEmail ??
        (raw.comunicaciones as Record<string, unknown> | undefined)?.plantillas_email,
      base.plantillas_email ?? []
    ),
    sedes: Array.isArray(raw.sedes) ? (raw.sedes as GymConfiguracion['sedes']) : base.sedes,
  };
}

function mergePartialConfig(
  current: GymConfiguracion,
  partial: Partial<GymConfiguracion>
): GymConfiguracion {
  const next = { ...current, ...partial };
  if (partial.horarios) next.horarios = { ...current.horarios, ...partial.horarios };
  if (partial.fiscal) next.fiscal = { ...current.fiscal, ...partial.fiscal };
  if (partial.notificaciones)
    next.notificaciones = { ...current.notificaciones, ...partial.notificaciones };
  if (partial.eventos) next.eventos = { ...current.eventos, ...partial.eventos };
  if (partial.integraciones) {
    next.integraciones = { ...current.integraciones };
    for (const [key, val] of Object.entries(partial.integraciones)) {
      const id = key as IntegracionId;
      const prev = current.integraciones?.[id] ?? {};
      const merged = { ...prev, ...val };
      if (val?.api_key?.trim()) {
        merged.api_key_configurada = true;
        delete merged.api_key;
      }
      next.integraciones![id] = merged;
    }
  }
  if (partial.plantillas_whatsapp) next.plantillas_whatsapp = partial.plantillas_whatsapp;
  if (partial.plantillas_email) next.plantillas_email = partial.plantillas_email;
  if (partial.sedes) next.sedes = partial.sedes;
  return next;
}

export const settingsService = {
  async getGym(gimnasio_id: string): Promise<Gimnasio & { config: GymConfiguracion }> {
    const { data, error } = await supabase
      .from('gimnasios')
      .select('*')
      .eq('id', gimnasio_id)
      .single();

    if (error) throw error;
    const gym = data as Gimnasio;
    const raw = gym.configuracion as Record<string, unknown> | null;
    const isEmpty = !raw || Object.keys(raw).length === 0;

    const config = deepMergeConfig(CONFIG_DEFAULT, raw);

    if (isEmpty) {
      try {
        await supabase.from('gimnasios').update({ configuracion: config }).eq('id', gimnasio_id);
      } catch {
        /* Sin permiso de escritura: igual devolvemos config por defecto en memoria */
      }
    }

    return { ...gym, config };
  },

  async getPlantillas(gimnasio_id: string, canal: CanalPlantilla): Promise<PlantillaMensaje[]> {
    const { config } = await this.getGym(gimnasio_id);
    if (canal === 'whatsapp') return config.plantillas_whatsapp ?? [];
    return config.plantillas_email ?? [];
  },

  async savePlantillas(
    gimnasio_id: string,
    canal: CanalPlantilla,
    plantillas: PlantillaMensaje[]
  ): Promise<PlantillaMensaje[]> {
    const normalizadas = normalizePlantillasArray(plantillas, []);
    const key = canal === 'whatsapp' ? 'plantillas_whatsapp' : 'plantillas_email';
    const config = await this.patchConfig(gimnasio_id, { [key]: normalizadas });
    return canal === 'whatsapp' ? config.plantillas_whatsapp ?? [] : config.plantillas_email ?? [];
  },

  async updateGym(
    gimnasio_id: string,
    patch: Partial<
      Pick<
        Gimnasio,
        | 'nombre'
        | 'direccion'
        | 'ciudad'
        | 'pais'
        | 'telefono'
        | 'email'
        | 'zona_horaria'
        | 'capacidad_maxima'
        | 'color_marca'
        | 'url_logo'
      >
    >
  ): Promise<Gimnasio> {
    const { data, error } = await supabase
      .from('gimnasios')
      .update(patch)
      .eq('id', gimnasio_id)
      .select()
      .single();

    if (error) throw error;
    return data as Gimnasio;
  },

  async updateConfig(gimnasio_id: string, config: GymConfiguracion): Promise<GymConfiguracion> {
    const sanitized = structuredClone(config);
    if (sanitized.integraciones) {
      for (const key of Object.keys(sanitized.integraciones) as IntegracionId[]) {
        const item = sanitized.integraciones[key];
        if (item?.api_key) {
          item.api_key_configurada = true;
          delete item.api_key;
        }
      }
    }

    const { data, error } = await supabase
      .from('gimnasios')
      .update({ configuracion: sanitized })
      .eq('id', gimnasio_id)
      .select('configuracion')
      .single();

    if (error) throw error;
    return deepMergeConfig(CONFIG_DEFAULT, data?.configuracion as Record<string, unknown>);
  },

  async patchConfig(
    gimnasio_id: string,
    partial: Partial<GymConfiguracion>
  ): Promise<GymConfiguracion> {
    const { config } = await this.getGym(gimnasio_id);
    const merged = mergePartialConfig(config, partial);
    if (partial.nit !== undefined) merged.nit = partial.nit;
    return this.updateConfig(gimnasio_id, merged);
  },

  async setIntegracion(
    gimnasio_id: string,
    id: IntegracionId,
    patch: Partial<IntegracionConfig>
  ): Promise<GymConfiguracion> {
    const { config } = await this.getGym(gimnasio_id);
    const actual = config.integraciones?.[id] ?? { conectado: false };
    return this.patchConfig(gimnasio_id, {
      integraciones: {
        ...config.integraciones,
        [id]: { ...actual, ...patch },
      },
    });
  },

  async getRoleCounts(gimnasio_id: string): Promise<Record<string, number>> {
    const { data, error } = await supabase
      .from('perfiles')
      .select('rol')
      .eq('gimnasio_id', gimnasio_id)
      .eq('esta_activo', true);

    if (error) throw error;
    const counts: Record<string, number> = {};
    for (const p of data ?? []) {
      const r = p.rol as string;
      counts[r] = (counts[r] ?? 0) + 1;
    }
    return counts;
  },

  getEstadoIntegracion(integ?: IntegracionConfig): string {
    if (!integ) return 'Sin configurar';
    if (integ.conectado && integ.api_key_configurada) return 'API configurada · Activo';
    if (integ.conectado && integ.instancia) return `${integ.instancia} · Conectado`;
    if (integ.conectado) return 'Conectado';
    return 'Sin conectar';
  },

  /** Super-admin: crear un nuevo gimnasio desde cero */
  async crearGimnasio(payload: {
    nombre: string;
    ciudad?: string;
    pais?: string;
    email?: string;
    telefono?: string;
    direccion?: string;
    zona_horaria?: string;
    capacidad_maxima?: number;
    color_marca?: string;
  }) {
    const { data, error } = await supabase
      .from('gimnasios')
      .insert({
        nombre: payload.nombre,
        ciudad: payload.ciudad || null,
        pais: payload.pais || 'Colombia',
        email: payload.email || null,
        telefono: payload.telefono || null,
        direccion: payload.direccion || null,
        zona_horaria: payload.zona_horaria || 'America/Bogota',
        capacidad_maxima: payload.capacidad_maxima || 100,
        color_marca: payload.color_marca || '#E8FF00',
        esta_activo: true,
        configuracion: {},
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /** Super-admin: listar todos los gimnasios del sistema */
  async getAllGimnasios() {
    const { data, error } = await supabase
      .from('gimnasios')
      .select('id, nombre, ciudad, pais, email, telefono, esta_activo, creado_en, capacidad_maxima, color_marca')
      .order('creado_en', { ascending: false });

    if (error) throw error;
    return data ?? [];
  },
};
