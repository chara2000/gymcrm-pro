-- ============================================
-- GYMCRM PRO - SCHEMA COMPLETO
-- ============================================

-- Extensiones
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================
-- GIMNASIOS (crear primero por FK)
-- ============================
CREATE TABLE IF NOT EXISTS gimnasios (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre        TEXT NOT NULL,
  url_logo      TEXT,
  color_marca   TEXT DEFAULT '#E8FF00',
  direccion     TEXT,
  ciudad        TEXT,
  pais          TEXT DEFAULT 'Colombia',
  telefono      TEXT,
  email         TEXT,
  zona_horaria  TEXT DEFAULT 'America/Bogota',
  capacidad_maxima INT DEFAULT 100,
  esta_activo   BOOLEAN DEFAULT TRUE,
  configuracion JSONB DEFAULT '{}',
  creado_en     TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- PERFILES DE USUARIO
-- ============================
CREATE TABLE IF NOT EXISTS perfiles (
  id             UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  nombre_completo TEXT NOT NULL,
  email          TEXT UNIQUE NOT NULL,
  telefono       TEXT,
  url_avatar     TEXT,
  rol            TEXT NOT NULL DEFAULT 'miembro'
                 CHECK (rol IN ('super_admin','admin','entrenador','recepcionista','miembro')),
  gimnasio_id    UUID REFERENCES gimnasios(id),
  esta_activo    BOOLEAN DEFAULT TRUE,
  creado_en      TIMESTAMPTZ DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- MIEMBROS
-- ============================
CREATE TABLE IF NOT EXISTS miembros (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  perfil_id             UUID REFERENCES perfiles(id) ON DELETE CASCADE,
  gimnasio_id           UUID REFERENCES gimnasios(id),
  codigo_miembro        TEXT UNIQUE,
  estado                TEXT DEFAULT 'activo'
                        CHECK (estado IN ('activo','inactivo','suspendido','prospecto')),
  fecha_ingreso         DATE DEFAULT CURRENT_DATE,
  fecha_nacimiento      DATE,
  genero                TEXT CHECK (genero IN ('M','F','otro')),
  tipo_sangre           TEXT,
  contacto_emergencia   TEXT,
  telefono_emergencia   TEXT,
  notas_medicas         TEXT,
  objetivos             TEXT[],
  nivel_fisico          TEXT DEFAULT 'principiante'
                        CHECK (nivel_fisico IN ('principiante','intermedio','avanzado')),
  entrenador_asignado   UUID REFERENCES perfiles(id),
  referido_por          UUID REFERENCES miembros(id),
  puntos                INT DEFAULT 0,
  tier                  TEXT DEFAULT 'bronce'
                        CHECK (tier IN ('bronce','plata','oro','elite')),
  notas                 TEXT,
  etiquetas             TEXT[],
  metadata              JSONB DEFAULT '{}',
  creado_en             TIMESTAMPTZ DEFAULT NOW(),
  actualizado_en        TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- PLANES
-- ============================
CREATE TABLE IF NOT EXISTS planes (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gimnasio_id    UUID REFERENCES gimnasios(id),
  nombre         TEXT NOT NULL,
  descripcion    TEXT,
  precio         NUMERIC(10,2) NOT NULL,
  moneda         TEXT DEFAULT 'COP',
  duracion_dias  INT NOT NULL,
  caracteristicas TEXT[],
  max_clases     INT,
  esta_activo    BOOLEAN DEFAULT TRUE,
  color          TEXT DEFAULT '#E8FF00',
  orden          INT DEFAULT 0,
  creado_en      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- MEMBRESÍAS
-- ============================
CREATE TABLE IF NOT EXISTS membresias (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  miembro_id     UUID REFERENCES miembros(id) ON DELETE CASCADE,
  plan_id        UUID REFERENCES planes(id),
  gimnasio_id    UUID REFERENCES gimnasios(id),
  estado         TEXT DEFAULT 'activo'
                 CHECK (estado IN ('activo','vencido','cancelado','congelado','pendiente')),
  fecha_inicio   DATE NOT NULL,
  fecha_fin      DATE NOT NULL,
  renovacion_auto BOOLEAN DEFAULT TRUE,
  descuento_pct  NUMERIC(5,2) DEFAULT 0,
  codigo_promo   TEXT,
  precio_pagado  NUMERIC(10,2) NOT NULL,
  notas          TEXT,
  creado_en      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- PAGOS
-- ============================
CREATE TABLE IF NOT EXISTS pagos (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  membresia_id    UUID REFERENCES membresias(id),
  miembro_id      UUID REFERENCES miembros(id),
  gimnasio_id     UUID REFERENCES gimnasios(id),
  monto           NUMERIC(10,2) NOT NULL,
  moneda          TEXT DEFAULT 'COP',
  metodo          TEXT CHECK (metodo IN ('efectivo','tarjeta','transferencia','nequi','daviplata','wompi')),
  estado          TEXT DEFAULT 'pendiente'
                  CHECK (estado IN ('pendiente','completado','fallido','reembolsado')),
  referencia      TEXT UNIQUE,
  numero_factura  TEXT UNIQUE,
  url_factura     TEXT,
  pagado_en       TIMESTAMPTZ,
  notas           TEXT,
  metadata        JSONB DEFAULT '{}',
  creado_en       TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- TIPOS DE CLASE
-- ============================
CREATE TABLE IF NOT EXISTS tipos_clase (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gimnasio_id UUID REFERENCES gimnasios(id),
  nombre      TEXT NOT NULL,
  descripcion TEXT,
  duracion_minutos INT NOT NULL,
  color       TEXT DEFAULT '#E8FF00',
  icono       TEXT,
  intensidad  TEXT DEFAULT 'media'
              CHECK (intensidad IN ('baja','media','alta','extrema')),
  es_virtual  BOOLEAN DEFAULT FALSE,
  esta_activo BOOLEAN DEFAULT TRUE
);

-- ============================
-- HORARIOS DE CLASE
-- ============================
CREATE TABLE IF NOT EXISTS horarios_clase (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gimnasio_id     UUID REFERENCES gimnasios(id),
  tipo_clase_id   UUID REFERENCES tipos_clase(id),
  entrenador_id   UUID REFERENCES perfiles(id),
  sala            TEXT,
  dias_semana     INT[],
  hora_inicio     TIME NOT NULL,
  capacidad_maxima INT NOT NULL,
  esta_activo     BOOLEAN DEFAULT TRUE,
  enlace_zoom     TEXT,
  creado_en       TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- SESIONES DE CLASE
-- ============================
CREATE TABLE IF NOT EXISTS sesiones_clase (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  horario_id      UUID REFERENCES horarios_clase(id),
  gimnasio_id     UUID REFERENCES gimnasios(id),
  fecha           DATE NOT NULL,
  estado          TEXT DEFAULT 'programada'
                  CHECK (estado IN ('programada','en_progreso','completada','cancelada')),
  asistentes_count INT DEFAULT 0,
  notas           TEXT,
  creado_en       TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- RESERVAS DE CLASE
-- ============================
CREATE TABLE IF NOT EXISTS reservas_clase (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sesion_id   UUID REFERENCES sesiones_clase(id),
  miembro_id  UUID REFERENCES miembros(id),
  gimnasio_id UUID REFERENCES gimnasios(id),
  estado      TEXT DEFAULT 'confirmada'
              CHECK (estado IN ('confirmada','lista_espera','cancelada','asistio','no_asistio')),
  hizo_checkin BOOLEAN DEFAULT FALSE,
  checkin_en  TIMESTAMPTZ,
  calificacion INT CHECK (calificacion BETWEEN 1 AND 5),
  comentario  TEXT,
  reservado_en TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- ASISTENCIA GENERAL
-- ============================
CREATE TABLE IF NOT EXISTS asistencias (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  miembro_id  UUID REFERENCES miembros(id),
  gimnasio_id UUID REFERENCES gimnasios(id),
  entrada     TIMESTAMPTZ DEFAULT NOW(),
  salida      TIMESTAMPTZ,
  sesion_id   UUID REFERENCES sesiones_clase(id),
  metodo      TEXT DEFAULT 'qr'
              CHECK (metodo IN ('qr','nfc','manual','pin','biometrico')),
  registrado_por UUID REFERENCES perfiles(id)
);

-- ============================
-- PLANES DE ENTRENAMIENTO
-- ============================
CREATE TABLE IF NOT EXISTS planes_entrenamiento (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  miembro_id   UUID REFERENCES miembros(id),
  entrenador_id UUID REFERENCES perfiles(id),
  nombre       TEXT NOT NULL,
  descripcion  TEXT,
  objetivo     TEXT,
  semanas      INT DEFAULT 4,
  estado       TEXT DEFAULT 'activo'
               CHECK (estado IN ('borrador','activo','completado','archivado')),
  fecha_inicio DATE,
  fecha_fin    DATE,
  creado_en    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- EJERCICIOS
-- ============================
CREATE TABLE IF NOT EXISTS ejercicios (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gimnasio_id   UUID REFERENCES gimnasios(id),
  nombre        TEXT NOT NULL,
  grupo_muscular TEXT[],
  equipo        TEXT[],
  dificultad    TEXT DEFAULT 'principiante',
  url_video     TEXT,
  miniatura     TEXT,
  instrucciones TEXT,
  es_global     BOOLEAN DEFAULT FALSE
);

-- ============================
-- MEDIDAS CORPORALES
-- ============================
CREATE TABLE IF NOT EXISTS medidas_corporales (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  miembro_id   UUID REFERENCES miembros(id),
  fecha        DATE DEFAULT CURRENT_DATE,
  peso_kg      NUMERIC(5,2),
  altura_cm    NUMERIC(5,2),
  grasa_corporal NUMERIC(5,2),
  masa_muscular  NUMERIC(5,2),
  imc          NUMERIC(5,2) GENERATED ALWAYS AS
               (ROUND((peso_kg / POWER(altura_cm/100,2))::numeric, 2)) STORED,
  cintura_cm   NUMERIC(5,2),
  cadera_cm    NUMERIC(5,2),
  pecho_cm     NUMERIC(5,2),
  brazo_cm     NUMERIC(5,2),
  muslo_cm     NUMERIC(5,2),
  notas        TEXT,
  url_foto     TEXT,
  registrado_por UUID REFERENCES perfiles(id),
  creado_en    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- PRODUCTOS E INVENTARIO
-- ============================
CREATE TABLE IF NOT EXISTS productos (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gimnasio_id UUID REFERENCES gimnasios(id),
  nombre      TEXT NOT NULL,
  descripcion TEXT,
  categoria   TEXT,
  sku         TEXT UNIQUE,
  precio      NUMERIC(10,2) NOT NULL,
  costo       NUMERIC(10,2),
  stock       INT DEFAULT 0,
  stock_minimo INT DEFAULT 5,
  url_imagen  TEXT,
  esta_activo BOOLEAN DEFAULT TRUE,
  creado_en   TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- LEADS / CRM PIPELINE
-- ============================
CREATE TABLE IF NOT EXISTS leads (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gimnasio_id    UUID REFERENCES gimnasios(id),
  nombre_completo TEXT NOT NULL,
  email          TEXT,
  telefono       TEXT,
  fuente         TEXT CHECK (fuente IN ('web','instagram','facebook','referido','presencial','whatsapp','google','otro')),
  estado         TEXT DEFAULT 'nuevo'
                 CHECK (estado IN ('nuevo','contactado','visita_agendada','visito','convertido','perdido')),
  asignado_a     UUID REFERENCES perfiles(id),
  interesado_en  TEXT,
  notas          TEXT,
  ultimo_contacto TIMESTAMPTZ,
  fecha_visita   TIMESTAMPTZ,
  convertido_en  TIMESTAMPTZ,
  miembro_id     UUID REFERENCES miembros(id),
  etiquetas      TEXT[],
  creado_en      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- CAMPAÑAS DE COMUNICACIÓN
-- ============================
CREATE TABLE IF NOT EXISTS campanas (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gimnasio_id  UUID REFERENCES gimnasios(id),
  nombre       TEXT NOT NULL,
  tipo         TEXT CHECK (tipo IN ('email','whatsapp','sms','push')),
  estado       TEXT DEFAULT 'borrador'
               CHECK (estado IN ('borrador','programada','enviada','cancelada')),
  asunto       TEXT,
  contenido    TEXT NOT NULL,
  segmento     JSONB DEFAULT '{}',
  programada_para TIMESTAMPTZ,
  enviados_count INT DEFAULT 0,
  aperturas_count INT DEFAULT 0,
  clics_count  INT DEFAULT 0,
  creado_por   UUID REFERENCES perfiles(id),
  creado_en    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- NOTIFICACIONES
-- ============================
CREATE TABLE IF NOT EXISTS notificaciones (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  usuario_id UUID REFERENCES perfiles(id),
  titulo     TEXT NOT NULL,
  cuerpo     TEXT,
  tipo       TEXT,
  leida      BOOLEAN DEFAULT FALSE,
  url_accion TEXT,
  creado_en  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- LOGROS Y GAMIFICACIÓN
-- ============================
CREATE TABLE IF NOT EXISTS logros (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gimnasio_id UUID REFERENCES gimnasios(id),
  nombre      TEXT NOT NULL,
  descripcion TEXT,
  icono       TEXT,
  puntos      INT DEFAULT 0,
  condicion   JSONB,
  esta_activo BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS logros_miembro (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  miembro_id   UUID REFERENCES miembros(id),
  logro_id     UUID REFERENCES logros(id),
  ganado_en    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(miembro_id, logro_id)
);

-- ============================
-- LOGS DE AUDITORÍA (app)
-- ============================
CREATE TABLE IF NOT EXISTS logs_auditoria (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  usuario_id  UUID REFERENCES perfiles(id) ON DELETE SET NULL,
  accion      TEXT NOT NULL,
  modulo      TEXT NOT NULL,
  detalles    JSONB DEFAULT '{}',
  ip          TEXT,
  user_agent  TEXT,
  gimnasio_id UUID REFERENCES gimnasios(id) ON DELETE SET NULL,
  creado_en   TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- AUDIT LOG (legacy / admin)
-- ============================
CREATE TABLE IF NOT EXISTS audit_logs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  usuario_id  UUID REFERENCES perfiles(id),
  gimnasio_id UUID REFERENCES gimnasios(id),
  accion      TEXT NOT NULL,
  recurso     TEXT NOT NULL,
  recurso_id  UUID,
  datos_anteriores JSONB,
  datos_nuevos     JSONB,
  ip_address  INET,
  creado_en   TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- ÍNDICES DE RENDIMIENTO
-- ============================
CREATE INDEX IF NOT EXISTS idx_miembros_gimnasio ON miembros(gimnasio_id);
CREATE INDEX IF NOT EXISTS idx_miembros_estado ON miembros(estado);
CREATE INDEX IF NOT EXISTS idx_membresias_miembro ON membresias(miembro_id);
CREATE INDEX IF NOT EXISTS idx_membresias_estado ON membresias(estado);
CREATE INDEX IF NOT EXISTS idx_membresias_fecha_fin ON membresias(fecha_fin);
CREATE INDEX IF NOT EXISTS idx_pagos_miembro ON pagos(miembro_id);
CREATE INDEX IF NOT EXISTS idx_pagos_estado ON pagos(estado);
CREATE INDEX IF NOT EXISTS idx_pagos_creado ON pagos(creado_en DESC);
CREATE INDEX IF NOT EXISTS idx_asistencias_miembro ON asistencias(miembro_id);
CREATE INDEX IF NOT EXISTS idx_asistencias_entrada ON asistencias(entrada DESC);
CREATE INDEX IF NOT EXISTS idx_asistencias_gimnasio_entrada ON asistencias(gimnasio_id, entrada);
CREATE INDEX IF NOT EXISTS idx_leads_gimnasio ON leads(gimnasio_id);
CREATE INDEX IF NOT EXISTS idx_leads_estado ON leads(estado);
CREATE INDEX IF NOT EXISTS idx_notificaciones_usuario ON notificaciones(usuario_id, leida);

-- ============================
-- VISTAS ÚTILES
-- ============================

-- Vista miembros completos (respeta RLS del usuario que consulta)
CREATE OR REPLACE VIEW miembros_completos
WITH (security_invoker = true) AS
SELECT
  m.*,
  p.nombre_completo, p.email, p.telefono, p.url_avatar,
  ms.estado AS estado_membresia,
  ms.fecha_fin AS fin_membresia,
  pl.nombre AS nombre_plan,
  pl.precio AS precio_plan,
  tp.nombre_completo AS nombre_entrenador,
  COUNT(DISTINCT a.id) AS total_visitas,
  MAX(a.entrada) AS ultima_visita
FROM miembros m
JOIN perfiles p ON p.id = m.perfil_id
LEFT JOIN membresias ms ON ms.miembro_id = m.id AND ms.estado = 'activo'
LEFT JOIN planes pl ON pl.id = ms.plan_id
LEFT JOIN perfiles tp ON tp.id = m.entrenador_asignado
LEFT JOIN asistencias a ON a.miembro_id = m.id
GROUP BY m.id, p.id, ms.id, pl.id, tp.id;

-- Vista ingresos mensuales
CREATE OR REPLACE VIEW ingresos_mensuales AS
SELECT
  DATE_TRUNC('month', pagado_en) AS mes,
  gimnasio_id,
  COUNT(*) AS total_pagos,
  SUM(monto) AS total_monto,
  COUNT(CASE WHEN metodo = 'efectivo' THEN 1 END) AS conteo_efectivo,
  COUNT(CASE WHEN metodo = 'tarjeta' THEN 1 END) AS conteo_tarjeta,
  COUNT(CASE WHEN metodo = 'nequi' THEN 1 END) AS conteo_nequi
FROM pagos
WHERE estado = 'completado'
GROUP BY 1, 2;

-- ============================
-- FUNCIONES Y TRIGGERS
-- ============================

-- Auto-actualizar actualizado_en
CREATE OR REPLACE FUNCTION actualizar_actualizado_en()
RETURNS TRIGGER AS $$
BEGIN
  NEW.actualizado_en = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER miembros_actualizado_en
  BEFORE UPDATE ON miembros
  FOR EACH ROW EXECUTE FUNCTION actualizar_actualizado_en();

CREATE OR REPLACE TRIGGER perfiles_actualizado_en
  BEFORE UPDATE ON perfiles
  FOR EACH ROW EXECUTE FUNCTION actualizar_actualizado_en();

-- Generar código único de miembro
CREATE OR REPLACE FUNCTION generar_codigo_miembro()
RETURNS TRIGGER AS $$
BEGIN
  NEW.codigo_miembro = 'GYM-' || UPPER(SUBSTR(MD5(NEW.id::text), 1, 8));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER miembros_codigo_gen
  BEFORE INSERT ON miembros
  FOR EACH ROW
  WHEN (NEW.codigo_miembro IS NULL)
  EXECUTE FUNCTION generar_codigo_miembro();

-- Función churn score
CREATE OR REPLACE FUNCTION obtener_churn_score(uuid_miembro UUID)
RETURNS INT AS $$
DECLARE
  dias_desde_ultima INT;
  score INT := 0;
BEGIN
  SELECT COALESCE(EXTRACT(DAY FROM NOW() - MAX(entrada))::INT, 60)
    INTO dias_desde_ultima
    FROM asistencias WHERE miembro_id = uuid_miembro;

  IF dias_desde_ultima > 30 THEN score := score + 50;
  ELSIF dias_desde_ultima > 15 THEN score := score + 30;
  ELSIF dias_desde_ultima > 7  THEN score := score + 10;
  END IF;

  RETURN LEAST(score, 100);
END;
$$ LANGUAGE plpgsql STABLE;

-- Auto-crear perfil al registrar usuario en auth (rol NUNCA desde metadata)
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

CREATE OR REPLACE TRIGGER al_crear_usuario
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION manejar_nuevo_usuario();

-- ============================
-- ROW LEVEL SECURITY
-- ============================

ALTER TABLE gimnasios ENABLE ROW LEVEL SECURITY;
ALTER TABLE perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE miembros ENABLE ROW LEVEL SECURITY;
ALTER TABLE membresias ENABLE ROW LEVEL SECURITY;
ALTER TABLE pagos ENABLE ROW LEVEL SECURITY;
ALTER TABLE asistencias ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservas_clase ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE planes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tipos_clase ENABLE ROW LEVEL SECURITY;
ALTER TABLE horarios_clase ENABLE ROW LEVEL SECURITY;
ALTER TABLE sesiones_clase ENABLE ROW LEVEL SECURITY;
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE campanas ENABLE ROW LEVEL SECURITY;
ALTER TABLE logros ENABLE ROW LEVEL SECURITY;
ALTER TABLE logros_miembro ENABLE ROW LEVEL SECURITY;
ALTER TABLE planes_entrenamiento ENABLE ROW LEVEL SECURITY;
ALTER TABLE medidas_corporales ENABLE ROW LEVEL SECURITY;
ALTER TABLE ejercicios ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE logs_auditoria ENABLE ROW LEVEL SECURITY;

-- Función helper: obtener gimnasio_id del usuario actual
CREATE OR REPLACE FUNCTION mi_gimnasio_id()
RETURNS UUID AS $$
  SELECT gimnasio_id FROM perfiles WHERE id = auth.uid()
$$ LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public;

-- Función helper: obtener rol del usuario actual
CREATE OR REPLACE FUNCTION mi_rol()
RETURNS TEXT AS $$
  SELECT rol FROM perfiles WHERE id = auth.uid()
$$ LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public;

-- Políticas: perfiles
CREATE POLICY "perfiles_ver_propio" ON perfiles FOR SELECT USING (id = auth.uid());
CREATE POLICY "perfiles_actualizar_propio" ON perfiles FOR UPDATE USING (id = auth.uid());
CREATE POLICY "perfiles_admin_ver_todos" ON perfiles FOR SELECT
  USING (mi_rol() IN ('super_admin','admin','entrenador','recepcionista'));

-- Políticas: miembros (scope por tenant y rol)
CREATE POLICY "miembros_select_scope" ON miembros FOR SELECT
  USING (
    gimnasio_id = mi_gimnasio_id()
    AND (perfil_id = auth.uid() OR mi_rol() IN ('super_admin','admin','entrenador','recepcionista'))
  );
CREATE POLICY "miembros_insert_operativos" ON miembros FOR INSERT
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','recepcionista'));
CREATE POLICY "miembros_update_operativos" ON miembros FOR UPDATE
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'))
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'));
CREATE POLICY "miembros_delete_admin" ON miembros FOR DELETE
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin'));

-- Políticas: membresías
CREATE POLICY "membresias_select_scope" ON membresias FOR SELECT
  USING (
    gimnasio_id = mi_gimnasio_id()
    AND (
      mi_rol() IN ('super_admin','admin','entrenador','recepcionista')
      OR miembro_id IN (SELECT id FROM miembros WHERE perfil_id = auth.uid())
    )
  );
CREATE POLICY "membresias_insert_operativos" ON membresias FOR INSERT
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','recepcionista'));
CREATE POLICY "membresias_update_operativos" ON membresias FOR UPDATE
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','recepcionista'))
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','recepcionista'));
CREATE POLICY "membresias_delete_admin" ON membresias FOR DELETE
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin'));

-- Políticas: pagos
CREATE POLICY "pagos_select_scope" ON pagos FOR SELECT
  USING (
    gimnasio_id = mi_gimnasio_id()
    AND (
      mi_rol() IN ('super_admin','admin','recepcionista')
      OR miembro_id IN (SELECT id FROM miembros WHERE perfil_id = auth.uid())
    )
  );
CREATE POLICY "pagos_insert_operativos" ON pagos FOR INSERT
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','recepcionista'));
CREATE POLICY "pagos_update_operativos" ON pagos FOR UPDATE
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','recepcionista'))
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','recepcionista'));
CREATE POLICY "pagos_delete_admin" ON pagos FOR DELETE
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin'));

-- Políticas: asistencias
CREATE POLICY "asistencias_select_scope" ON asistencias FOR SELECT
  USING (
    gimnasio_id = mi_gimnasio_id()
    AND (
      mi_rol() IN ('super_admin','admin','entrenador','recepcionista')
      OR miembro_id IN (SELECT id FROM miembros WHERE perfil_id = auth.uid())
    )
  );
CREATE POLICY "asistencias_insert_operativos" ON asistencias FOR INSERT
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'));
CREATE POLICY "asistencias_update_operativos" ON asistencias FOR UPDATE
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'))
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'));
CREATE POLICY "asistencias_delete_admin" ON asistencias FOR DELETE
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin'));

-- Políticas: leads
CREATE POLICY "leads_select_operativos" ON leads FOR SELECT
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'));
CREATE POLICY "leads_insert_operativos" ON leads FOR INSERT
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'));
CREATE POLICY "leads_update_operativos" ON leads FOR UPDATE
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'))
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'));
CREATE POLICY "leads_delete_admin" ON leads FOR DELETE
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin'));

-- Políticas: notificaciones propias + envío operativo controlado
CREATE POLICY "notificaciones_select_propias" ON notificaciones FOR SELECT
  USING (usuario_id = auth.uid());
CREATE POLICY "notificaciones_update_propias" ON notificaciones FOR UPDATE
  USING (usuario_id = auth.uid())
  WITH CHECK (usuario_id = auth.uid());
CREATE POLICY "notificaciones_delete_propias" ON notificaciones FOR DELETE
  USING (usuario_id = auth.uid());
CREATE POLICY "notificaciones_insert_operativos" ON notificaciones FOR INSERT
  WITH CHECK (
    (
      usuario_id = auth.uid()
      AND EXISTS (SELECT 1 FROM perfiles p WHERE p.id = auth.uid())
    )
    OR (
      mi_rol() IN ('super_admin','admin','entrenador','recepcionista')
      AND EXISTS (
        SELECT 1
        FROM perfiles p_dest
        WHERE p_dest.id = usuario_id
          AND p_dest.gimnasio_id = mi_gimnasio_id()
      )
    )
  );

-- Políticas: planes visibles para miembros del gym
CREATE POLICY "planes_mismo_gym" ON planes FOR SELECT
  USING (gimnasio_id = mi_gimnasio_id() OR gimnasio_id IS NULL);
CREATE POLICY "planes_admin" ON planes FOR ALL
  USING (mi_rol() IN ('super_admin','admin') AND gimnasio_id = mi_gimnasio_id());

-- Políticas granulares para tablas de operación
CREATE POLICY "tipos_clase_select_mismo_gym" ON tipos_clase FOR SELECT
  USING (gimnasio_id = mi_gimnasio_id());
CREATE POLICY "tipos_clase_write_operativos" ON tipos_clase FOR ALL
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'))
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'));

CREATE POLICY "horarios_clase_select_mismo_gym" ON horarios_clase FOR SELECT
  USING (gimnasio_id = mi_gimnasio_id());
CREATE POLICY "horarios_clase_write_operativos" ON horarios_clase FOR ALL
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'))
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'));

CREATE POLICY "sesiones_clase_select_mismo_gym" ON sesiones_clase FOR SELECT
  USING (gimnasio_id = mi_gimnasio_id());
CREATE POLICY "sesiones_clase_write_operativos" ON sesiones_clase FOR ALL
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'))
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'));

CREATE POLICY "reservas_clase_select_mismo_gym" ON reservas_clase FOR SELECT
  USING (gimnasio_id = mi_gimnasio_id());
CREATE POLICY "reservas_clase_write_operativos" ON reservas_clase FOR ALL
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'))
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'));

CREATE POLICY "productos_mismo_gym" ON productos FOR ALL USING (gimnasio_id = mi_gimnasio_id());

CREATE POLICY "campanas_select_operativos" ON campanas FOR SELECT
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'));
CREATE POLICY "campanas_write_operativos" ON campanas FOR ALL
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'))
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','entrenador','recepcionista'));
CREATE POLICY "logros_mismo_gym" ON logros FOR SELECT USING (gimnasio_id = mi_gimnasio_id() OR gimnasio_id IS NULL);
CREATE POLICY "logros_miembro_propio" ON logros_miembro FOR SELECT USING (
  miembro_id IN (SELECT id FROM miembros WHERE gimnasio_id = mi_gimnasio_id())
);
CREATE POLICY "ejercicios_acceso" ON ejercicios FOR SELECT USING (
  gimnasio_id = mi_gimnasio_id() OR es_global = TRUE
);
CREATE POLICY "planes_entreno_mismo_gym" ON planes_entrenamiento FOR ALL USING (
  (miembro_id IS NULL AND gimnasio_id = mi_gimnasio_id())
  OR (COALESCE(es_plantilla, false) = true AND gimnasio_id = mi_gimnasio_id())
  OR (miembro_id IN (SELECT id FROM miembros WHERE gimnasio_id = mi_gimnasio_id()))
);
CREATE POLICY "medidas_mismo_gym" ON medidas_corporales FOR ALL USING (
  miembro_id IN (SELECT id FROM miembros WHERE gimnasio_id = mi_gimnasio_id())
);
CREATE POLICY "gimnasios_ver" ON gimnasios FOR SELECT USING (id = mi_gimnasio_id());
CREATE POLICY "gimnasios_admin" ON gimnasios FOR ALL USING (
  mi_rol() IN ('super_admin','admin') AND id = mi_gimnasio_id()
);
CREATE POLICY "audit_mismo_gym" ON audit_logs FOR SELECT
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin'));

CREATE POLICY "logs_auditoria_insert" ON logs_auditoria FOR INSERT
  TO authenticated WITH CHECK (true);
CREATE POLICY "logs_auditoria_select" ON logs_auditoria FOR SELECT
  TO authenticated USING (
    mi_rol() = 'super_admin'
    OR gimnasio_id = mi_gimnasio_id()
    OR (
      (detalles->>'gimnasio_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      AND (detalles->>'gimnasio_id')::uuid = mi_gimnasio_id()
    )
  );
