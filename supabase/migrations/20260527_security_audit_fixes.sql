-- Seguridad: trigger de registro, logs_auditoria, vista con security_invoker

ALTER TABLE logs_auditoria
  ADD COLUMN IF NOT EXISTS gimnasio_id UUID REFERENCES gimnasios(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_logs_auditoria_creado ON logs_auditoria(creado_en DESC);
CREATE INDEX IF NOT EXISTS idx_logs_auditoria_accion ON logs_auditoria(accion);

ALTER TABLE logs_auditoria ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "logs_auditoria_insert" ON logs_auditoria;
CREATE POLICY "logs_auditoria_insert" ON logs_auditoria
  FOR INSERT TO authenticated
  WITH CHECK (true);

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

CREATE OR REPLACE FUNCTION manejar_nuevo_usuario()
RETURNS TRIGGER AS $$
DECLARE
  gid uuid;
  nom_gym text;
BEGIN
  nom_gym := NULLIF(TRIM(NEW.raw_user_meta_data->>'nombre_gym'), '');

  IF nom_gym IS NOT NULL THEN
    INSERT INTO gimnasios (nombre) VALUES (nom_gym) RETURNING id INTO gid;

    INSERT INTO perfiles (id, email, nombre_completo, rol, gimnasio_id)
    VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'nombre_completo', split_part(NEW.email, '@', 1)),
      'admin',
      gid
    )
    ON CONFLICT (id) DO UPDATE SET
      rol = EXCLUDED.rol,
      gimnasio_id = EXCLUDED.gimnasio_id,
      nombre_completo = EXCLUDED.nombre_completo;
  ELSE
    INSERT INTO perfiles (id, email, nombre_completo, rol)
    VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'nombre_completo', split_part(NEW.email, '@', 1)),
      'miembro'
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP VIEW IF EXISTS miembros_completos;
CREATE VIEW miembros_completos
WITH (security_invoker = true)
AS
SELECT
  m.id,
  m.perfil_id,
  m.gimnasio_id,
  m.codigo_miembro,
  m.estado,
  m.fecha_ingreso,
  m.fecha_nacimiento,
  m.genero,
  m.tipo_sangre,
  m.contacto_emergencia,
  m.telefono_emergencia,
  m.notas_medicas,
  m.objetivos,
  m.nivel_fisico,
  m.entrenador_asignado,
  m.referido_por,
  m.puntos,
  m.tier,
  m.notas,
  m.etiquetas,
  m.metadata,
  m.creado_en,
  m.actualizado_en,
  m.nombre_completo,
  m.email,
  m.telefono,
  m.nombres,
  m.apellidos,
  m.tipo_documento,
  m.numero_documento,
  m.direccion,
  m.ciudad,
  m.codigo_qr,
  m.huella_id,
  m.foto_perfil,
  m.observaciones,
  COALESCE((m.nombres || ' ') || m.apellidos, m.nombre_completo, p.nombre_completo) AS nombre_completo_display,
  p.url_avatar AS perfil_url_avatar,
  ms.estado AS estado_membresia,
  ms.fecha_fin AS fin_membresia,
  ms.estado_pago AS membresia_estado_pago,
  pl.nombre AS nombre_plan,
  pl.precio AS precio_plan,
  tp.nombre_completo AS nombre_entrenador,
  COUNT(DISTINCT a.id) AS total_visitas,
  MAX(a.entrada) AS ultima_visita,
  ((SELECT COUNT(*) FROM historial_medico WHERE historial_medico.miembro_id = m.id)) > 0 AS tiene_historial_medico
FROM miembros m
LEFT JOIN perfiles p ON p.id = m.perfil_id
LEFT JOIN membresias ms ON ms.miembro_id = m.id AND ms.estado = 'activo'
LEFT JOIN planes pl ON pl.id = ms.plan_id
LEFT JOIN perfiles tp ON tp.id = m.entrenador_asignado
LEFT JOIN asistencias a ON a.miembro_id = m.id
GROUP BY m.id, p.id, ms.id, pl.id, tp.id;
