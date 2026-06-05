-- ==========================================
-- Baseline: tablas y RPC faltantes referenciadas por el código
-- Idempotente para entornos nuevos y existentes.
-- ==========================================

-- planes_entrenamiento: columnas usadas por web/móvil
ALTER TABLE public.planes_entrenamiento
  ADD COLUMN IF NOT EXISTS gimnasio_id UUID REFERENCES public.gimnasios(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS es_plantilla BOOLEAN DEFAULT false;

UPDATE public.planes_entrenamiento pe
SET gimnasio_id = m.gimnasio_id
FROM public.miembros m
WHERE pe.gimnasio_id IS NULL
  AND pe.miembro_id = m.id
  AND m.gimnasio_id IS NOT NULL;

-- ==========================================
-- trainers
-- ==========================================
CREATE TABLE IF NOT EXISTS public.trainers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  perfil_id       UUID NOT NULL REFERENCES public.perfiles(id) ON DELETE CASCADE,
  gimnasio_id     UUID NOT NULL REFERENCES public.gimnasios(id) ON DELETE CASCADE,
  especialidad    TEXT,
  certificaciones TEXT[] DEFAULT '{}',
  bio             TEXT,
  creado_en       TIMESTAMPTZ DEFAULT NOW(),
  actualizado_en  TIMESTAMPTZ DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ,
  UNIQUE (perfil_id)
);

CREATE INDEX IF NOT EXISTS idx_trainers_gimnasio ON public.trainers(gimnasio_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_trainers_perfil ON public.trainers(perfil_id);

ALTER TABLE public.trainers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "trainers_select_mismo_gym" ON public.trainers;
CREATE POLICY "trainers_select_mismo_gym" ON public.trainers
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND (
      gimnasio_id = public.mi_gimnasio_id()
      OR public.mi_rol() = 'super_admin'
    )
  );

DROP POLICY IF EXISTS "trainers_write_operativos" ON public.trainers;
CREATE POLICY "trainers_write_operativos" ON public.trainers
  FOR ALL TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'recepcionista')
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin', 'admin', 'recepcionista')
  );

-- ==========================================
-- rutina_ejercicios
-- ==========================================
CREATE TABLE IF NOT EXISTS public.rutina_ejercicios (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id            UUID NOT NULL REFERENCES public.planes_entrenamiento(id) ON DELETE CASCADE,
  ejercicio_nombre   TEXT NOT NULL,
  series             INTEGER,
  repeticiones       TEXT,
  peso               TEXT,
  descanso           TEXT,
  orden              INTEGER DEFAULT 0,
  descanso_segundos  INTEGER,
  peso_sugerido      TEXT,
  notas              TEXT,
  creado_en          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rutina_ejercicios_plan_id ON public.rutina_ejercicios(plan_id);

ALTER TABLE public.rutina_ejercicios ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- RBAC: permisos + roles_permisos + check_permission
-- ==========================================
CREATE TABLE IF NOT EXISTS public.permisos (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT NOT NULL UNIQUE,
  nombre      TEXT NOT NULL,
  modulo      TEXT NOT NULL,
  descripcion TEXT,
  creado_en   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.permisos
  ADD COLUMN IF NOT EXISTS nombre TEXT;

UPDATE public.permisos
SET nombre = COALESCE(nombre, descripcion, slug)
WHERE nombre IS NULL;

CREATE TABLE IF NOT EXISTS public.roles_permisos (
  rol         TEXT NOT NULL,
  permiso_id  UUID NOT NULL REFERENCES public.permisos(id) ON DELETE CASCADE,
  PRIMARY KEY (rol, permiso_id)
);

INSERT INTO public.permisos (slug, nombre, modulo, descripcion) VALUES
  ('miembros:ver', 'Ver miembros', 'miembros', 'Ver miembros'),
  ('pagos:ver', 'Ver pagos', 'pagos', 'Ver pagos'),
  ('caja:gestionar', 'Gestionar caja', 'caja', 'Gestionar caja'),
  ('inventario:gestionar', 'Gestionar inventario', 'inventario', 'Gestionar inventario'),
  ('reportes:ver', 'Ver reportes', 'reportes', 'Ver reportes'),
  ('configuracion:editar', 'Editar configuración', 'configuracion', 'Editar configuración'),
  ('entrenamiento:gestionar', 'Gestionar entrenamiento', 'entrenamiento', 'Gestionar rutinas y entrenadores'),
  ('clases:gestionar', 'Gestionar clases', 'clases', 'Gestionar clases')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.roles_permisos (rol, permiso_id)
SELECT 'administrador', p.id
FROM public.permisos p
ON CONFLICT (rol, permiso_id) DO NOTHING;

INSERT INTO public.roles_permisos (rol, permiso_id)
SELECT v.rol, p.id
FROM public.permisos p
CROSS JOIN (VALUES
  ('recepcionista'),
  ('entrenador'),
  ('miembro')
) AS v(rol)
WHERE p.slug IN ('miembros:ver', 'pagos:ver', 'clases:gestionar')
ON CONFLICT (rol, permiso_id) DO NOTHING;

ALTER TABLE public.permisos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles_permisos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "permisos_select_authenticated" ON public.permisos;
CREATE POLICY "permisos_select_authenticated" ON public.permisos
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "roles_permisos_select_authenticated" ON public.roles_permisos;
CREATE POLICY "roles_permisos_select_authenticated" ON public.roles_permisos
  FOR SELECT TO authenticated
  USING (true);

CREATE OR REPLACE FUNCTION public.check_permission(
  p_usuario_id UUID,
  p_permiso_slug TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rol TEXT;
  v_rol_query TEXT;
BEGIN
  IF p_usuario_id IS NULL OR p_permiso_slug IS NULL OR btrim(p_permiso_slug) = '' THEN
    RETURN false;
  END IF;

  SELECT rol INTO v_rol
  FROM public.perfiles
  WHERE id = p_usuario_id;

  IF v_rol IS NULL THEN
    RETURN false;
  END IF;

  IF v_rol IN ('super_admin', 'admin') THEN
    RETURN true;
  END IF;

  v_rol_query := CASE
    WHEN v_rol IN ('admin', 'super_admin') THEN 'administrador'
    ELSE v_rol
  END;

  RETURN EXISTS (
    SELECT 1
    FROM public.roles_permisos rp
    JOIN public.permisos perm ON perm.id = rp.permiso_id
    WHERE rp.rol = v_rol_query
      AND perm.slug = p_permiso_slug
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_permission(UUID, TEXT) TO authenticated;
