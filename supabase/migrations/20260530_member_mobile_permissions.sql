-- Reservas de clase: miembros gestionan sus propias reservas
DROP POLICY IF EXISTS "reservas_clase_insert_miembro_propio" ON public.reservas_clase;
DROP POLICY IF EXISTS "reservas_clase_update_miembro_cancelar" ON public.reservas_clase;
DROP POLICY IF EXISTS "reservas_clase_delete_miembro_propio" ON public.reservas_clase;

CREATE POLICY "reservas_clase_insert_miembro_propio" ON public.reservas_clase
  FOR INSERT TO authenticated
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND estado IN ('confirmada', 'lista_espera')
    AND miembro_id IN (
      SELECT m.id
      FROM public.miembros m
      WHERE m.perfil_id = auth.uid()
        AND m.gimnasio_id = public.mi_gimnasio_id()
        AND m.estado = 'activo'
    )
    AND EXISTS (
      SELECT 1
      FROM public.sesiones_clase sc
      WHERE sc.id = sesion_id
        AND sc.gimnasio_id = gimnasio_id
        AND sc.estado = 'programada'
        AND sc.fecha >= CURRENT_DATE
    )
  );

CREATE POLICY "reservas_clase_update_miembro_cancelar" ON public.reservas_clase
  FOR UPDATE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND estado IN ('confirmada', 'lista_espera')
    AND miembro_id IN (
      SELECT m.id
      FROM public.miembros m
      WHERE m.perfil_id = auth.uid()
        AND m.gimnasio_id = public.mi_gimnasio_id()
    )
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND estado = 'cancelada'
    AND miembro_id IN (
      SELECT m.id
      FROM public.miembros m
      WHERE m.perfil_id = auth.uid()
        AND m.gimnasio_id = public.mi_gimnasio_id()
    )
  );

CREATE POLICY "reservas_clase_delete_miembro_propio" ON public.reservas_clase
  FOR DELETE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND estado IN ('confirmada', 'lista_espera')
    AND miembro_id IN (
      SELECT m.id
      FROM public.miembros m
      WHERE m.perfil_id = auth.uid()
        AND m.gimnasio_id = public.mi_gimnasio_id()
    )
  );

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
  IF NEW.estado <> 'confirmada' THEN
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
    AND r.estado IN ('confirmada', 'asistio')
    AND (TG_OP = 'INSERT' OR r.id <> NEW.id);

  IF reservados >= capacidad THEN
    RAISE EXCEPTION 'La clase ya no tiene cupos disponibles.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.reservas_clase r
    WHERE r.sesion_id = NEW.sesion_id
      AND r.miembro_id = NEW.miembro_id
      AND r.estado IN ('confirmada', 'lista_espera', 'asistio')
      AND (TG_OP = 'INSERT' OR r.id <> NEW.id)
  ) THEN
    RAISE EXCEPTION 'Ya existe una reserva activa para esta clase.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS reservas_clase_validar_cupo ON public.reservas_clase;
CREATE TRIGGER reservas_clase_validar_cupo
  BEFORE INSERT OR UPDATE OF sesion_id, miembro_id, gimnasio_id, estado
  ON public.reservas_clase
  FOR EACH ROW
  EXECUTE FUNCTION public.validar_reserva_clase();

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
        AND r.estado IN ('confirmada', 'asistio')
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
      AND r.estado IN ('confirmada', 'asistio')
  )
  WHERE sc.id = sesion_afectada;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS reservas_clase_recalcular_asistentes ON public.reservas_clase;
CREATE TRIGGER reservas_clase_recalcular_asistentes
  AFTER INSERT OR UPDATE OR DELETE
  ON public.reservas_clase
  FOR EACH ROW
  EXECUTE FUNCTION public.recalcular_asistentes_sesion();

-- Miembros: actualizar su propio registro desde la app
DROP POLICY IF EXISTS "miembros_update_propio" ON public.miembros;

CREATE POLICY "miembros_update_propio" ON public.miembros
  FOR UPDATE TO authenticated
  USING (
    perfil_id = auth.uid()
    AND gimnasio_id = public.mi_gimnasio_id()
  )
  WITH CHECK (
    perfil_id = auth.uid()
    AND gimnasio_id = public.mi_gimnasio_id()
  );

-- Notificaciones: miembro puede avisar al staff del gimnasio
DROP POLICY IF EXISTS "notificaciones_insert_miembro_a_staff" ON public.notificaciones;

CREATE POLICY "notificaciones_insert_miembro_a_staff" ON public.notificaciones
  FOR INSERT TO authenticated
  WITH CHECK (
    public.mi_rol() = 'miembro'
    AND tipo IN ('solicitud_rutina', 'alerta', 'sistema')
    AND EXISTS (
      SELECT 1
      FROM public.perfiles p_dest
      WHERE p_dest.id = usuario_id
        AND p_dest.gimnasio_id = public.mi_gimnasio_id()
        AND p_dest.rol IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
    )
  );

-- Rutinas: miembro crea/edita planes propios en borrador
DROP POLICY IF EXISTS "planes_entreno_insert_miembro_propio" ON public.planes_entrenamiento;
DROP POLICY IF EXISTS "planes_entreno_update_miembro_propio" ON public.planes_entrenamiento;

CREATE POLICY "planes_entreno_insert_miembro_propio" ON public.planes_entrenamiento
  FOR INSERT TO authenticated
  WITH CHECK (
    public.mi_rol() = 'miembro'
    AND gimnasio_id = public.mi_gimnasio_id()
    AND COALESCE(es_plantilla, false) = false
    AND estado IN ('borrador', 'activo')
    AND miembro_id IN (
      SELECT m.id
      FROM public.miembros m
      WHERE m.perfil_id = auth.uid()
        AND m.gimnasio_id = public.mi_gimnasio_id()
    )
  );

CREATE POLICY "planes_entreno_update_miembro_propio" ON public.planes_entrenamiento
  FOR UPDATE TO authenticated
  USING (
    public.mi_rol() = 'miembro'
    AND gimnasio_id = public.mi_gimnasio_id()
    AND miembro_id IN (
      SELECT m.id
      FROM public.miembros m
      WHERE m.perfil_id = auth.uid()
        AND m.gimnasio_id = public.mi_gimnasio_id()
    )
  )
  WITH CHECK (
    public.mi_rol() = 'miembro'
    AND gimnasio_id = public.mi_gimnasio_id()
    AND miembro_id IN (
      SELECT m.id
      FROM public.miembros m
      WHERE m.perfil_id = auth.uid()
        AND m.gimnasio_id = public.mi_gimnasio_id()
    )
  );

DROP POLICY IF EXISTS "rutina_ejercicios_write_miembro_propio" ON public.rutina_ejercicios;

CREATE POLICY "rutina_ejercicios_write_miembro_propio" ON public.rutina_ejercicios
  FOR ALL TO authenticated
  USING (
    plan_id IN (
      SELECT pe.id
      FROM public.planes_entrenamiento pe
      JOIN public.miembros m ON m.id = pe.miembro_id
      WHERE m.perfil_id = auth.uid()
        AND pe.gimnasio_id = public.mi_gimnasio_id()
        AND COALESCE(pe.es_plantilla, false) = false
    )
  )
  WITH CHECK (
    plan_id IN (
      SELECT pe.id
      FROM public.planes_entrenamiento pe
      JOIN public.miembros m ON m.id = pe.miembro_id
      WHERE m.perfil_id = auth.uid()
        AND pe.gimnasio_id = public.mi_gimnasio_id()
        AND COALESCE(pe.es_plantilla, false) = false
    )
  );
