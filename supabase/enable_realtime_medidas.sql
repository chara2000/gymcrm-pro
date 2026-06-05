-- Habilitar Supabase Realtime para la tabla medidas_corporales
-- Esto permite que la aplicación web reciba los datos de la báscula BLE instantáneamente cuando la app móvil los inserta.

BEGIN;

-- Añadir la tabla a la publicación existente (si la publicación no existe en supabase_realtime, la creamos o usamos la de defecto de Supabase)
-- Supabase por defecto expone `supabase_realtime`.
ALTER PUBLICATION supabase_realtime ADD TABLE public.medidas_corporales;

COMMIT;
