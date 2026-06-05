export interface PlantillaMensaje {
  id: string;
  nombre: string;
  cuerpo: string;
}

export interface SedeConfig {
  id: string;
  nombre: string;
  direccion?: string;
  ciudad?: string;
  telefono?: string;
  es_principal?: boolean;
}

export type IntegracionId =
  | 'whatsapp'
  | 'email'
  | 'wompi'
  | 'nequi'
  | 'sms'
  | 'meta_ads'
  | 'google_calendar';

export interface IntegracionConfig {
  conectado: boolean;
  instancia?: string;
  proveedor?: string;
  api_key_configurada?: boolean;
  /** Solo en formulario; al guardar se marca api_key_configurada si tiene valor */
  api_key?: string;
  notas?: string;
}

export interface EventoNotificacionConfig {
  activo: boolean;
  canales: string;
}

export interface GymConfiguracion {
  nit?: string;
  horarios?: {
    semana: string;
    sabado: string;
    domingo: string;
    apertura?: string;
    cierre?: string;
  };
  fiscal?: {
    moneda: string;
    iva: number;
    prefijo_factura: string;
    resolucion_dian: string;
    rango_desde?: number;
    rango_hasta?: number;
  };
  notificaciones?: {
    email_activo: boolean;
    sms_activo: boolean;
    push_activo: boolean;
    recordatorio_pago: boolean;
    alerta_mora: boolean;
    alerta_stock: boolean;
  };
  eventos?: Record<string, EventoNotificacionConfig>;
  integraciones?: Partial<Record<IntegracionId, IntegracionConfig>>;
  plantillas_whatsapp?: PlantillaMensaje[];
  plantillas_email?: PlantillaMensaje[];
  sedes?: SedeConfig[];
  creditos_mensajeria?: number;
}

export const INTEGRACIONES_META: {
  id: IntegracionId;
  nombre: string;
  icono: string;
  proveedorDefault: string;
  color: string;
}[] = [
  { id: 'whatsapp', nombre: 'WhatsApp Business', icono: '💬', proveedorDefault: '360Dialog', color: 'text-brand-terciario' },
  { id: 'email', nombre: 'Resend Email', icono: '📧', proveedorDefault: 'Resend', color: 'text-info' },
  { id: 'wompi', nombre: 'Wompi Pagos', icono: '💳', proveedorDefault: 'Wompi', color: 'text-exito' },
  { id: 'nequi', nombre: 'Nequi', icono: '📱', proveedorDefault: 'Nequi', color: 'text-brand-cuaternario' },
  { id: 'sms', nombre: 'SMS / Twilio', icono: '📲', proveedorDefault: 'Twilio', color: 'text-advertencia' },
  { id: 'meta_ads', nombre: 'Meta Ads', icono: '📊', proveedorDefault: 'Meta', color: 'text-peligro' },
  { id: 'google_calendar', nombre: 'Google Calendar', icono: '🗓', proveedorDefault: 'Google', color: 'text-white/60' },
];

export const EVENTOS_NOTIFICACION_DEFAULT: { id: string; nombre: string; canales: string }[] = [
  { id: 'nuevo_miembro', nombre: 'Nuevo miembro registrado', canales: 'Email + WhatsApp' },
  { id: 'pago_recibido', nombre: 'Pago recibido', canales: 'Email' },
  { id: 'membresia_por_vencer', nombre: 'Membresía por vencer (7 días)', canales: 'WhatsApp + SMS' },
  { id: 'riesgo_abandono', nombre: 'Miembro en riesgo de abandono', canales: 'Email' },
  { id: 'stock_bajo', nombre: 'Stock bajo en inventario', canales: 'Email' },
  { id: 'error_cobro', nombre: 'Error en cobro automático', canales: 'Email + SMS' },
  { id: 'nuevo_lead', nombre: 'Nuevo lead recibido', canales: 'WhatsApp' },
  { id: 'reporte_diario', nombre: 'Reporte diario automático', canales: 'Email' },
];

export const CONFIG_DEFAULT: GymConfiguracion = {
  nit: '',
  horarios: {
    semana: '05:00 — 22:00',
    sabado: '06:00 — 20:00',
    domingo: '08:00 — 14:00',
    apertura: '05:00',
    cierre: '22:00',
  },
  fiscal: {
    moneda: 'COP',
    iva: 19,
    prefijo_factura: 'FAC-',
    resolucion_dian: '',
    rango_desde: 1,
    rango_hasta: 5000,
  },
  notificaciones: {
    email_activo: true,
    sms_activo: false,
    push_activo: true,
    recordatorio_pago: true,
    alerta_mora: true,
    alerta_stock: true,
  },
  eventos: Object.fromEntries(
    EVENTOS_NOTIFICACION_DEFAULT.map((e, i) => [
      e.id,
      { activo: i < 6, canales: e.canales },
    ])
  ),
  integraciones: {
    whatsapp: { conectado: false, instancia: '', proveedor: '360Dialog' },
    email: { conectado: false, proveedor: 'Resend' },
    wompi: { conectado: false, proveedor: 'Wompi' },
    nequi: { conectado: false },
    sms: { conectado: false, proveedor: 'Twilio' },
    meta_ads: { conectado: false },
    google_calendar: { conectado: false },
  },
  plantillas_whatsapp: [
    {
      id: 'tpl-bienvenida',
      nombre: 'Bienvenida',
      cuerpo:
        '¡Hola {{nombre}}! Bienvenido a nuestro gimnasio. Estamos felices de tenerte en el equipo.',
    },
    {
      id: 'tpl-pago',
      nombre: 'Recordatorio Pago',
      cuerpo:
        'Hola {{nombre}}, te recordamos que tu membresía vence el {{vencimiento}}. Renueva para seguir entrenando.',
    },
    {
      id: 'tpl-cumple',
      nombre: 'Promoción Cumpleaños',
      cuerpo: '¡Feliz cumpleaños {{nombre}}! Pasa por recepción y reclama tu regalo especial.',
    },
  ],
  plantillas_email: [
    {
      id: 'tpl-email-bienvenida',
      nombre: 'Bienvenida Email',
      cuerpo: 'Hola {{nombre}}, gracias por unirte. Aquí tienes los detalles de tu plan.',
    },
  ],
  sedes: [],
  creditos_mensajeria: 1000,
};
