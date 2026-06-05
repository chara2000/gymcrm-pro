-- Endurece registrar_venta_inventario:
-- - valida tenant (p_gimnasio_id = mi_gimnasio_id)
-- - valida rol autorizado
-- - valida cantidades/precios positivos
-- - recalcula total contra productos (no confía en p_total del cliente)

CREATE OR REPLACE FUNCTION public.registrar_venta_inventario(
  p_gimnasio_id uuid,
  p_total numeric,
  p_metodo_pago text,
  p_items jsonb,
  p_miembro_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_venta_id uuid;
  item jsonb;
  v_producto_id uuid;
  v_cantidad int;
  v_precio_cliente numeric;
  v_precio_db numeric;
  v_stock int;
  v_nombre text;
  v_subtotal numeric;
  v_total_db numeric := 0;
  v_rol text;
  v_uid uuid;
BEGIN
  v_uid := auth.uid();
  v_rol := public.mi_rol();

  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  IF p_gimnasio_id IS DISTINCT FROM public.mi_gimnasio_id() THEN
    RAISE EXCEPTION 'No autorizado para operar este gimnasio';
  END IF;

  IF v_rol NOT IN ('super_admin', 'admin', 'recepcionista') THEN
    RAISE EXCEPTION 'Rol no autorizado para registrar ventas';
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'La venta debe incluir al menos un ítem';
  END IF;

  IF p_miembro_id IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM miembros m
    WHERE m.id = p_miembro_id
      AND m.gimnasio_id = p_gimnasio_id
  ) THEN
    RAISE EXCEPTION 'Miembro inválido para este gimnasio';
  END IF;

  FOR item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_producto_id := (item->>'producto_id')::uuid;
    v_cantidad := COALESCE((item->>'cantidad')::int, 0);
    v_precio_cliente := COALESCE((item->>'precio_unitario')::numeric, 0);

    IF v_cantidad <= 0 THEN
      RAISE EXCEPTION 'Cantidad inválida para producto %', v_producto_id;
    END IF;
    IF v_precio_cliente < 0 THEN
      RAISE EXCEPTION 'Precio inválido para producto %', v_producto_id;
    END IF;

    SELECT stock_actual, nombre, precio_venta
      INTO v_stock, v_nombre, v_precio_db
    FROM productos
    WHERE id = v_producto_id
      AND gimnasio_id = p_gimnasio_id
      AND (deleted_at IS NULL)
      AND COALESCE(esta_activo, true) = true
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Producto no encontrado';
    END IF;

    IF v_stock < v_cantidad THEN
      RAISE EXCEPTION 'Stock insuficiente para %', v_nombre;
    END IF;

    -- No confiamos en el precio del cliente, usamos el de la BD
    v_subtotal := v_cantidad * COALESCE(v_precio_db, 0);
    v_total_db := v_total_db + v_subtotal;
  END LOOP;

  IF v_total_db <= 0 THEN
    RAISE EXCEPTION 'Total inválido';
  END IF;

  IF ABS(v_total_db - COALESCE(p_total, 0)) > 0.01 THEN
    RAISE EXCEPTION 'Total enviado no coincide con el total calculado';
  END IF;

  INSERT INTO ventas (gimnasio_id, miembro_id, total, metodo_pago, estado)
  VALUES (p_gimnasio_id, p_miembro_id, v_total_db, p_metodo_pago, 'completada')
  RETURNING id INTO v_venta_id;

  FOR item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_producto_id := (item->>'producto_id')::uuid;
    v_cantidad := COALESCE((item->>'cantidad')::int, 0);

    SELECT precio_venta INTO v_precio_db
    FROM productos
    WHERE id = v_producto_id
      AND gimnasio_id = p_gimnasio_id
      AND (deleted_at IS NULL)
    FOR UPDATE;

    INSERT INTO detalles_venta (venta_id, producto_id, cantidad, precio_unitario)
    VALUES (v_venta_id, v_producto_id, v_cantidad, COALESCE(v_precio_db, 0));

    UPDATE productos
    SET stock_actual = stock_actual - v_cantidad,
        actualizado_en = now()
    WHERE id = v_producto_id;
  END LOOP;

  RETURN v_venta_id;
END;
$$;
