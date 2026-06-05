-- Agrega columnas faltantes a rutina_ejercicios para compatibilidad con la app móvil.
-- La web usa: ejercicio_nombre, series, repeticiones, peso (text), descanso (text)
-- La app móvil usa: ejercicio_nombre, series, repeticiones, peso_sugerido (text), descanso_segundos (int)
-- Solución: agregar las columnas del móvil y mantener compatibilidad con la web.

ALTER TABLE public.rutina_ejercicios
  ADD COLUMN IF NOT EXISTS descanso_segundos INTEGER,
  ADD COLUMN IF NOT EXISTS peso_sugerido     TEXT,
  ADD COLUMN IF NOT EXISTS notas             TEXT;

-- Retrocompatibilidad: poblar descanso_segundos desde descanso (ej: "90s" → 90)
UPDATE public.rutina_ejercicios
  SET descanso_segundos = NULLIF(regexp_replace(COALESCE(descanso, ''), '[^0-9]', '', 'g'), '')::INTEGER
  WHERE descanso_segundos IS NULL AND descanso IS NOT NULL;

-- Retrocompatibilidad: poblar peso_sugerido desde peso
UPDATE public.rutina_ejercicios
  SET peso_sugerido = peso
  WHERE peso_sugerido IS NULL AND peso IS NOT NULL;

-- Índice útil para búsquedas por plan
CREATE INDEX IF NOT EXISTS idx_rutina_ejercicios_plan_id ON public.rutina_ejercicios(plan_id);
