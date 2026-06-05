-- App móvil: lectura del entrenador asignado, alias de medidas y defensa contra doble reserva.

DROP POLICY IF EXISTS "perfiles_miembro_ver_entrenador_asignado" ON public.perfiles;

CREATE POLICY "perfiles_miembro_ver_entrenador_asignado" ON public.perfiles
  FOR SELECT TO authenticated
  USING (
    rol = 'entrenador'
    AND gimnasio_id = public.mi_gimnasio_id()
    AND id IN (
      SELECT m.entrenador_asignado
      FROM public.miembros m
      WHERE m.perfil_id = auth.uid()
        AND m.gimnasio_id = public.mi_gimnasio_id()
    )
  );

ALTER TABLE public.medidas_corporales
  ADD COLUMN IF NOT EXISTS estatura_cm NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS grasa_corporal_pct NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS masa_muscular_kg NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS agua_corporal_pct NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS masa_osea_kg NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS grasa_visceral NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS metabolismo_basal NUMERIC(8,2),
  ADD COLUMN IF NOT EXISTS edad_corporal NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS origen TEXT DEFAULT 'manual';

UPDATE public.medidas_corporales
SET
  estatura_cm = COALESCE(estatura_cm, altura_cm),
  grasa_corporal_pct = COALESCE(grasa_corporal_pct, grasa_corporal),
  masa_muscular_kg = COALESCE(masa_muscular_kg, masa_muscular)
WHERE estatura_cm IS NULL
   OR grasa_corporal_pct IS NULL
   OR masa_muscular_kg IS NULL;

CREATE OR REPLACE FUNCTION public.sincronizar_alias_medidas_corporales()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.altura_cm := COALESCE(NEW.altura_cm, NEW.estatura_cm);
  NEW.estatura_cm := COALESCE(NEW.estatura_cm, NEW.altura_cm);
  NEW.grasa_corporal := COALESCE(NEW.grasa_corporal, NEW.grasa_corporal_pct);
  NEW.grasa_corporal_pct := COALESCE(NEW.grasa_corporal_pct, NEW.grasa_corporal);
  NEW.masa_muscular := COALESCE(NEW.masa_muscular, NEW.masa_muscular_kg);
  NEW.masa_muscular_kg := COALESCE(NEW.masa_muscular_kg, NEW.masa_muscular);
  NEW.origen := COALESCE(NEW.origen, 'manual');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS medidas_corporales_sync_alias ON public.medidas_corporales;
CREATE TRIGGER medidas_corporales_sync_alias
  BEFORE INSERT OR UPDATE ON public.medidas_corporales
  FOR EACH ROW
  EXECUTE FUNCTION public.sincronizar_alias_medidas_corporales();

CREATE UNIQUE INDEX IF NOT EXISTS reservas_clase_unica_activa
  ON public.reservas_clase (sesion_id, miembro_id)
  WHERE estado IN ('confirmada', 'lista_espera', 'asistio');
