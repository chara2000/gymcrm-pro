-- ============================================
-- GYMCRM PRO - SEED DATA
-- ============================================

-- 1. Crear Gimnasio de Demostración
INSERT INTO gimnasios (id, nombre, direccion, ciudad, pais, color_marca, capacidad_maxima)
VALUES (
  '88888888-8888-4888-a888-888888888888',
  'Titan Fitness Center',
  'Carrera 43A #5A-113, El Poblado',
  'Medellín',
  'Colombia',
  '#E8FF00',
  250
) ON CONFLICT (id) DO NOTHING;

-- 2. Crear Planes
INSERT INTO planes (id, gimnasio_id, nombre, descripcion, precio, duracion_dias, color, orden)
VALUES 
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'Plan Bronce', 'Acceso básico en horas valle', 85000, 30, '#CD7F32', 1),
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'Plan Plata', 'Acceso total + clases grupales', 125000, 30, '#C0C0C0', 2),
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'Plan Oro', 'Plata + zona húmeda + 1 cita nutrición', 185000, 30, '#FFD700', 3),
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'Plan Black Elite', 'Todo incluido + invitado + entrenamiento funcional', 245000, 30, '#E8FF00', 4)
ON CONFLICT DO NOTHING;

-- 3. Crear Tipos de Clase
INSERT INTO tipos_clase (id, gimnasio_id, nombre, duracion_minutos, intensidad, color)
VALUES 
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'CrossFit', 60, 'alta', '#FF4D00'),
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'Yoga Flow', 45, 'baja', '#00FFC2'),
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'Spinning HIIT', 50, 'extrema', '#FF3B30'),
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'Zumba Party', 60, 'media', '#FF9500')
ON CONFLICT DO NOTHING;

-- 4. Insertar Miembros (sin perfil_id para la demo inicial)
INSERT INTO miembros (id, gimnasio_id, estado, tier, puntos, etiquetas)
VALUES 
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'activo', 'oro', 1250, '{pesas, madrugador}'),
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'activo', 'plata', 450, '{cardio}'),
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'activo', 'bronce', 100, '{yoga}'),
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'suspendido', 'bronce', 0, '{moroso}'),
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'activo', 'elite', 3500, '{atleta, crossfit}')
ON CONFLICT DO NOTHING;

-- 5. Insertar Leads
INSERT INTO leads (id, gimnasio_id, nombre_completo, fuente, estado, interesado_en)
VALUES 
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'Juan Perez', 'instagram', 'nuevo', 'Plan Oro'),
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'Maria Lopez', 'whatsapp', 'contactado', 'Plan Plata'),
(uuid_generate_v4(), '88888888-8888-4888-a888-888888888888', 'Pedro Gomez', 'referido', 'visita_agendada', 'CrossFit')
ON CONFLICT DO NOTHING;

