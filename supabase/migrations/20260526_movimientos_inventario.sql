CREATE TABLE IF NOT EXISTS public.movimientos_inventario (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gimnasio_id uuid NOT NULL REFERENCES public.gimnasios(id) ON DELETE CASCADE,
  producto_id uuid NOT NULL REFERENCES public.productos(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('entrada', 'salida', 'ajuste', 'venta')),
  cantidad integer NOT NULL CHECK (cantidad > 0),
  stock_anterior integer NOT NULL DEFAULT 0,
  stock_nuevo integer NOT NULL DEFAULT 0,
  motivo text,
  referencia_id uuid,
  creado_en timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.perfiles(id)
);

CREATE INDEX IF NOT EXISTS idx_movimientos_inventario_gym ON public.movimientos_inventario(gimnasio_id, creado_en DESC);

ALTER TABLE public.movimientos_inventario ENABLE ROW LEVEL SECURITY;

CREATE POLICY movimientos_inventario_mismo_gym ON public.movimientos_inventario
  FOR ALL USING (gimnasio_id = public.mi_gimnasio_id());
