import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { membresiaEnMora } from '@/lib/mora';

function hoyISO(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Sincroniza membresías vencidas y estados de miembro según mora real en BD.
 * - Membresía activa con fecha_fin pasada → estado `vencido`
 * - Miembro en mora (vencido / pago pendiente) y estaba `activo` → `inactivo`
 */
export async function sincronizarMoraGimnasio(gimnasio_id: string): Promise<void> {
  const supabase = crearClienteSupabase();
  const hoy = hoyISO();

  await supabase
    .from('membresias')
    .update({ estado: 'vencido' })
    .eq('gimnasio_id', gimnasio_id)
    .in('estado', ['activo', 'pendiente'])
    .lt('fecha_fin', hoy)
    .is('deleted_at', null);

  const morosoIds = new Set<string>();

  const { data: pagosPend } = await supabase
    .from('pagos')
    .select('miembro_id')
    .eq('gimnasio_id', gimnasio_id)
    .eq('estado', 'pendiente')
    .is('deleted_at', null);

  for (const p of pagosPend ?? []) {
    if (p.miembro_id) morosoIds.add(p.miembro_id);
  }

  const { data: membresias } = await supabase
    .from('membresias')
    .select('miembro_id, estado, estado_pago, fecha_fin')
    .eq('gimnasio_id', gimnasio_id)
    .is('deleted_at', null);

  for (const m of membresias ?? []) {
    if (membresiaEnMora(m)) morosoIds.add(m.miembro_id);
  }

  if (morosoIds.size === 0) return;

  await supabase
    .from('miembros')
    .update({ estado: 'inactivo' })
    .eq('gimnasio_id', gimnasio_id)
    .in('id', Array.from(morosoIds))
    .eq('estado', 'activo')
    .is('deleted_at', null);
}

/** Tras un cobro exitoso: miembro vuelve a activo. */
export async function activarMiembroTrasCobro(miembro_id: string): Promise<void> {
  const supabase = crearClienteSupabase();
  await supabase
    .from('miembros')
    .update({ estado: 'activo' })
    .eq('id', miembro_id)
    .is('deleted_at', null);
}
