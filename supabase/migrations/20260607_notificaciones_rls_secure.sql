-- ==========================================
-- FIX: RLS seguro para notificaciones
-- Reemplaza la política permisiva WITH CHECK (true) de 20260603.
-- ==========================================

DROP POLICY IF EXISTS "notificaciones_insert_authenticated" ON public.notificaciones;
DROP POLICY IF EXISTS "notificaciones_insert_operativos" ON public.notificaciones;
DROP POLICY IF EXISTS "notificaciones_insert_staff" ON public.notificaciones;

CREATE POLICY "notificaciones_insert_seguro" ON public.notificaciones
  FOR INSERT TO authenticated
  WITH CHECK (
    -- Confirmaciones propias (ej. solicitud enviada al miembro)
    (
      usuario_id = auth.uid()
      AND EXISTS (SELECT 1 FROM public.perfiles p WHERE p.id = auth.uid())
    )
    OR (
      -- Miembros: solo notificar staff del mismo gimnasio y tipos permitidos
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
      -- Staff: notificar usuarios del mismo gimnasio
      public.mi_rol() IN ('admin', 'entrenador', 'recepcionista')
      AND EXISTS (
        SELECT 1
        FROM public.perfiles p_dest
        WHERE p_dest.id = usuario_id
          AND p_dest.gimnasio_id = public.mi_gimnasio_id()
      )
    )
    OR (
      -- Super admin: notificar usuarios de cualquier gimnasio
      public.mi_rol() = 'super_admin'
      AND EXISTS (
        SELECT 1
        FROM public.perfiles p_dest
        WHERE p_dest.id = usuario_id
      )
    )
  );
