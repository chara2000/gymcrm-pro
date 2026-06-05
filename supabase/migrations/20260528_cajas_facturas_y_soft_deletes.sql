-- ==========================================
-- MIGRATION: 20260528_cajas_facturas_y_soft_deletes.sql
-- Descripción: Añade tablas operativas faltantes (cajas, gastos, facturas, ventas) 
-- y columnas (deleted_at, estado_pago, total_visitas) requeridas por la UI.
-- ==========================================

-- 1. Añadir columnas de estado_pago, total_visitas y soft delete (deleted_at) a tablas existentes
ALTER TABLE miembros ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE miembros ADD COLUMN IF NOT EXISTS total_visitas INT DEFAULT 0;

ALTER TABLE membresias ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE membresias ADD COLUMN IF NOT EXISTS estado_pago TEXT DEFAULT 'pagado' CHECK (estado_pago IN ('pagado','pendiente','en_mora','anulado'));

ALTER TABLE pagos ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE planes ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE productos ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE perfiles ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE notificaciones ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE campanas ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;

-- 2. Crear tablas financieras y operativas faltantes

-- CAJAS
CREATE TABLE IF NOT EXISTS cajas (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gimnasio_id     UUID REFERENCES gimnasios(id) NOT NULL,
  nombre          TEXT NOT NULL,
  saldo_actual    NUMERIC(10,2) DEFAULT 0,
  estado          TEXT DEFAULT 'abierta' CHECK (estado IN ('abierta', 'cerrada')),
  creado_en       TIMESTAMPTZ DEFAULT NOW(),
  creado_por      UUID REFERENCES perfiles(id),
  deleted_at      TIMESTAMPTZ DEFAULT NULL
);

-- MOVIMIENTOS CAJA
CREATE TABLE IF NOT EXISTS movimientos_caja (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  caja_id         UUID REFERENCES cajas(id) NOT NULL,
  tipo            TEXT NOT NULL CHECK (tipo IN ('ingreso', 'egreso')),
  monto           NUMERIC(10,2) NOT NULL,
  concepto        TEXT NOT NULL,
  metodo_pago     TEXT NOT NULL,
  referencia_id   UUID,
  creado_en       TIMESTAMPTZ DEFAULT NOW(),
  creado_por      UUID REFERENCES perfiles(id)
);

-- GASTOS
CREATE TABLE IF NOT EXISTS gastos (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gimnasio_id     UUID REFERENCES gimnasios(id) NOT NULL,
  monto           NUMERIC(10,2) NOT NULL,
  categoria       TEXT NOT NULL,
  descripcion     TEXT,
  metodo_pago     TEXT,
  fecha           DATE DEFAULT CURRENT_DATE,
  creado_en       TIMESTAMPTZ DEFAULT NOW(),
  creado_por      UUID REFERENCES perfiles(id),
  deleted_at      TIMESTAMPTZ DEFAULT NULL
);

-- FACTURAS
CREATE TABLE IF NOT EXISTS facturas (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gimnasio_id     UUID REFERENCES gimnasios(id) NOT NULL,
  pago_id         UUID REFERENCES pagos(id),
  numero_factura  TEXT UNIQUE NOT NULL,
  url_factura     TEXT,
  monto           NUMERIC(10,2) NOT NULL,
  estado          TEXT DEFAULT 'emitida' CHECK (estado IN ('emitida', 'anulada')),
  creado_en       TIMESTAMPTZ DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ DEFAULT NULL
);

-- VENTAS (POS)
CREATE TABLE IF NOT EXISTS ventas (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gimnasio_id     UUID REFERENCES gimnasios(id) NOT NULL,
  miembro_id      UUID REFERENCES miembros(id),
  total           NUMERIC(10,2) NOT NULL,
  metodo_pago     TEXT NOT NULL,
  estado          TEXT DEFAULT 'completada' CHECK (estado IN ('completada', 'anulada')),
  creado_en       TIMESTAMPTZ DEFAULT NOW(),
  creado_por      UUID REFERENCES perfiles(id),
  deleted_at      TIMESTAMPTZ DEFAULT NULL
);

-- DETALLES VENTA
CREATE TABLE IF NOT EXISTS detalles_venta (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  venta_id        UUID REFERENCES ventas(id) NOT NULL ON DELETE CASCADE,
  producto_id     UUID REFERENCES productos(id) NOT NULL,
  cantidad        INT NOT NULL CHECK (cantidad > 0),
  precio_unitario NUMERIC(10,2) NOT NULL,
  subtotal        NUMERIC(10,2) NOT NULL
);

-- 3. Activar RLS en las nuevas tablas
ALTER TABLE cajas ENABLE ROW LEVEL SECURITY;
ALTER TABLE movimientos_caja ENABLE ROW LEVEL SECURITY;
ALTER TABLE gastos ENABLE ROW LEVEL SECURITY;
ALTER TABLE facturas ENABLE ROW LEVEL SECURITY;
ALTER TABLE ventas ENABLE ROW LEVEL SECURITY;
ALTER TABLE detalles_venta ENABLE ROW LEVEL SECURITY;

-- 4. Definir políticas de seguridad para las nuevas tablas

-- CAJAS
CREATE POLICY "cajas_select_mismo_gym" ON cajas FOR SELECT
  USING (gimnasio_id = mi_gimnasio_id());
CREATE POLICY "cajas_all_operativos" ON cajas FOR ALL
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','recepcionista'))
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','recepcionista'));

-- MOVIMIENTOS CAJA
CREATE POLICY "mov_caja_select_mismo_gym" ON movimientos_caja FOR SELECT
  USING (caja_id IN (SELECT id FROM cajas WHERE gimnasio_id = mi_gimnasio_id()));
CREATE POLICY "mov_caja_all_operativos" ON movimientos_caja FOR ALL
  USING (caja_id IN (SELECT id FROM cajas WHERE gimnasio_id = mi_gimnasio_id()) AND mi_rol() IN ('super_admin','admin','recepcionista'))
  WITH CHECK (caja_id IN (SELECT id FROM cajas WHERE gimnasio_id = mi_gimnasio_id()) AND mi_rol() IN ('super_admin','admin','recepcionista'));

-- GASTOS
CREATE POLICY "gastos_select_mismo_gym" ON gastos FOR SELECT
  USING (gimnasio_id = mi_gimnasio_id());
CREATE POLICY "gastos_all_operativos" ON gastos FOR ALL
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin'))
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin'));

-- FACTURAS
CREATE POLICY "facturas_select_mismo_gym" ON facturas FOR SELECT
  USING (
    gimnasio_id = mi_gimnasio_id()
    AND (
      mi_rol() IN ('super_admin','admin','recepcionista')
      OR pago_id IN (SELECT id FROM pagos WHERE miembro_id IN (SELECT id FROM miembros WHERE perfil_id = auth.uid()))
    )
  );
CREATE POLICY "facturas_all_operativos" ON facturas FOR ALL
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','recepcionista'))
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','recepcionista'));

-- VENTAS
CREATE POLICY "ventas_select_mismo_gym" ON ventas FOR SELECT
  USING (
    gimnasio_id = mi_gimnasio_id()
    AND (
      mi_rol() IN ('super_admin','admin','recepcionista','entrenador')
      OR miembro_id IN (SELECT id FROM miembros WHERE perfil_id = auth.uid())
    )
  );
CREATE POLICY "ventas_all_operativos" ON ventas FOR ALL
  USING (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','recepcionista'))
  WITH CHECK (gimnasio_id = mi_gimnasio_id() AND mi_rol() IN ('super_admin','admin','recepcionista'));

-- DETALLES VENTA
CREATE POLICY "detalles_venta_select_mismo_gym" ON detalles_venta FOR SELECT
  USING (venta_id IN (SELECT id FROM ventas WHERE gimnasio_id = mi_gimnasio_id()));
CREATE POLICY "detalles_venta_all_operativos" ON detalles_venta FOR ALL
  USING (venta_id IN (SELECT id FROM ventas WHERE gimnasio_id = mi_gimnasio_id()) AND mi_rol() IN ('super_admin','admin','recepcionista'))
  WITH CHECK (venta_id IN (SELECT id FROM ventas WHERE gimnasio_id = mi_gimnasio_id()) AND mi_rol() IN ('super_admin','admin','recepcionista'));
