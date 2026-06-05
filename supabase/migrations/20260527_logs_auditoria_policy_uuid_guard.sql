-- Hardening policy cast for logs_auditoria JSON gym id
DROP POLICY IF EXISTS "logs_auditoria_select" ON logs_auditoria;
CREATE POLICY "logs_auditoria_select" ON logs_auditoria
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM perfiles p
      WHERE p.id = auth.uid()
        AND (
          p.rol = 'super_admin'
          OR logs_auditoria.gimnasio_id = p.gimnasio_id
          OR (
            (logs_auditoria.detalles->>'gimnasio_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
            AND (logs_auditoria.detalles->>'gimnasio_id')::uuid = p.gimnasio_id
          )
        )
    )
  );
