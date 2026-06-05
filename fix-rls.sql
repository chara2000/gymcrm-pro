-- Endurecimiento RLS para productos (evita políticas abiertas USING true).
-- Úsalo solo si necesitas reparar un entorno que haya quedado expuesto.

DROP POLICY IF EXISTS "Allow authenticated insert on productos" ON public.productos;
DROP POLICY IF EXISTS "Allow authenticated select on productos" ON public.productos;
DROP POLICY IF EXISTS "Allow authenticated update on productos" ON public.productos;
DROP POLICY IF EXISTS "Allow authenticated delete on productos" ON public.productos;

-- Lectura para usuarios del mismo gimnasio.
CREATE POLICY IF NOT EXISTS "productos_select_mismo_gym"
  ON public.productos
  FOR SELECT
  TO authenticated
  USING (gimnasio_id = public.mi_gimnasio_id());

-- Escritura solo para roles operativos.
CREATE POLICY IF NOT EXISTS "productos_insert_operativos"
  ON public.productos
  FOR INSERT
  TO authenticated
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin','admin','recepcionista')
  );

CREATE POLICY IF NOT EXISTS "productos_update_operativos"
  ON public.productos
  FOR UPDATE
  TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin','admin','recepcionista')
  )
  WITH CHECK (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin','admin','recepcionista')
  );

CREATE POLICY IF NOT EXISTS "productos_delete_admin"
  ON public.productos
  FOR DELETE
  TO authenticated
  USING (
    gimnasio_id = public.mi_gimnasio_id()
    AND public.mi_rol() IN ('super_admin','admin')
  );
