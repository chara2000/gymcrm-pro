/** Utilidades alineadas con el esquema real de Supabase (membresias + pagos). */

export function diasMoraDesde(fechaRef: string | null | undefined): number {
  if (!fechaRef) return 0;
  const ref = fechaRef.includes('T') ? new Date(fechaRef) : new Date(`${fechaRef}T12:00:00`);
  const diff = Date.now() - ref.getTime();
  return Math.max(0, Math.floor(diff / 86400000));
}

export function estadoPagoAlDia(estado_pago: string | null | undefined): boolean {
  const ep = (estado_pago || '').toLowerCase();
  return ep === 'pagado' || ep === 'completado';
}

function fechaFinVencida(fecha_fin: string | null | undefined): boolean {
  if (!fecha_fin) return false;
  const fin = new Date(`${fecha_fin}T23:59:59`);
  return fin < new Date();
}

/**
 * ¿Debe figurar en morosos / pasar a inactivo?
 * BD membresias.estado: activo | vencido | cancelado | congelado | pendiente
 * BD membresias.estado_pago: pendiente | pagado | completado
 */
export function membresiaEnMora(m: {
  estado?: string | null;
  estado_pago?: string | null;
  fecha_fin?: string | null;
}): boolean {
  const est = (m.estado || '').toLowerCase();
  const ep = (m.estado_pago || '').toLowerCase();

  if (est === 'cancelado' || est === 'congelado') return false;

  if (ep === 'pendiente') return true;
  if (est === 'vencido' || est === 'pendiente') return true;

  if (fechaFinVencida(m.fecha_fin)) return true;

  return false;
}

/** Etiqueta para la tabla de morosos. */
export function etiquetaMora(m: {
  estado?: string | null;
  estado_pago?: string | null;
}): string {
  const ep = (m.estado_pago || '').toLowerCase();
  const est = (m.estado || '').toLowerCase();
  if (ep === 'pendiente') return 'PAGO PENDIENTE';
  if (est === 'vencido') return 'VENCIDO';
  if (est === 'pendiente') return 'PENDIENTE';
  return 'EN MORA';
}
