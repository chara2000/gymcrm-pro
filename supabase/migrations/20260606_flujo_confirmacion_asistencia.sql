-- ============================================================
-- Migración: Flujo de Confirmación de Asistencia de Clase
-- Añade estado 'reservada_entrenador' y actualiza triggers y RLS.
-- ============================================================

-- 1. Modificar restricción de estado en reservas_clase
ALTER TABLE public.reservas_clase DROP CONSTRAINT IF EXISTS reservas_clase_estado_check;
ALTER TABLE public.reservas_clase ADD CONSTRAINT reservas_clase_estado_check 
  CHECK (estado IN ('confirmada', 'lista_espera', 'cancelada', 'asistio', 'no_asistio', 'reservada_entrenador'));

-- 2. Actualizar función de validación de reservas de clase (validar_reserva_clase)
CREATE OR REPLACE FUNCTION public.validar_reserva_clase()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  capacidad INT;
  reservados INT;
BEGIN
  -- Validamos cupos solo si pasa a confirmada o reservada por entrenador
  IF NEW.estado NOT IN ('confirmada', 'reservada_entrenador') THEN
    RETURN NEW;
  END IF;

  SELECT hc.capacidad_maxima
  INTO capacidad
  FROM public.sesiones_clase sc
  JOIN public.horarios_clase hc ON hc.id = sc.horario_id
  WHERE sc.id = NEW.sesion_id
    AND sc.gimnasio_id = NEW.gimnasio_id
  FOR UPDATE;

  IF capacidad IS NULL THEN
    RAISE EXCEPTION 'La clase no existe o no pertenece al gimnasio de la reserva.';
  END IF;

  SELECT COUNT(*)
  INTO reservados
  FROM public.reservas_clase r
  WHERE r.sesion_id = NEW.sesion_id
    AND r.estado IN ('confirmada', 'asistio', 'reservada_entrenador')
    AND (TG_OP = 'INSERT' OR r.id <> NEW.id);

  IF reservados >= capacidad THEN
    RAISE EXCEPTION 'La clase ya no tiene cupos disponibles.';
  END IF;

  -- Comprobar si ya existe una reserva activa (incluyendo reservada_entrenador)
  IF EXISTS (
    SELECT 1
    FROM public.reservas_clase r
    WHERE r.sesion_id = NEW.sesion_id
      AND r.miembro_id = NEW.miembro_id
      AND r.estado IN ('confirmada', 'lista_espera', 'asistio', 'reservada_entrenador')
      AND (TG_OP = 'INSERT' OR r.id <> NEW.id)
  ) THEN
    RAISE EXCEPTION 'Ya existe una reserva activa para esta clase.';
  END IF;

  RETURN NEW;
END;
$$;

-- 3. Actualizar función de recalcular asistentes (recalcular_asistentes_sesion)
CREATE OR REPLACE FUNCTION public.recalcular_asistentes_sesion()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sesion_afectada UUID;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.sesion_id IS DISTINCT FROM NEW.sesion_id THEN
    UPDATE public.sesiones_clase sc
    SET asistentes_count = (
      SELECT COUNT(*)
      FROM public.reservas_clase r
      WHERE r.sesion_id = OLD.sesion_id
        AND r.estado IN ('confirmada', 'asistio', 'reservada_entrenador')
    )
    WHERE sc.id = OLD.sesion_id;
  END IF;

  sesion_afectada := CASE
    WHEN TG_OP = 'DELETE' THEN OLD.sesion_id
    ELSE NEW.sesion_id
  END;

  UPDATE public.sesiones_clase sc
  SET asistentes_count = (
    SELECT COUNT(*)
    FROM public.reservas_clase r
    WHERE r.sesion_id = sesion_afectada
      AND r.estado IN ('confirmada', 'asistio', 'reservada_entrenador')
  )
  WHERE sc.id = sesion_afectada;

  RETURN COALESCE(NEW, OLD);
END;
$$;

-- 4. Actualizar políticas RLS de reservas_clase para miembros
DROP POLICY IF EXISTS "reservas_clase_update_miembro_cancelar" ON public.reservas_clase;
DROP POLICY IF EXISTS "reservas_clase_update_miembro_gestion" ON public.reservas_clase;

CREATE POLICY "reservas_clase_update_miembro_gestion" ON public.reservas_clase
  FOR UPDATE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND estado IN ('confirmada', 'lista_espera', 'reservada_entrenador')
    AND miembro_id IN (
      SELECT m.id
      FROM public.miembros m
      WHERE m.perfil_id = auth.uid()
        AND m.gimnasio_id = public.mi_gimnasio_id()
    )
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND estado IN ('confirmada', 'no_asistio', 'cancelada')
    AND miembro_id IN (
      SELECT m.id
      FROM public.miembros m
      WHERE m.perfil_id = auth.uid()
        AND m.gimnasio_id = public.mi_gimnasio_id()
    )
  );

DROP POLICY IF EXISTS "reservas_clase_delete_miembro_propio" ON public.reservas_clase;

CREATE POLICY "reservas_clase_delete_miembro_propio" ON public.reservas_clase
  FOR DELETE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND estado IN ('confirmada', 'lista_espera', 'reservada_entrenador')
    AND miembro_id IN (
      SELECT m.id
      FROM public.miembros m
      WHERE m.perfil_id = auth.uid()
        AND m.gimnasio_id = public.mi_gimnasio_id()
    )
  );
