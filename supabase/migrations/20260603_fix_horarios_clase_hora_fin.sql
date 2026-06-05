-- ===================================================================
-- Agrega hora_fin a horarios_clase (faltaba en el schema original).
-- La web (ModalNuevaClase) ya la inserta pero la columna no existia,
-- causando que la creacion de clases fallara con PGRST204.
--
-- Tambien sincroniza perfiles.gimnasio_id para miembros que se
-- registraron por la app movil sin gimnasio_id asignado, usando el
-- gimnasio_id del registro miembros vinculado a su perfil.
-- ===================================================================

-- 1. Agregar hora_fin a horarios_clase
ALTER TABLE public.horarios_clase
  ADD COLUMN IF NOT EXISTS hora_fin TIME;

-- 2. Backfill: si no tienen hora_fin, estimarla como hora_inicio + 1 hora
UPDATE public.horarios_clase
  SET hora_fin = (hora_inicio + INTERVAL '1 hour')::TIME
  WHERE hora_fin IS NULL;

-- 3. Sincronizar perfiles.gimnasio_id para miembros cuyo perfil no lo tiene
--    (caso: registro movil sin nombre_gym, el admin los crea en la web)
UPDATE public.perfiles p
  SET gimnasio_id = m.gimnasio_id
FROM public.miembros m
WHERE m.perfil_id = p.id
  AND p.gimnasio_id IS NULL
  AND m.gimnasio_id IS NOT NULL;

-- 4. Funcion para mantener sincronizado el gimnasio_id del perfil
--    cuando se crea o actualiza un miembro
CREATE OR REPLACE FUNCTION public.sincronizar_gimnasio_perfil_miembro()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.perfil_id IS NOT NULL AND NEW.gimnasio_id IS NOT NULL THEN
    UPDATE public.perfiles
      SET gimnasio_id = NEW.gimnasio_id
      WHERE id = NEW.perfil_id
        AND (gimnasio_id IS NULL OR gimnasio_id <> NEW.gimnasio_id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS miembros_sync_perfil_gimnasio ON public.miembros;
CREATE TRIGGER miembros_sync_perfil_gimnasio
  AFTER INSERT OR UPDATE OF gimnasio_id, perfil_id
  ON public.miembros
  FOR EACH ROW
  EXECUTE FUNCTION public.sincronizar_gimnasio_perfil_miembro();
