// =============================================
// TIPOS TYPESCRIPT PARA GYMCRM PRO
// =============================================

// ---- ROLES ----
export type Rol = 'super_admin' | 'admin' | 'entrenador' | 'recepcionista' | 'miembro'

// ---- PERFIL DE USUARIO ----
export interface Perfil {
  id: string
  nombre_completo: string
  email: string
  telefono?: string
  url_avatar?: string
  rol: Rol
  gimnasio_id?: string
  esta_activo: boolean
  creado_en: string
  actualizado_en: string
}

// ---- GIMNASIO ----
export interface Gimnasio {
  id: string
  nombre: string
  url_logo?: string
  color_marca: string
  direccion?: string
  ciudad?: string
  pais: string
  telefono?: string
  email?: string
  zona_horaria: string
  capacidad_maxima: number
  esta_activo: boolean
  configuracion: Record<string, unknown>
  creado_en: string
}

// ---- MIEMBROS ----
export type EstadoMiembro = 'activo' | 'inactivo' | 'suspendido' | 'prospecto'
export type NivelFisico = 'principiante' | 'intermedio' | 'avanzado'
export type TierMiembro = 'bronce' | 'plata' | 'oro' | 'elite'
export type ObjetivoMiembro = 'perder_peso' | 'ganar_musculo' | 'resistencia' | 'flexibilidad' | 'rendimiento'

export interface Miembro {
  id: string
  perfil_id: string
  gimnasio_id: string
  codigo_miembro?: string
  estado: EstadoMiembro
  fecha_ingreso: string
  fecha_nacimiento?: string
  genero?: 'M' | 'F' | 'otro'
  direccion?: string
  documento_identidad?: string
  eps?: string
  arl?: string
  tipo_sangre?: string
  contacto_emergencia?: string
  telefono_emergencia?: string
  notas_medicas?: string
  objetivos?: ObjetivoMiembro[]
  nivel_fisico: NivelFisico
  entrenador_asignado?: string
  referido_por?: string
  puntos: number
  tier: TierMiembro
  notas?: string
  etiquetas?: string[]
  codigo_qr?: string
  metadata: Record<string, unknown>
  creado_en: string
  actualizado_en: string
}

export interface MiembroCompleto extends Miembro {
  nombre_completo: string
  nombres?: string
  apellidos?: string
  email: string
  telefono?: string
  url_avatar?: string
  estado_membresia?: EstadoMembresia
  inicio_membresia?: string
  fin_membresia?: string
  nombre_plan?: string
  precio_plan?: number
  plan_id?: string
  membresia_id?: string
  duracion_plan_dias?: number
  nombre_entrenador?: string
  total_visitas?: number
  ultima_visita?: string
  observaciones_internas?: string
  asistencias?: Asistencia[]
  pagos?: Pago[]
  medidas_corporales?: MedidaCorporal
  medidas_historial?: MedidaCorporal[]
}

// ---- PLANES Y MEMBRESÍAS ----
export interface Plan {
  id: string
  gimnasio_id?: string
  nombre: string
  descripcion?: string
  precio: number
  moneda: string
  duracion_dias: number
  caracteristicas?: string[]
  max_clases?: number
  esta_activo: boolean
  color: string
  orden: number
  creado_en: string
}

export type EstadoMembresia = 'activo' | 'vencido' | 'cancelado' | 'congelado' | 'pendiente'

export interface Membresia {
  id: string
  miembro_id: string
  plan_id: string
  gimnasio_id: string
  estado: EstadoMembresia
  fecha_inicio: string
  fecha_fin: string
  renovacion_auto: boolean
  descuento_pct: number
  codigo_promo?: string
  precio_pagado: number
  notas?: string
  creado_en: string
}

// ---- PAGOS ----
export type MetodoPago = 'efectivo' | 'tarjeta' | 'transferencia' | 'nequi' | 'daviplata' | 'wompi'
export type EstadoPago = 'pendiente' | 'completado' | 'fallido' | 'reembolsado'

export interface Pago {
  id: string
  membresia_id?: string
  miembro_id: string
  gimnasio_id: string
  monto: number
  moneda: string
  metodo?: MetodoPago
  estado: EstadoPago
  referencia?: string
  numero_factura?: string
  url_factura?: string
  pagado_en?: string
  notas?: string
  metadata: Record<string, unknown>
  creado_en: string
}

// ---- CLASES ----
export type IntensidadClase = 'baja' | 'media' | 'alta' | 'extrema'

export interface TipoClase {
  id: string
  gimnasio_id: string
  nombre: string
  descripcion?: string
  duracion_minutos: number
  color: string
  icono?: string
  intensidad: IntensidadClase
  es_virtual: boolean
  esta_activo: boolean
}

export interface HorarioClase {
  id: string
  gimnasio_id: string
  tipo_clase_id: string
  entrenador_id?: string
  sala?: string
  dias_semana: number[]
  hora_inicio: string
  capacidad_maxima: number
  esta_activo: boolean
  enlace_zoom?: string
  creado_en: string
}

export type EstadoSesion = 'programada' | 'en_progreso' | 'completada' | 'cancelada'

export interface SesionClase {
  id: string
  horario_id: string
  gimnasio_id: string
  fecha: string
  estado: EstadoSesion
  asistentes_count: number
  notas?: string
  creado_en: string
}

export type EstadoReserva = 'confirmada' | 'lista_espera' | 'cancelada' | 'asistio' | 'no_asistio'

export interface ReservaClase {
  id: string
  sesion_id: string
  miembro_id: string
  gimnasio_id: string
  estado: EstadoReserva
  hizo_checkin: boolean
  checkin_en?: string
  calificacion?: number
  comentario?: string
  reservado_en: string
}

// ---- ASISTENCIA ----
export type MetodoAsistencia = 'qr' | 'nfc' | 'manual' | 'pin' | 'biometrico'

export interface Asistencia {
  id: string
  miembro_id: string
  gimnasio_id: string
  entrada: string
  salida?: string
  sesion_id?: string
  metodo: MetodoAsistencia
  registrado_por?: string
}

// ---- ENTRENAMIENTO ----
export type EstadoPlanEntrenamiento = 'borrador' | 'activo' | 'completado' | 'archivado'

export interface PlanEntrenamiento {
  id: string
  miembro_id: string
  entrenador_id: string
  nombre: string
  descripcion?: string
  objetivo?: string
  semanas: number
  estado: EstadoPlanEntrenamiento
  fecha_inicio?: string
  fecha_fin?: string
  creado_en: string
}

export interface Ejercicio {
  id: string
  gimnasio_id?: string
  nombre: string
  grupo_muscular?: string[]
  equipo?: string[]
  dificultad?: string
  url_video?: string
  miniatura?: string
  instrucciones?: string
  es_global: boolean
}

// ---- MEDIDAS CORPORALES ----
export interface MedidaCorporal {
  id: string
  miembro_id: string
  fecha: string
  peso_kg?: number
  altura_cm?: number
  grasa_corporal?: number
  grasa_corporal_pct?: number
  masa_muscular?: number
  masa_muscular_kg?: number
  agua_corporal_pct?: number
  masa_osea_kg?: number
  grasa_visceral?: number
  metabolismo_basal?: number
  edad_corporal?: number
  imc?: number
  cintura_cm?: number
  cadera_cm?: number
  pecho_cm?: number
  brazo_cm?: number
  muslo_cm?: number
  notas?: string
  url_foto?: string
  registrado_por?: string
  creado_en: string
}

// ---- INVENTARIO ----
export interface Producto {
  id: string
  gimnasio_id: string
  nombre: string
  descripcion?: string
  categoria?: string
  sku?: string
  precio: number
  costo?: number
  stock: number
  stock_minimo: number
  url_imagen?: string
  esta_activo: boolean
  creado_en: string
}

// ---- LEADS / CRM PIPELINE ----
export type FuenteLead = 'web' | 'instagram' | 'facebook' | 'referido' | 'presencial' | 'whatsapp' | 'google' | 'otro'
export type EstadoLead = 'nuevo' | 'contactado' | 'visita_agendada' | 'visito' | 'convertido' | 'perdido'

export interface Lead {
  id: string
  gimnasio_id: string
  nombre_completo: string
  email?: string
  telefono?: string
  fuente?: FuenteLead
  estado: EstadoLead
  asignado_a?: string
  interesado_en?: string
  notas?: string
  ultimo_contacto?: string
  fecha_visita?: string
  convertido_en?: string
  miembro_id?: string
  etiquetas?: string[]
  creado_en: string
}

// ---- NOTIFICACIONES ----
export interface Notificacion {
  id: string
  usuario_id: string
  titulo: string
  cuerpo?: string
  tipo?: string
  leida: boolean
  url_accion?: string
  creado_en: string
}

// ---- GAMIFICACIÓN ----
export interface Logro {
  id: string
  gimnasio_id?: string
  nombre: string
  descripcion?: string
  icono?: string
  puntos: number
  condicion?: Record<string, unknown>
  esta_activo: boolean
}

export interface LogroMiembro {
  id: string
  miembro_id: string
  logro_id: string
  ganado_en: string
}

// ---- CAMPAÑAS ----
export type TipoCampana = 'email' | 'whatsapp' | 'sms' | 'push'
export type EstadoCampana = 'borrador' | 'programada' | 'enviada' | 'cancelada'

export interface Campana {
  id: string
  gimnasio_id: string
  nombre: string
  tipo: TipoCampana
  estado: EstadoCampana
  asunto?: string
  contenido: string
  segmento: Record<string, unknown>
  programada_para?: string
  enviados_count: number
  aperturas_count: number
  clics_count: number
  creado_por?: string
  creado_en: string
}

// ---- RESPUESTAS API ----
export interface RespuestaApi<T> {
  datos?: T
  error?: string
  mensaje?: string
}

// ---- FILTROS COMUNES ----
export interface FiltrosMiembros {
  busqueda?: string
  estado?: EstadoMiembro
  plan?: string
  entrenador?: string
  nivel_churn?: 'bajo' | 'medio' | 'alto'
  etiquetas?: string[]
  desde?: string
  hasta?: string
  pagina?: number
  por_pagina?: number
  orden?: string
  direccion?: 'asc' | 'desc'
}

export interface FiltrosPagos {
  busqueda?: string
  estado?: EstadoPago
  metodo?: MetodoPago
  desde?: string
  hasta?: string
  pagina?: number
  por_pagina?: number
}

// ---- MÉTRICAS DEL DASHBOARD ----
export interface MetricasDashboard {
  miembros_activos: number
  miembros_activos_tendencia: number
  ingresos_mes: number
  ingresos_mes_tendencia: number
  asistencia_hoy: number
  asistencia_hoy_tendencia: number
  riesgo_churn: number
  riesgo_churn_tendencia: number
}

export interface PuntoGrafica {
  fecha: string
  ingresos: number
  asistencia: number
}
