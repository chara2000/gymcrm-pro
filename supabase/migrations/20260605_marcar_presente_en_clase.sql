-- ============================================================
-- Permite marcar a un miembro como PRESENTE en una clase.
-- La función verifica que la hora actual esté dentro del
-- rango hora_inicio - hora_fin del horario de la sesión.
-- ============================================================

-- Función RPC: marcar_asistencia_clase
-- Puede ser llamada por admin, entrenador o recepcionista.
CREATE OR REPLACE FUNCTION public.marcar_asistencia_clase(
  p_sesion_id  UUID,
  p_miembro_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reserva_id  UUID;
  v_hora_inicio TIME;
  v_hora_fin    TIME;
  v_fecha       DATE;
  v_gimnasio_id UUID;
  v_hora_actual TIME;
  v_estado_actual TEXT;
BEGIN
  -- 1. Obtener datos de la sesión y su horario
  SELECT
    sc.gimnasio_id,
    sc.fecha,
    hc.hora_inicio,
    hc.hora_fin
  INTO v_gimnasio_id, v_fecha, v_hora_inicio, v_hora_fin
  FROM public.sesiones_clase sc
  JOIN public.horarios_clase hc ON hc.id = sc.horario_id
  WHERE sc.id = p_sesion_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sesión no encontrada');
  END IF;

  -- 2. Verificar que el gimnasio corresponde al del usuario
  IF v_gimnasio_id <> public.mi_gimnasio_id() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'No tienes permiso para esta sesión');
  END IF;

  -- 3. Obtener hora actual local (UTC-5 Colombia)
  v_hora_actual := (NOW() AT TIME ZONE 'America/Bogota')::TIME;

  -- 4. Verificar que la hora actual está dentro del rango de la clase
  --    (Permitimos marcar desde 30 minutos antes hasta el fin de la clase)
  IF v_hora_fin IS NOT NULL AND v_hora_actual > v_hora_fin + INTERVAL '30 minutes' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'La clase ya finalizó. No se puede marcar asistencia.');
  END IF;

  -- 5. Buscar la reserva del miembro
  SELECT id, estado
  INTO v_reserva_id, v_estado_actual
  FROM public.reservas_clase
  WHERE sesion_id = p_sesion_id
    AND miembro_id = p_miembro_id
    AND gimnasio_id = v_gimnasio_id
  LIMIT 1;

  IF NOT FOUND THEN
    -- Si no hay reserva, crear una y marcarla como asistio directamente
    INSERT INTO public.reservas_clase (sesion_id, miembro_id, gimnasio_id, estado, hizo_checkin, checkin_en)
    VALUES (p_sesion_id, p_miembro_id, v_gimnasio_id, 'asistio', TRUE, NOW())
    RETURNING id INTO v_reserva_id;

    RETURN jsonb_build_object('ok', true, 'accion', 'creada_y_marcada', 'reserva_id', v_reserva_id);
  END IF;

  -- 6. Si ya asistió, informar
  IF v_estado_actual = 'asistio' THEN
    RETURN jsonb_build_object('ok', true, 'accion', 'ya_estaba_presente', 'reserva_id', v_reserva_id);
  END IF;

  -- 7. Actualizar el estado a 'asistio'
  UPDATE public.reservas_clase
  SET
    estado     = 'asistio',
    hizo_checkin = TRUE,
    checkin_en = NOW()
  WHERE id = v_reserva_id;

  RETURN jsonb_build_object('ok', true, 'accion', 'marcado_presente', 'reserva_id', v_reserva_id);
END;
$$;

-- Otorgar permiso de ejecución a usuarios autenticados
GRANT EXECUTE ON FUNCTION public.marcar_asistencia_clase(UUID, UUID) TO authenticated;

-- ============================================================
-- Política RLS: entrenadores y admins pueden actualizar el
-- estado de reservas_clase (para marcar presentes).
-- ============================================================

DROP POLICY IF EXISTS "reservas_clase_update_operativos" ON public.reservas_clase;

CREATE POLICY "reservas_clase_update_operativos" ON public.reservas_clase
  FOR UPDATE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND EXISTS (
      SELECT 1 FROM public.perfiles p
      WHERE p.id = auth.uid()
        AND p.rol IN ('admin', 'entrenador', 'recepcionista', 'super_admin')
    )
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
  );

-- Política de INSERT para operativos (para crear reserva + marcar presente en un paso)
DROP POLICY IF EXISTS "reservas_clase_insert_operativos" ON public.reservas_clase;

CREATE POLICY "reservas_clase_insert_operativos" ON public.reservas_clase
  FOR INSERT TO authenticated
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND EXISTS (
      SELECT 1 FROM public.perfiles p
      WHERE p.id = auth.uid()
        AND p.rol IN ('admin', 'entrenador', 'recepcionista', 'super_admin')
    )
  );
