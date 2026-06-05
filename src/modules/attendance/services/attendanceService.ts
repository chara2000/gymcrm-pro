import { crearClienteSupabase } from '@/lib/supabase/cliente';
import { AttendanceStats } from '../types';

type MetodoEntradaUI = 'qr' | 'finger' | 'face' | 'manual' | 'nfc' | 'pin' | 'biometrico';
type MetodoEntradaBD = 'qr' | 'nfc' | 'manual' | 'pin' | 'biometrico';

function mapMetodoAsistencia(metodo: MetodoEntradaUI): MetodoEntradaBD {
  if (metodo === 'finger' || metodo === 'face') return 'biometrico';
  if (metodo === 'nfc' || metodo === 'pin' || metodo === 'biometrico') return metodo;
  if (metodo === 'qr' || metodo === 'manual') return metodo;
  return 'manual';
}

export const attendanceService = {
  async registerCheckIn(codigoMiembro: string, gimnasio_id: string, metodo: MetodoEntradaUI = 'qr') {
    const supabase = crearClienteSupabase();

    // 1. Validar miembro
    const { data: miembro, error: miembroErr } = await supabase
      .from('miembros')
      .select('id, perfil_id, estado, codigo_miembro, nombre_completo, nombres, apellidos, foto_perfil, gimnasio_id, total_visitas')
      .eq('codigo_miembro', codigoMiembro)
      .eq('gimnasio_id', gimnasio_id)
      .single();

    if (miembroErr || !miembro) {
      await supabase.from('logs_auditoria').insert({
        accion: 'ACCESS_DENIED',
        modulo: 'asistencia',
        detalles: { gimnasio_id, codigo: codigoMiembro, exito: false, razon: 'Miembro no encontrado' }
      }).catch(() => {});
      throw new Error('Miembro no encontrado');
    }

    if (miembro.estado !== 'activo') {
      await supabase.from('logs_auditoria').insert({
        accion: 'ACCESS_DENIED',
        modulo: 'asistencia',
        usuario_id: miembro.perfil_id,
        detalles: { gimnasio_id, codigo: codigoMiembro, exito: false, razon: 'Membresía inactiva o en mora', nombre: miembro.nombre_completo }
      }).catch(() => {});
      throw new Error('Membresía inactiva o en mora');
    }

    // 2. Obtener datos reales de membresía en paralelo (plan + vencimiento + visitas del mes)
    const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
    const [membresiaResult, visitasMesResult] = await Promise.all([
      supabase
        .from('membresias')
        .select('fecha_fin, planes(nombre)')
        .eq('miembro_id', miembro.id)
        .eq('estado', 'activo')
        .order('fecha_fin', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('asistencias')
        .select('*', { count: 'exact', head: true })
        .eq('miembro_id', miembro.id)
        .gte('entrada', inicioMes),
    ]);

    const membresia = membresiaResult.data;
    const visitasMes = visitasMesResult.count ?? 0;
    const diasRestantes = membresia?.fecha_fin
      ? Math.ceil((new Date(membresia.fecha_fin).getTime() - Date.now()) / 86400000)
      : null;

    // 3. Auto-checkout de sesiones activas anteriores del mismo miembro hoy para evitar solapamientos
    // Solo cerramos sesiones del día actual (máx 24h atrás) para no generar permanencias absurdas
    try {
      const hace24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      await supabase
        .from('asistencias')
        .update({ salida: new Date().toISOString() })
        .eq('miembro_id', miembro.id)
        .is('salida', null)
        .gte('entrada', hace24h);
    } catch (e) {
      console.error('Error auto-checkout:', e);
    }

    // Registrar asistencia — el trigger BD actualiza total_visitas automáticamente
    const { data, error } = await supabase
      .from('asistencias')
      .insert({
        miembro_id: miembro.id,
        gimnasio_id: gimnasio_id,
        entrada: new Date().toISOString(),
        metodo: mapMetodoAsistencia(metodo)
      })
      .select()
      .single();

    if (error) throw error;

    // 4. Auditoría
    if (miembro.perfil_id) {
      await supabase.from('logs_auditoria').insert({
        accion: 'CHECK_IN',
        modulo: 'asistencia',
        usuario_id: miembro.perfil_id,
        detalles: { codigo: codigoMiembro, exito: true }
      }).then(() => {}).catch(() => {});
    }

    return {
      data,
      miembro: {
        ...miembro,
        nombre_plan: (membresia?.planes as any)?.nombre ?? null,
        dias_restantes: diasRestantes,
        visitas_mes: visitasMes + 1, // +1 por la visita recién registrada
        total_visitas: (miembro.total_visitas ?? 0) + 1,
      },
    };
  },

  async registerCheckOut(codigoMiembro: string, gimnasio_id: string, metodo: 'qr' | 'finger' | 'face' = 'qr') {
    const supabase = crearClienteSupabase();

    const { data: miembro, error: miembroErr } = await supabase
      .from('miembros')
      .select('id, perfil_id, estado, codigo_miembro, nombre_completo, nombres, apellidos, foto_perfil')
      .eq('codigo_miembro', codigoMiembro)
      .eq('gimnasio_id', gimnasio_id)
      .single();

    if (miembroErr || !miembro) {
      await supabase.from('logs_auditoria').insert({
        accion: 'ACCESS_DENIED',
        modulo: 'asistencia',
        detalles: { gimnasio_id, codigo: codigoMiembro, exito: false, razon: 'Check-out: Miembro no encontrado' }
      }).catch(() => {});
      throw new Error('Miembro no encontrado');
    }

    // Buscar el último check-in activo (sin salida)
    const { data: asistencia, error: asisErr } = await supabase
      .from('asistencias')
      .select('*')
      .eq('miembro_id', miembro.id)
      .is('salida', null)
      .order('entrada', { ascending: false })
      .limit(1)
      .single();

    if (asisErr || !asistencia) throw new Error('No hay un check-in activo para este miembro');

    // Cerrar todas las asistencias activas pendientes de este miembro hoy para evitar duplicados en el aforo
    const { data, error } = await supabase
      .from('asistencias')
      .update({ salida: new Date().toISOString() })
      .eq('miembro_id', miembro.id)
      .is('salida', null)
      .select();

    if (error) throw error;

    if (miembro.perfil_id) {
      await supabase.from('logs_auditoria').insert({
        accion: 'CHECK_OUT',
        modulo: 'asistencia',
        usuario_id: miembro.perfil_id,
        detalles: { codigo: codigoMiembro, exito: true }
      }).then(() => {}).catch(() => {});
    }

    return { data, miembro };
  },

  async getTodayStats(gimnasio_id?: string) {
    const supabase = crearClienteSupabase();
    const localNow = new Date(Date.now() - 5 * 60 * 60 * 1000);
    const hoyStr = localNow.toISOString().split('T')[0];

    let query = supabase
      .from('asistencias')
      .select('miembro_id')
      .gte('entrada', `${hoyStr}T00:00:00-05:00`)
      .not('salida', 'is', null);

    if (gimnasio_id) {
      query = query.eq('gimnasio_id', gimnasio_id);
    }

    const { data } = await query;
    return data ? new Set(data.map((d: any) => d.miembro_id)).size : 0;
  },

  async getRecent(gimnasio_id: string, limit: number = 8) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('asistencias')
      .select(`
        id, entrada, salida, metodo, gimnasio_id, miembro_id,
        miembro:miembros(
          id, nombre_completo, nombres, apellidos, foto_perfil, codigo_miembro, codigo_qr, estado,
          perfil:perfiles!miembros_perfil_id_fkey(nombre_completo, url_avatar)
        )
      `)
      .eq('gimnasio_id', gimnasio_id)
      .order('entrada', { ascending: false })
      .limit(limit);

    if (error) throw error;

    // Resolver nombre desde perfiles si miembro.nombre_completo es null
    return (data || []).map((row: any) => {
      const m = Array.isArray(row.miembro) ? row.miembro[0] : row.miembro;
      const perfil = Array.isArray(m?.perfil) ? m?.perfil[0] : m?.perfil;
      return {
        ...row,
        miembro: m ? {
          ...m,
          nombre_completo: m.nombre_completo || perfil?.nombre_completo || 'Sin nombre',
          foto_perfil: m.foto_perfil || perfil?.url_avatar || null,
        } : null,
      };
    });
  },

  async getStats(gimnasio_id: string): Promise<AttendanceStats> {
    const supabase = crearClienteSupabase();
    
    // Configurar fechas para zona horaria de Colombia (UTC-5) de forma robusta
    const now = new Date();
    // Desplazar el tiempo UTC a la hora local de Colombia (UTC-5)
    const localNow = new Date(now.getTime() - 5 * 60 * 60 * 1000);
    const hoyStr = localNow.toISOString().split('T')[0];
    
    const ayerLocal = new Date(localNow.getTime() - 24 * 60 * 60 * 1000);
    const ayerStr = ayerLocal.toISOString().split('T')[0];
    
    const hace7Dias = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    
    const inicioHoyUTC = new Date(`${hoyStr}T00:00:00-05:00`).toISOString();
    const inicioAyerUTC = new Date(`${ayerStr}T00:00:00-05:00`).toISOString();
    
    // Ejecutar Auto-Checkout masivo silencioso (fondo) para sesiones antiguas olvidadas
    // Se les asigna una salida falsa de 2 horas después de su entrada para no dañar los promedios
    setTimeout(async () => {
      try {
        // 1. Obtener la hora de cierre del gimnasio
        const { data: gymConfig } = await supabase.from('gimnasios').select('configuracion').eq('id', gimnasio_id).single();
        const config = gymConfig?.configuracion as any;
        const horaCierre = config?.horarios?.cierre || '22:00'; // formato HH:mm
        
        // 2. Determinar el límite de tiempo para cerrar
        const now = new Date();
        const hoyDateStr = new Date(now.getTime() - 5 * 60 * 60 * 1000).toISOString().split('T')[0];
        const cierreStrUTC = new Date(`${hoyDateStr}T${horaCierre}:00-05:00`);
        
        let ltEntrada = inicioHoyUTC; // Por defecto cierra todo lo del día anterior
        
        // Si la hora actual real supera la hora de cierre, cerramos todo lo que entró antes del cierre
        if (now > cierreStrUTC) {
          ltEntrada = cierreStrUTC.toISOString();
        }

        const { data: abandonadas } = await supabase
          .from('asistencias')
          .select('id, entrada')
          .eq('gimnasio_id', gimnasio_id)
          .is('salida', null)
          .lt('entrada', ltEntrada);
          
        if (abandonadas && abandonadas.length > 0) {
          const updates = abandonadas.map((a: any) => {
            const salidaFalsa = new Date(new Date(a.entrada).getTime() + 2 * 60 * 60 * 1000).toISOString();
            return supabase.from('asistencias').update({ salida: salidaFalsa }).eq('id', a.id);
          });
          await Promise.allSettled(updates);

          // Generar notificación para administradores
          const { data: admins } = await supabase
            .from('perfiles')
            .select('id')
            .eq('gimnasio_id', gimnasio_id)
            .in('rol', ['admin', 'super_admin']);

          if (admins && admins.length > 0) {
            const notifs = admins.map((admin: { id: string }) => ({
              usuario_id: admin.id,
              titulo: 'Check-outs automáticos',
              cuerpo: `El sistema cerró automáticamente ${abandonadas.length} sesión(es) de días anteriores.`,
              tipo: 'sistema',
              leida: false,
            }));
            const { error: notifErr } = await supabase.from('notificaciones').insert(notifs);
            if (notifErr) {
              console.warn('[asistencias] No se pudieron crear notificaciones:', notifErr.message);
            }
          }
        }
      } catch (e) {
        // Silent catch para que no afecte la carga de stats
      }
    }, 0);

    const [{ data: totalHoyData }, { data: activosData }, { data: totalAyerData }, { data: data7Dias }] = await Promise.all([
      supabase
        .from('asistencias')
        .select('miembro_id')
        .eq('gimnasio_id', gimnasio_id)
        .gte('entrada', inicioHoyUTC)
        .not('salida', 'is', null),
      supabase
        .from('asistencias')
        .select('miembro_id')
        .eq('gimnasio_id', gimnasio_id)
        .gte('entrada', inicioHoyUTC)
        .is('salida', null)
        .order('entrada', { ascending: false })
        .limit(200),
      supabase
        .from('asistencias')
        .select('miembro_id')
        .eq('gimnasio_id', gimnasio_id)
        .gte('entrada', inicioAyerUTC)
        .lt('entrada', inicioHoyUTC)
        .not('salida', 'is', null),
      supabase
        .from('asistencias')
        .select('entrada, salida, miembro_id')
        .eq('gimnasio_id', gimnasio_id)
        .gte('entrada', hace7Dias)
    ]);

    const totalHoyNum = totalHoyData ? new Set(totalHoyData.map((d: any) => d.miembro_id)).size : 0;
    const totalAyer = totalAyerData ? new Set(totalAyerData.map((d: any) => d.miembro_id)).size : 0;
    const comparativoAyer = (totalAyer && totalAyer > 0 && totalHoyNum > 0)
      ? Math.round(((totalHoyNum - totalAyer) / totalAyer) * 100)
      : 0;
      
    let sumaPermanencia = 0;
    let asistenciasCompletas = 0;
    const frecuenciasHora: Record<string, number> = {};
    const visitasPorMiembro: Record<string, number> = {};

    // Para comparar permanencia entre primera mitad y segunda mitad de los 7 días
    const hace3Dias = new Date(now.getTime() - 3.5 * 24 * 60 * 60 * 1000).toISOString();
    let sumaPerm1 = 0; // últimos 3.5 días
    let cnt1 = 0;
    let sumaPerm2 = 0; // primeros 3.5 días
    let cnt2 = 0;

    const MAX_PERMANENCIA_MIN = 720; // 12 horas máx — sesiones más largas son anomalías (checkout olvidado)

    (data7Dias || []).forEach((row: any) => {
      // 1. Permanencia — solo sesiones con checkout Y duración razonable
      if (row.salida) {
        const diffMin = (new Date(row.salida).getTime() - new Date(row.entrada).getTime()) / 60000;
        if (diffMin > 0 && diffMin <= MAX_PERMANENCIA_MIN) {
          sumaPermanencia += diffMin;
          asistenciasCompletas++;
          if (row.entrada >= hace3Dias) {
            sumaPerm1 += diffMin;
            cnt1++;
          } else {
            sumaPerm2 += diffMin;
            cnt2++;
          }
        }
      }
      // 2. Hora Pico
      const hora = new Date(row.entrada).getHours();
      frecuenciasHora[hora] = (frecuenciasHora[hora] || 0) + 1;
      // 3. Recurrentes
      if (row.miembro_id) {
        visitasPorMiembro[row.miembro_id] = (visitasPorMiembro[row.miembro_id] || 0) + 1;
      }
    });

    const promedioPermanencia = asistenciasCompletas > 0 ? Math.round(sumaPermanencia / asistenciasCompletas) : 0;
    
    // Tendencia permanencia: comparar reciente vs anterior
    let tendenciaPermanencia = 'Estable';
    if (cnt1 > 0 && cnt2 > 0) {
      const avg1 = sumaPerm1 / cnt1; // reciente
      const avg2 = sumaPerm2 / cnt2; // anterior
      const diffPct = Math.round(((avg1 - avg2) / avg2) * 100);
      if (diffPct > 5) tendenciaPermanencia = `+${diffPct}% vs sem ant.`;
      else if (diffPct < -5) tendenciaPermanencia = `${diffPct}% vs sem ant.`;
      else tendenciaPermanencia = 'Estable';
    } else if (cnt1 > 0) {
      tendenciaPermanencia = 'Estable';
    } else if (promedioPermanencia === 0) {
      tendenciaPermanencia = 'Sin datos aún';
    }

    // Calcular hora pico
    let horaPicoNum = 0;
    let maxFrec = 0;
    Object.entries(frecuenciasHora).forEach(([hora, frec]) => {
      if (frec > maxFrec) {
        maxFrec = frec;
        horaPicoNum = parseInt(hora);
      }
    });
    const formatHoraPico = maxFrec > 0 
      ? `${horaPicoNum === 0 ? 12 : horaPicoNum > 12 ? horaPicoNum - 12 : horaPicoNum}:00 ${horaPicoNum >= 12 ? 'PM' : 'AM'}` 
      : '--:--';

    // Calcular recurrentes
    const miembrosTotal = Object.keys(visitasPorMiembro).length;
    const recurrentes = Object.values(visitasPorMiembro).filter(v => v > 1).length;
    const visitantesRecurrentes = miembrosTotal > 0 ? Math.round((recurrentes / miembrosTotal) * 100) : 0;

    // Tendencia recurrentes: semana actual vs semana anterior real
    const hace14Dias = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString();
    const { data: data14Dias } = await supabase
      .from('asistencias')
      .select('miembro_id')
      .eq('gimnasio_id', gimnasio_id)
      .gte('entrada', hace14Dias)
      .lt('entrada', hace7Dias);

    let tendenciaRecurrentes = 'Últimos 7 días';
    if (data14Dias && data14Dias.length > 0) {
      const visitasSemAnt: Record<string, number> = {};
      data14Dias.forEach((r: any) => {
        if (r.miembro_id) visitasSemAnt[r.miembro_id] = (visitasSemAnt[r.miembro_id] || 0) + 1;
      });
      const totalSemAnt = Object.keys(visitasSemAnt).length;
      const recSemAnt = Object.values(visitasSemAnt).filter(v => v > 1).length;
      const pctSemAnt = totalSemAnt > 0 ? Math.round((recSemAnt / totalSemAnt) * 100) : 0;
      const diff = visitantesRecurrentes - pctSemAnt;
      if (diff > 0) tendenciaRecurrentes = `+${diff}% vs sem ant.`;
      else if (diff < 0) tendenciaRecurrentes = `${diff}% vs sem ant.`;
      else tendenciaRecurrentes = 'Igual sem. ant.';
    }

    const activosAhora = activosData ? new Set(activosData.map((d: any) => d.miembro_id)).size : 0;

    return {
      totalHoy: totalHoyNum,
      activosAhora,
      promedioPermanencia,
      horaPico: formatHoraPico,
      comparativoAyer,
      visitantesRecurrentes,
      tendenciaRecurrentes,
      tendenciaPermanencia,
    };
  },

  async getAllLogs(gimnasio_id: string, filters: { date?: string; miembro_id?: string } = {}) {
    const supabase = crearClienteSupabase();
    let query = supabase
      .from('asistencias')
      .select(`
        id, entrada, salida, metodo, gimnasio_id, miembro_id,
        miembro:miembros(
          id, nombre_completo, codigo_miembro, codigo_qr, foto_perfil,
          perfil:perfiles!miembros_perfil_id_fkey(nombre_completo, url_avatar)
        )
      `)
      .eq('gimnasio_id', gimnasio_id)
      .order('entrada', { ascending: false });

    if (filters.date) {
      const start = new Date(`${filters.date}T00:00:00-05:00`).toISOString();
      const end = new Date(`${filters.date}T23:59:59.999-05:00`).toISOString();
      query = query.gte('entrada', start).lte('entrada', end);
    }

    if (filters.miembro_id) {
      query = query.eq('miembro_id', filters.miembro_id);
    }

    const { data, error } = await query;
    if (error) throw error;

    // Resolver nombre desde perfiles cuando miembro.nombre_completo es null
    return (data || []).map((row: any) => {
      const m = Array.isArray(row.miembro) ? row.miembro[0] : row.miembro;
      const perfil = Array.isArray(m?.perfil) ? m?.perfil[0] : m?.perfil;
      return {
        ...row,
        miembro: m ? {
          ...m,
          nombre_completo: m.nombre_completo || perfil?.nombre_completo || 'Sin nombre',
          foto_perfil: m.foto_perfil || perfil?.url_avatar || null,
        } : { nombre_completo: 'Sin nombre', codigo_miembro: null },
      };
    });
  },

  async updateAttendance(id: string, data: { entrada?: string; salida?: string; metodo?: string }) {
    const supabase = crearClienteSupabase();
    const { error } = await supabase
      .from('asistencias')
      .update(data)
      .eq('id', id);
    if (error) throw error;
  },

  async deleteAttendance(id: string) {
    const supabase = crearClienteSupabase();
    const { error } = await supabase
      .from('asistencias')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  async manualCheckIn(miembro_id: string, gimnasio_id: string, entrada: string = new Date().toISOString()) {
    const supabase = crearClienteSupabase();
    const { data, error } = await supabase
      .from('asistencias')
      .insert({
        miembro_id,
        gimnasio_id,
        entrada,
        metodo: 'manual'
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};
