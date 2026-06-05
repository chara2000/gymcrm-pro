-- Limpia política legacy redundante tras endurecimiento RLS de miembros.
DROP POLICY IF EXISTS "miembros_recepcionista_insertar" ON public.miembros;
