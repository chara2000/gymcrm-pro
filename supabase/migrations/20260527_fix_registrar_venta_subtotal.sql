-- subtotal en detalles_venta es columna generada; no se puede insertar manualmente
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
  v_precio numeric;
  v_stock int;
  v_nombre text;
BEGIN
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'La venta debe incluir al menos un ítem';
  END IF;

  INSERT INTO ventas (gimnasio_id, miembro_id, total, metodo_pago, estado)
  VALUES (p_gimnasio_id, p_miembro_id, p_total, p_metodo_pago, 'completada')
  RETURNING id INTO v_venta_id;

  FOR item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_producto_id := (item->>'producto_id')::uuid;
    v_cantidad := COALESCE((item->>'cantidad')::int, 0);
    v_precio := COALESCE((item->>'precio_unitario')::numeric, 0);

    SELECT stock_actual, nombre INTO v_stock, v_nombre
    FROM productos
    WHERE id = v_producto_id
      AND gimnasio_id = p_gimnasio_id
      AND (deleted_at IS NULL)
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Producto no encontrado';
    END IF;

    IF v_stock < v_cantidad THEN
      RAISE EXCEPTION 'Stock insuficiente para %', v_nombre;
    END IF;

    INSERT INTO detalles_venta (venta_id, producto_id, cantidad, precio_unitario)
    VALUES (v_venta_id, v_producto_id, v_cantidad, v_precio);

    UPDATE productos
    SET stock_actual = stock_actual - v_cantidad,
        actualizado_en = now()
    WHERE id = v_producto_id;
  END LOOP;

  RETURN v_venta_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.registrar_venta_inventario(uuid, numeric, text, jsonb, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.registrar_venta_inventario(uuid, numeric, text, jsonb, uuid) TO service_role;
