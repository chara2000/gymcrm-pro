-- Permite leer plantillas (sin miembro) y asignaciones del mismo gimnasio
DROP POLICY IF EXISTS "planes_entreno_mismo_gym" ON planes_entrenamiento;

CREATE POLICY "planes_entreno_mismo_gym" ON planes_entrenamiento
FOR ALL
USING (
  (
    miembro_id IS NULL
    AND gimnasio_id = mi_gimnasio_id()
  )
  OR (
    COALESCE(es_plantilla, false) = true
    AND gimnasio_id = mi_gimnasio_id()
  )
  OR (
    miembro_id IN (
      SELECT id FROM miembros WHERE gimnasio_id = mi_gimnasio_id()
    )
  )
);
