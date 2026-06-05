-- ============================================================
-- MIGRACIÓN: CRM Automatizado + Contraseñas + Cumpleaños
-- Fecha: 2026-05-30
-- ============================================================

-- 1. Columna para forzar cambio de contraseña en primer login
ALTER TABLE public.perfiles
  ADD COLUMN IF NOT EXISTS requiere_cambio_password BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. Columna fecha_nacimiento en perfiles (para cumpleaños de entrenadores, admins, etc.)
ALTER TABLE public.perfiles
  ADD COLUMN IF NOT EXISTS fecha_nacimiento DATE;

-- 3. Columna push_token en perfiles (si no existe ya)
ALTER TABLE public.perfiles
  ADD COLUMN IF NOT EXISTS push_token TEXT;

-- ============================================================
-- HABILITAR EXTENSIONES PARA CRON Y HTTP
-- Nota: pg_cron y pg_net deben estar habilitadas en el proyecto
-- Supabase (Dashboard > Database > Extensions)
-- ============================================================
-- CREATE EXTENSION IF NOT EXISTS pg_cron;
-- CREATE EXTENSION IF NOT EXISTS pg_net;

-- ============================================================
-- FUNCIÓN AUXILIAR: Enviar Push Notification vía Expo
-- ============================================================
CREATE OR REPLACE FUNCTION public.fn_enviar_push_expo(
  p_token TEXT,
  p_titulo TEXT,
  p_cuerpo TEXT,
  p_datos JSONB DEFAULT '{}'::JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Sólo enviar si el token es válido (Expo tokens comienzan con ExponentPushToken)
  IF p_token IS NULL OR p_token = '' THEN
    RETURN;
  END IF;

  -- Usar pg_net para llamar a la API de Expo Push
  -- Requiere que pg_net esté habilitado en Supabase
  PERFORM net.http_post(
    url := 'https://exp.host/--/api/v2/push/send',
    headers := '{"Content-Type": "application/json", "Accept": "application/json", "Accept-Encoding": "gzip, deflate"}'::JSONB,
    body := jsonb_build_object(
      'to', p_token,
      'title', p_titulo,
      'body', p_cuerpo,
      'data', p_datos,
      'sound', 'default',
      'priority', 'high'
    )
  );
EXCEPTION
  WHEN OTHERS THEN
    -- Log silencioso para no romper el cron
    RAISE WARNING 'Error enviando push a %: %', p_token, SQLERRM;
END;
$$;

-- ============================================================
-- FUNCIÓN CRM 1: Membresías por vencer (2 días antes)
-- ============================================================
CREATE OR REPLACE FUNCTION public.cron_crm_vencimientos()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  rec RECORD;
  fecha_objetivo DATE;
BEGIN
  fecha_objetivo := CURRENT_DATE + INTERVAL '2 days';

  FOR rec IN
    SELECT
      p.push_token,
      p.nombre_completo,
      m_mem.fecha_fin,
      pl.nombre AS plan_nombre
    FROM public.membresias m_mem
    JOIN public.miembros mi ON mi.id = m_mem.miembro_id
    JOIN public.perfiles p ON p.id = mi.perfil_id
    LEFT JOIN public.planes pl ON pl.id = m_mem.plan_id
    WHERE
      m_mem.estado = 'activo'
      AND m_mem.fecha_fin::DATE = fecha_objetivo
      AND p.push_token IS NOT NULL
      AND p.push_token != ''
  LOOP
    PERFORM public.fn_enviar_push_expo(
      rec.push_token,
      '⚡ Tu membresía vence pronto',
      'Hola ' || split_part(rec.nombre_completo, ' ', 1) || ', tu plan "' || COALESCE(rec.plan_nombre, 'activo') || '" vence en 2 días. ¡Renueva y sigue en la élite!',
      jsonb_build_object('tipo', 'vencimiento', 'fecha_fin', rec.fecha_fin)
    );
  END LOOP;
END;
$$;

-- ============================================================
-- FUNCIÓN CRM 2: Ausencias de 7 días
-- ============================================================
CREATE OR REPLACE FUNCTION public.cron_crm_ausencias()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  rec RECORD;
  fecha_limite TIMESTAMPTZ;
BEGIN
  fecha_limite := NOW() - INTERVAL '7 days';

  FOR rec IN
    SELECT
      p.push_token,
      p.nombre_completo,
      mi.id AS miembro_id
    FROM public.miembros mi
    JOIN public.perfiles p ON p.id = mi.perfil_id
    JOIN public.membresias mem ON mem.miembro_id = mi.id
    WHERE
      mi.estado = 'activo'
      AND mem.estado = 'activo'
      AND mem.fecha_fin > NOW()
      AND p.push_token IS NOT NULL
      AND p.push_token != ''
      -- No han tenido asistencia en los últimos 7 días
      AND NOT EXISTS (
        SELECT 1 FROM public.asistencias a
        WHERE a.miembro_id = mi.id
          AND a.entrada >= fecha_limite
      )
  LOOP
    PERFORM public.fn_enviar_push_expo(
      rec.push_token,
      '💪 ¡Te extrañamos en el gym!',
      'Hola ' || split_part(rec.nombre_completo, ' ', 1) || ', llevas 7 días sin entrenar. ¡Tu mejor versión te está esperando!',
      jsonb_build_object('tipo', 'ausencia', 'dias', 7)
    );
  END LOOP;
END;
$$;

-- ============================================================
-- FUNCIÓN CRM 3: Felicitaciones de Cumpleaños
-- (Aplica a TODOS los roles: miembro, entrenador, admin, etc.)
-- ============================================================
CREATE OR REPLACE FUNCTION public.cron_crm_cumpleanos()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  rec RECORD;
  hoy_md TEXT;
BEGIN
  -- Formato: MM-DD para comparar solo mes y día
  hoy_md := TO_CHAR(CURRENT_DATE, 'MM-DD');

  -- Buscar en tabla perfiles (fecha_nacimiento) - para todos los roles
  FOR rec IN
    SELECT p.push_token, p.nombre_completo, p.rol
    FROM public.perfiles p
    WHERE
      p.esta_activo = TRUE
      AND p.fecha_nacimiento IS NOT NULL
      AND TO_CHAR(p.fecha_nacimiento, 'MM-DD') = hoy_md
      AND p.push_token IS NOT NULL
      AND p.push_token != ''
  LOOP
    PERFORM public.fn_enviar_push_expo(
      rec.push_token,
      '🎂 ¡Feliz Cumpleaños!',
      'Hoy es tu día, ' || split_part(rec.nombre_completo, ' ', 1) || '! Todo el equipo Zenith te desea lo mejor. ¡Que sea un gran año!',
      jsonb_build_object('tipo', 'cumpleanos')
    );
  END LOOP;

  -- También verificar fecha_nacimiento en la tabla miembros (para compatibilidad)
  FOR rec IN
    SELECT p.push_token, p.nombre_completo
    FROM public.miembros mi
    JOIN public.perfiles p ON p.id = mi.perfil_id
    WHERE
      p.esta_activo = TRUE
      AND mi.fecha_nacimiento IS NOT NULL
      AND TO_CHAR(mi.fecha_nacimiento, 'MM-DD') = hoy_md
      AND p.push_token IS NOT NULL
      AND p.push_token != ''
      -- Evitar duplicados: solo si perfiles.fecha_nacimiento está vacío
      AND (p.fecha_nacimiento IS NULL OR TO_CHAR(p.fecha_nacimiento, 'MM-DD') != hoy_md)
  LOOP
    PERFORM public.fn_enviar_push_expo(
      rec.push_token,
      '🎂 ¡Feliz Cumpleaños!',
      'Hoy es tu día, ' || split_part(rec.nombre_completo, ' ', 1) || '! Todo el equipo Zenith te desea lo mejor. ¡Que sea un gran año!',
      jsonb_build_object('tipo', 'cumpleanos')
    );
  END LOOP;
END;
$$;

-- ============================================================
-- PROGRAMAR CRON JOBS (descomentar tras habilitar pg_cron)
-- ============================================================
-- Vencimientos: cada día a las 8:00 AM (hora UTC)
-- SELECT cron.schedule('crm-vencimientos', '0 13 * * *', 'SELECT public.cron_crm_vencimientos()');

-- Ausencias: cada día a las 9:00 AM (hora UTC)
-- SELECT cron.schedule('crm-ausencias', '0 14 * * *', 'SELECT public.cron_crm_ausencias()');

-- Cumpleaños: cada día a las 8:00 AM (hora UTC)
-- SELECT cron.schedule('crm-cumpleanos', '0 13 * * *', 'SELECT public.cron_crm_cumpleanos()');

-- ============================================================
-- GRANTS
-- ============================================================
GRANT EXECUTE ON FUNCTION public.fn_enviar_push_expo TO service_role;
GRANT EXECUTE ON FUNCTION public.cron_crm_vencimientos TO service_role;
GRANT EXECUTE ON FUNCTION public.cron_crm_ausencias TO service_role;
GRANT EXECUTE ON FUNCTION public.cron_crm_cumpleanos TO service_role;
