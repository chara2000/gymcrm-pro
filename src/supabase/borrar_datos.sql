-- ============================================
-- GYMCRM PRO - SCRIPT PARA LIMPIAR DATOS DE NEGOCIO
-- ============================================
-- Este script borra todos los datos operativos (miembros, pagos, etc.)
-- PERO mantiene la estructura, tu cuenta de administrador y tu gimnasio.

TRUNCATE TABLE 
  asistencias, 
  pagos, 
  membresias, 
  reservas, 
  clases, 
  tipos_clase, 
  planes, 
  leads, 
  miembros,
  transacciones_inventario,
  inventario,
  ejercicios,
  rutinas,
  notificaciones
CASCADE;

-- Opcional: Reiniciar la tabla de planes con tus propios datos si lo deseas
-- Descomenta esto si quieres insertar planes base después de limpiar
/*
INSERT INTO planes (id, gimnasio_id, nombre, descripcion, precio, duracion_dias, color, orden)
VALUES 
(uuid_generate_v4(), (SELECT id FROM gimnasios LIMIT 1), 'Plan Básico', 'Acceso general', 100000, 30, '#555555', 1),
(uuid_generate_v4(), (SELECT id FROM gimnasios LIMIT 1), 'Plan Premium', 'Acceso total + clases', 150000, 30, '#C1F429', 2)
ON CONFLICT DO NOTHING;
*/
