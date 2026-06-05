-- ==========================================
-- Hardening producción: push logs, realtime, flags auth
-- ==========================================

ALTER TABLE public.perfiles
  ADD COLUMN IF NOT EXISTS requiere_cambio_password BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.perfiles
  ADD COLUMN IF NOT EXISTS push_token TEXT;

-- Log de envíos push para trazabilidad operativa
CREATE TABLE IF NOT EXISTS public.push_envios_log (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id    UUID REFERENCES public.perfiles(id) ON DELETE SET NULL,
  push_token    TEXT,
  titulo        TEXT,
  cuerpo        TEXT,
  estado        TEXT NOT NULL DEFAULT 'pendiente'
                CHECK (estado IN ('pendiente', 'enviado', 'fallido', 'token_invalido')),
  error_detalle TEXT,
  gimnasio_id   UUID REFERENCES public.gimnasios(id) ON DELETE SET NULL,
  creado_en     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_push_envios_log_usuario ON public.push_envios_log(usuario_id, creado_en DESC);
CREATE INDEX IF NOT EXISTS idx_push_envios_log_estado ON public.push_envios_log(estado, creado_en DESC);

ALTER TABLE public.push_envios_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "push_envios_log_select_staff" ON public.push_envios_log;
CREATE POLICY "push_envios_log_select_staff" ON public.push_envios_log
  FOR SELECT TO authenticated
  USING (
    public.mi_rol() IN ('super_admin', 'admin', 'recepcionista')
    AND (gimnasio_id IS NULL OR gimnasio_id = public.mi_gimnasio_id())
  );

DROP POLICY IF EXISTS "push_envios_log_insert_service" ON public.push_envios_log;
CREATE POLICY "push_envios_log_insert_service" ON public.push_envios_log
  FOR INSERT TO authenticated
  WITH CHECK (public.mi_rol() IN ('super_admin', 'admin', 'recepcionista', 'entrenador'));

-- Realtime: tablas operativas clave (idempotente)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'notificaciones'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notificaciones;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'reservas_clase'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.reservas_clase;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'medidas_corporales'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.medidas_corporales;
  END IF;
END $$;
