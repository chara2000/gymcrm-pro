-- ============================================================
-- Trainer permissions for planes_entrenamiento y rutina_ejercicios
-- Permite al entrenador crear, editar y eliminar rutinas dentro de su gimnasio.
-- También permite que el trigger manejar_nuevo_usuario sea más robusto.
-- ============================================================

-- 1. Planes de entrenamiento: entrenador puede INSERT, UPDATE, DELETE en su gimnasio
DROP POLICY IF EXISTS "planes_entreno_trainer_write" ON public.planes_entrenamiento;

CREATE POLICY "planes_entreno_trainer_write" ON public.planes_entrenamiento
  FOR ALL TO authenticated
  USING (
    public.mi_rol() IN ('entrenador', 'admin', 'super_admin')
    AND gimnasio_id = public.mi_gimnasio_id()
  )
  WITH CHECK (
    public.mi_rol() IN ('entrenador', 'admin', 'super_admin')
    AND gimnasio_id = public.mi_gimnasio_id()
  );

-- 2. Rutina ejercicios: entrenador puede gestionar ejercicios de planes de su gimnasio
DROP POLICY IF EXISTS "rutina_ejercicios_trainer_write" ON public.rutina_ejercicios;

CREATE POLICY "rutina_ejercicios_trainer_write" ON public.rutina_ejercicios
  FOR ALL TO authenticated
  USING (
    plan_id IN (
      SELECT pe.id
      FROM public.planes_entrenamiento pe
      WHERE pe.gimnasio_id = public.mi_gimnasio_id()
        AND public.mi_rol() IN ('entrenador', 'admin', 'super_admin')
    )
  )
  WITH CHECK (
    plan_id IN (
      SELECT pe.id
      FROM public.planes_entrenamiento pe
      WHERE pe.gimnasio_id = public.mi_gimnasio_id()
        AND public.mi_rol() IN ('entrenador', 'admin', 'super_admin')
    )
  );

-- 3. Make manejar_nuevo_usuario trigger more resilient
--    (replaces prior version that could throw on duplicate email)
CREATE OR REPLACE FUNCTION public.manejar_nuevo_usuario()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  gid uuid;
  nom_gym text;
BEGIN
  nom_gym := NULLIF(TRIM(NEW.raw_user_meta_data->>'nombre_gym'), '');

  BEGIN
    IF nom_gym IS NOT NULL THEN
      INSERT INTO public.gimnasios (nombre)
        VALUES (nom_gym)
        RETURNING id INTO gid;

      INSERT INTO public.perfiles (id, email, nombre_completo, rol, gimnasio_id)
        VALUES (
          NEW.id,
          NEW.email,
          COALESCE(NEW.raw_user_meta_data->>'nombre_completo', split_part(NEW.email, '@', 1)),
          'admin',
          gid
        )
        ON CONFLICT (id) DO UPDATE SET
          rol = EXCLUDED.rol,
          gimnasio_id = COALESCE(perfiles.gimnasio_id, EXCLUDED.gimnasio_id),
          nombre_completo = COALESCE(NULLIF(EXCLUDED.nombre_completo,''), perfiles.nombre_completo);
    ELSE
      INSERT INTO public.perfiles (id, email, nombre_completo, rol)
        VALUES (
          NEW.id,
          NEW.email,
          COALESCE(NEW.raw_user_meta_data->>'nombre_completo', split_part(NEW.email, '@', 1)),
          'miembro'
        )
        ON CONFLICT (id) DO UPDATE SET
          nombre_completo = COALESCE(NULLIF(EXCLUDED.nombre_completo,''), perfiles.nombre_completo);
    END IF;
  EXCEPTION
    WHEN unique_violation THEN
      UPDATE public.perfiles
        SET nombre_completo = COALESCE(
          NULLIF(NEW.raw_user_meta_data->>'nombre_completo', ''),
          perfiles.nombre_completo
        )
        WHERE id = NEW.id;
    WHEN others THEN
      RAISE WARNING 'manejar_nuevo_usuario: error para %: %', NEW.email, SQLERRM;
  END;

  RETURN NEW;
END;
$$;
