-- ============================================================
-- Corrección de políticas RLS para reservas_clase
-- Permite que los miembros puedan registrar reservas sin 
-- restricciones excesivas de estado en sesiones_clase o miembro.
-- ============================================================

DROP POLICY IF EXISTS "reservas_clase_insert_miembro_propio" ON public.reservas_clase;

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
    )
    AND EXISTS (
      SELECT 1
      FROM public.sesiones_clase sc
      WHERE sc.id = sesion_id
        AND sc.gimnasio_id = gimnasio_id
    )
  );
