-- Optimización de Rendimiento: Índices para las consultas más lentas
-- Estos índices mejoran las consultas de reportes, el dashboard y el escáner QR.

-- 1. Índices para la tabla 'miembros' (Búsquedas en el CRM y Scanner QR)
CREATE INDEX IF NOT EXISTS idx_miembros_gimnasio_id ON public.miembros(gimnasio_id);
CREATE INDEX IF NOT EXISTS idx_miembros_codigo_miembro ON public.miembros(codigo_miembro);
CREATE INDEX IF NOT EXISTS idx_miembros_codigo_qr ON public.miembros(codigo_qr);
CREATE INDEX IF NOT EXISTS idx_miembros_estado ON public.miembros(estado);

-- 2. Índices para la tabla 'asistencias' (Reportes de visitas, historial y analíticas)
CREATE INDEX IF NOT EXISTS idx_asistencias_gimnasio_id ON public.asistencias(gimnasio_id);
CREATE INDEX IF NOT EXISTS idx_asistencias_miembro_id ON public.asistencias(miembro_id);
CREATE INDEX IF NOT EXISTS idx_asistencias_entrada ON public.asistencias(entrada DESC);

-- 3. Índices para la tabla 'pagos' e 'ingresos' (Reportes financieros, Dashboard)
CREATE INDEX IF NOT EXISTS idx_pagos_gimnasio_id ON public.pagos(gimnasio_id);
CREATE INDEX IF NOT EXISTS idx_pagos_miembro_id ON public.pagos(miembro_id);
CREATE INDEX IF NOT EXISTS idx_pagos_estado ON public.pagos(estado);
CREATE INDEX IF NOT EXISTS idx_pagos_creado_en ON public.pagos(creado_en DESC);

-- 4. Índices para la tabla 'membresias' (Verificación de acceso, renovaciones)
CREATE INDEX IF NOT EXISTS idx_membresias_miembro_id ON public.membresias(miembro_id);
CREATE INDEX IF NOT EXISTS idx_membresias_gimnasio_id ON public.membresias(gimnasio_id);
CREATE INDEX IF NOT EXISTS idx_membresias_estado ON public.membresias(estado);

-- 5. Índices para la tabla 'sesiones_clase' y 'reservas_clase' (Calendario y Clases)
CREATE INDEX IF NOT EXISTS idx_sesiones_clase_gimnasio_id ON public.sesiones_clase(gimnasio_id);
CREATE INDEX IF NOT EXISTS idx_sesiones_clase_horario_id ON public.sesiones_clase(horario_id);
CREATE INDEX IF NOT EXISTS idx_sesiones_clase_fecha ON public.sesiones_clase(fecha);

CREATE INDEX IF NOT EXISTS idx_reservas_clase_sesion_id ON public.reservas_clase(sesion_id);
CREATE INDEX IF NOT EXISTS idx_reservas_clase_miembro_id ON public.reservas_clase(miembro_id);

-- 6. Índices para la tabla 'ventas' (Inventario y POS)
CREATE INDEX IF NOT EXISTS idx_ventas_gimnasio_id ON public.ventas(gimnasio_id);
CREATE INDEX IF NOT EXISTS idx_ventas_creado_en ON public.ventas(creado_en DESC);
