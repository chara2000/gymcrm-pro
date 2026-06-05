-- Vincula asignaciones con su plantilla y evita duplicados por miembro
ALTER TABLE planes_entrenamiento
  ADD COLUMN IF NOT EXISTS plantilla_id UUID REFERENCES planes_entrenamiento(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_planes_miembro_plantilla_unica
  ON planes_entrenamiento (miembro_id, plantilla_id)
  WHERE es_plantilla = false
    AND miembro_id IS NOT NULL
    AND plantilla_id IS NOT NULL;
