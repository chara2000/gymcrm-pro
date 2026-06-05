-- ==========================================
-- FIX: RLS para tabla notificaciones
-- Permite inserciones controladas por tenant y rol
-- ==========================================

DROP POLICY IF EXISTS "notificaciones_select_propio" ON public.notificaciones;
DROP POLICY IF EXISTS "notificaciones_insert_staff" ON public.notificaciones;
DROP POLICY IF EXISTS "notificaciones_insert_authenticated" ON public.notificaciones;
DROP POLICY IF EXISTS "notificaciones_insert_operativos" ON public.notificaciones;
DROP POLICY IF EXISTS "notificaciones_update_propio" ON public.notificaciones;
DROP POLICY IF EXISTS "notificaciones_delete_propio" ON public.notificaciones;
DROP POLICY IF EXISTS "notificaciones_all" ON public.notificaciones;
DROP POLICY IF EXISTS "notificaciones_rw_propio" ON public.notificaciones;

CREATE POLICY "notificaciones_select_propio" ON public.notificaciones
  FOR SELECT TO authenticated
  USING (usuario_id = auth.uid());

CREATE POLICY "notificaciones_insert_seguro" ON public.notificaciones
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      usuario_id = auth.uid()
      AND EXISTS (SELECT 1 FROM public.perfiles p WHERE p.id = auth.uid())
    )
    OR (
      public.mi_rol() = 'miembro'
      AND COALESCE(tipo, 'info') IN ('solicitud_rutina', 'sistema', 'info', 'alerta')
      AND EXISTS (
        SELECT 1
        FROM public.perfiles p_dest
        WHERE p_dest.id = usuario_id
          AND p_dest.gimnasio_id = public.mi_gimnasio_id()
          AND p_dest.rol IN ('entrenador', 'admin', 'super_admin', 'recepcionista')
      )
    )
    OR (
      public.mi_rol() IN ('admin', 'entrenador', 'recepcionista')
      AND EXISTS (
        SELECT 1
        FROM public.perfiles p_dest
        WHERE p_dest.id = usuario_id
          AND p_dest.gimnasio_id = public.mi_gimnasio_id()
      )
    )
    OR (
      public.mi_rol() = 'super_admin'
      AND EXISTS (
        SELECT 1
        FROM public.perfiles p_dest
        WHERE p_dest.id = usuario_id
      )
    )
  );

CREATE POLICY "notificaciones_update_propio" ON public.notificaciones
  FOR UPDATE TO authenticated
  USING (usuario_id = auth.uid())
  WITH CHECK (usuario_id = auth.uid());

CREATE POLICY "notificaciones_delete_propio" ON public.notificaciones
  FOR DELETE TO authenticated
  USING (usuario_id = auth.uid());
