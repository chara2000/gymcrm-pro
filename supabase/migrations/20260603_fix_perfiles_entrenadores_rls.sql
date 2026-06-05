-- ==========================================
-- FIX: RLS para perfiles (Entrenadores visibles para miembros)
-- ==========================================

-- Eliminar política anterior si existe y causa problemas
DROP POLICY IF EXISTS "perfiles_miembro_ver_entrenador_asignado" ON public.perfiles;
DROP POLICY IF EXISTS "perfiles_miembro_ver_entrenadores" ON public.perfiles;

-- Crear política más permisiva y segura:
-- Cualquier usuario autenticado puede ver el perfil de los ENTRENADORES de su mismo gimnasio.
-- Esto permite que funcionen correctamente las queries de home.tsx, clases, etc.
CREATE POLICY "perfiles_miembro_ver_entrenadores" ON public.perfiles
  FOR SELECT TO authenticated
  USING (
    rol IN ('entrenador', 'staff', 'recepcionista')
    AND gimnasio_id = public.mi_gimnasio_id()
  );
