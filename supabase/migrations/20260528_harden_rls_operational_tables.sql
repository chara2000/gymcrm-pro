-- Endurece RLS por operación y rol en tablas operativas.
-- Reemplaza políticas FOR ALL genéricas por SELECT/INSERT/UPDATE/DELETE explícitas.

-- ==========
-- MIEMBROS
-- ==========
DROP POLICY IF EXISTS "miembros_mismo_gym" ON public.miembros;
DROP POLICY IF EXISTS "miembro_ver_propio" ON public.miembros;
DROP POLICY IF EXISTS "miembros_select_scope" ON public.miembros;
DROP POLICY IF EXISTS "miembros_insert_operativos" ON public.miembros;
DROP POLICY IF EXISTS "miembros_update_operativos" ON public.miembros;
DROP POLICY IF EXISTS "miembros_delete_admin" ON public.miembros;

CREATE POLICY "miembros_select_scope" ON public.miembros
  FOR SELECT TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND (
      perfil_id = auth.uid()
      OR public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
    )
  );

CREATE POLICY "miembros_insert_operativos" ON public.miembros
  FOR INSERT TO authenticated
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'recepcionista')
  );

CREATE POLICY "miembros_update_operativos" ON public.miembros
  FOR UPDATE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  );

CREATE POLICY "miembros_delete_admin" ON public.miembros
  FOR DELETE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin')
  );

-- ==========
-- MEMBRESIAS
-- ==========
DROP POLICY IF EXISTS "membresias_mismo_gym" ON public.membresias;
DROP POLICY IF EXISTS "membresias_select_scope" ON public.membresias;
DROP POLICY IF EXISTS "membresias_insert_operativos" ON public.membresias;
DROP POLICY IF EXISTS "membresias_update_operativos" ON public.membresias;
DROP POLICY IF EXISTS "membresias_delete_admin" ON public.membresias;

CREATE POLICY "membresias_select_scope" ON public.membresias
  FOR SELECT TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND (
      public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
      OR miembro_id IN (SELECT id FROM public.miembros WHERE perfil_id = auth.uid())
    )
  );

CREATE POLICY "membresias_insert_operativos" ON public.membresias
  FOR INSERT TO authenticated
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'recepcionista')
  );

CREATE POLICY "membresias_update_operativos" ON public.membresias
  FOR UPDATE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'recepcionista')
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'recepcionista')
  );

CREATE POLICY "membresias_delete_admin" ON public.membresias
  FOR DELETE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin')
  );

-- ==========
-- PAGOS
-- ==========
DROP POLICY IF EXISTS "pagos_mismo_gym" ON public.pagos;
DROP POLICY IF EXISTS "pagos_select_scope" ON public.pagos;
DROP POLICY IF EXISTS "pagos_insert_operativos" ON public.pagos;
DROP POLICY IF EXISTS "pagos_update_operativos" ON public.pagos;
DROP POLICY IF EXISTS "pagos_delete_admin" ON public.pagos;

CREATE POLICY "pagos_select_scope" ON public.pagos
  FOR SELECT TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND (
      public.mi_rol() IN ('super_admin', 'admin', 'recepcionista')
      OR miembro_id IN (SELECT id FROM public.miembros WHERE perfil_id = auth.uid())
    )
  );

CREATE POLICY "pagos_insert_operativos" ON public.pagos
  FOR INSERT TO authenticated
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'recepcionista')
  );

CREATE POLICY "pagos_update_operativos" ON public.pagos
  FOR UPDATE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'recepcionista')
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'recepcionista')
  );

CREATE POLICY "pagos_delete_admin" ON public.pagos
  FOR DELETE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin')
  );

-- ==========
-- ASISTENCIAS
-- ==========
DROP POLICY IF EXISTS "asistencias_mismo_gym" ON public.asistencias;
DROP POLICY IF EXISTS "asistencias_select_scope" ON public.asistencias;
DROP POLICY IF EXISTS "asistencias_insert_operativos" ON public.asistencias;
DROP POLICY IF EXISTS "asistencias_update_operativos" ON public.asistencias;
DROP POLICY IF EXISTS "asistencias_delete_admin" ON public.asistencias;

CREATE POLICY "asistencias_select_scope" ON public.asistencias
  FOR SELECT TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND (
      public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
      OR miembro_id IN (SELECT id FROM public.miembros WHERE perfil_id = auth.uid())
    )
  );

CREATE POLICY "asistencias_insert_operativos" ON public.asistencias
  FOR INSERT TO authenticated
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  );

CREATE POLICY "asistencias_update_operativos" ON public.asistencias
  FOR UPDATE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  );

CREATE POLICY "asistencias_delete_admin" ON public.asistencias
  FOR DELETE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin')
  );

-- ==========
-- LEADS
-- ==========
DROP POLICY IF EXISTS "leads_mismo_gym" ON public.leads;
DROP POLICY IF EXISTS "leads_select_operativos" ON public.leads;
DROP POLICY IF EXISTS "leads_insert_operativos" ON public.leads;
DROP POLICY IF EXISTS "leads_update_operativos" ON public.leads;
DROP POLICY IF EXISTS "leads_delete_admin" ON public.leads;

CREATE POLICY "leads_select_operativos" ON public.leads
  FOR SELECT TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  );

CREATE POLICY "leads_insert_operativos" ON public.leads
  FOR INSERT TO authenticated
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  );

CREATE POLICY "leads_update_operativos" ON public.leads
  FOR UPDATE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  );

CREATE POLICY "leads_delete_admin" ON public.leads
  FOR DELETE TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin')
  );

-- ==========
-- CLASES / HORARIOS / SESIONES / RESERVAS / CAMPANAS
-- ==========
DROP POLICY IF EXISTS "clases_mismo_gym" ON public.tipos_clase;
DROP POLICY IF EXISTS "tipos_clase_select_mismo_gym" ON public.tipos_clase;
DROP POLICY IF EXISTS "tipos_clase_write_operativos" ON public.tipos_clase;

CREATE POLICY "tipos_clase_select_mismo_gym" ON public.tipos_clase
  FOR SELECT TO authenticated
  USING (gimnasio_id = public.mi_gimnasio_id());

CREATE POLICY "tipos_clase_write_operativos" ON public.tipos_clase
  FOR ALL TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  );

DROP POLICY IF EXISTS "horarios_mismo_gym" ON public.horarios_clase;
DROP POLICY IF EXISTS "horarios_clase_select_mismo_gym" ON public.horarios_clase;
DROP POLICY IF EXISTS "horarios_clase_write_operativos" ON public.horarios_clase;

CREATE POLICY "horarios_clase_select_mismo_gym" ON public.horarios_clase
  FOR SELECT TO authenticated
  USING (gimnasio_id = public.mi_gimnasio_id());

CREATE POLICY "horarios_clase_write_operativos" ON public.horarios_clase
  FOR ALL TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  );

DROP POLICY IF EXISTS "sesiones_mismo_gym" ON public.sesiones_clase;
DROP POLICY IF EXISTS "sesiones_clase_select_mismo_gym" ON public.sesiones_clase;
DROP POLICY IF EXISTS "sesiones_clase_write_operativos" ON public.sesiones_clase;

CREATE POLICY "sesiones_clase_select_mismo_gym" ON public.sesiones_clase
  FOR SELECT TO authenticated
  USING (gimnasio_id = public.mi_gimnasio_id());

CREATE POLICY "sesiones_clase_write_operativos" ON public.sesiones_clase
  FOR ALL TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  );

DROP POLICY IF EXISTS "reservas_mismo_gym" ON public.reservas_clase;
DROP POLICY IF EXISTS "reservas_clase_select_mismo_gym" ON public.reservas_clase;
DROP POLICY IF EXISTS "reservas_clase_write_operativos" ON public.reservas_clase;

CREATE POLICY "reservas_clase_select_mismo_gym" ON public.reservas_clase
  FOR SELECT TO authenticated
  USING (gimnasio_id = public.mi_gimnasio_id());

CREATE POLICY "reservas_clase_write_operativos" ON public.reservas_clase
  FOR ALL TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  );

DROP POLICY IF EXISTS "campanas_mismo_gym" ON public.campanas;
DROP POLICY IF EXISTS "campanas_select_operativos" ON public.campanas;
DROP POLICY IF EXISTS "campanas_write_operativos" ON public.campanas;

CREATE POLICY "campanas_select_operativos" ON public.campanas
  FOR SELECT TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  );

CREATE POLICY "campanas_write_operativos" ON public.campanas
  FOR ALL TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
  );

-- ==========
-- NOTIFICACIONES
-- ==========
DROP POLICY IF EXISTS "notificaciones_propias" ON public.notificaciones;
DROP POLICY IF EXISTS "notificaciones_select_propias" ON public.notificaciones;
DROP POLICY IF EXISTS "notificaciones_update_propias" ON public.notificaciones;
DROP POLICY IF EXISTS "notificaciones_delete_propias" ON public.notificaciones;
DROP POLICY IF EXISTS "notificaciones_insert_operativos" ON public.notificaciones;

CREATE POLICY "notificaciones_select_propias" ON public.notificaciones
  FOR SELECT TO authenticated
  USING (usuario_id = auth.uid());

CREATE POLICY "notificaciones_update_propias" ON public.notificaciones
  FOR UPDATE TO authenticated
  USING (usuario_id = auth.uid())
  WITH CHECK (usuario_id = auth.uid());

CREATE POLICY "notificaciones_delete_propias" ON public.notificaciones
  FOR DELETE TO authenticated
  USING (usuario_id = auth.uid());

CREATE POLICY "notificaciones_insert_operativos" ON public.notificaciones
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      usuario_id = auth.uid()
      AND EXISTS (SELECT 1 FROM public.perfiles p WHERE p.id = auth.uid())
    )
    OR (
      public.mi_rol() IN ('super_admin', 'admin', 'entrenador', 'recepcionista')
      AND EXISTS (
        SELECT 1
        FROM public.perfiles p_dest
        WHERE p_dest.id = usuario_id
          AND p_dest.gimnasio_id = public.mi_gimnasio_id()
      )
    )
  );
