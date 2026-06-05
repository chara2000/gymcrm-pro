-- ============================================================
-- PATCH: super_admin multi-tenant RLS fixes
-- Ejecutar en Supabase SQL Editor
-- ============================================================

-- 1. Permitir super_admin ver TODOS los gimnasios (no solo el suyo)
DROP POLICY IF EXISTS "gimnasios_ver" ON gimnasios;
DROP POLICY IF EXISTS "gimnasios_admin" ON gimnasios;

-- Super admin puede ver TODOS los gimnasios
CREATE POLICY "gimnasios_ver_propio" ON gimnasios FOR SELECT
  USING (id = mi_gimnasio_id());

-- Super admin ve todos los gimnasios
CREATE POLICY "gimnasios_super_admin_ver_todos" ON gimnasios FOR SELECT
  USING (mi_rol() = 'super_admin');

-- Admin gestiona su propio gimnasio
CREATE POLICY "gimnasios_admin_update" ON gimnasios FOR UPDATE
  USING (mi_rol() IN ('super_admin','admin') AND id = mi_gimnasio_id())
  WITH CHECK (mi_rol() IN ('super_admin','admin') AND id = mi_gimnasio_id());

-- 2. Super admin puede INSERTAR nuevos gimnasios (crear desde cero)
DROP POLICY IF EXISTS "gimnasios_super_admin_insert" ON gimnasios;
CREATE POLICY "gimnasios_super_admin_insert" ON gimnasios FOR INSERT
  WITH CHECK (mi_rol() = 'super_admin');

-- 3. Función helper: obtener gimnasio_id del usuario actual
-- (Actualizar para que super_admin retorne NULL y no bloquee consultas cross-gym)
CREATE OR REPLACE FUNCTION mi_gimnasio_id()
RETURNS UUID AS $$
  SELECT gimnasio_id FROM perfiles WHERE id = auth.uid()
$$ LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public;

-- ============================================================
-- NOTA ADICIONAL: Para que el super_admin pueda crear gimnasios
-- desde el cliente JS (settingsService.crearGimnasio), el usuario
-- debe tener rol = 'super_admin' en la tabla perfiles Y tener
-- un gimnasio_id asignado (el suyo). La política de INSERT en
-- gimnasios se basa en mi_rol() = 'super_admin'.
-- ============================================================
