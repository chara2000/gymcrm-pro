/**
 * 🗝️ Claves de caché centralizadas para React Query
 *
 * Usa funciones factory para garantizar unicidad y permitir invalidación
 * granular (p.ej. invalidar solo los planes de un gimnasio específico).
 *
 * Patrón: ['entidad', gimnasioId?, subRecurso?, id?]
 */

export const queryKeys = {
  // ── Gimnasio / Configuración ──────────────────────────────────────────────
  gym: {
    all: ['gym'] as const,
    byId: (id: string) => ['gym', id] as const,
    config: (id: string) => ['gym', id, 'config'] as const,
  },

  // ── Planes de membresía ───────────────────────────────────────────────────
  planes: {
    all: ['planes'] as const,
    byGym: (gimnasioId: string) => ['planes', gimnasioId] as const,
  },

  // ── Entrenadores ──────────────────────────────────────────────────────────
  trainers: {
    all: ['trainers'] as const,
    byGym: (gimnasioId: string) => ['trainers', gimnasioId] as const,
    byId: (id: string) => ['trainers', 'detail', id] as const,
  },

  // ── Tipos de clase ────────────────────────────────────────────────────────
  tiposClase: {
    all: ['tipos-clase'] as const,
    activos: () => ['tipos-clase', 'activos'] as const,
    byGym: (gimnasioId: string) => ['tipos-clase', gimnasioId] as const,
  },

  // ── Miembros ──────────────────────────────────────────────────────────────
  miembros: {
    all: ['miembros'] as const,
    byGym: (gimnasioId: string) => ['miembros', gimnasioId] as const,
    byId: (id: string) => ['miembros', 'detail', id] as const,
  },

  // ── Asistencias ───────────────────────────────────────────────────────────
  asistencias: {
    all: ['asistencias'] as const,
    byGym: (gimnasioId: string) => ['asistencias', gimnasioId] as const,
  },

  // ── Pagos ─────────────────────────────────────────────────────────────────
  pagos: {
    all: ['pagos'] as const,
    byGym: (gimnasioId: string) => ['pagos', gimnasioId] as const,
  },

  // ── Sesiones de clase ─────────────────────────────────────────────────────
  sesionesClase: {
    all: ['sesiones-clase'] as const,
    byGym: (gimnasioId: string) => ['sesiones-clase', gimnasioId] as const,
  },

  // ── Reportes / KPIs ───────────────────────────────────────────────────────
  reportes: {
    financieros: (gimnasioId: string) => ['reportes-financieros', gimnasioId] as const,
    kpis: (gimnasioId: string) => ['reportes-kpis', gimnasioId] as const,
    ingresosMes: (gimnasioId: string) => ['reportes-ingresos-mes', gimnasioId] as const,
  },

  // ── Facturas ──────────────────────────────────────────────────────────────
  facturas: {
    all: ['facturas'] as const,
    metricas: ['facturas-metricas'] as const,
  },
} as const
