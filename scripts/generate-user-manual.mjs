/**
 * Genera MANUAL_USUARIO_ZENITH.pdf — Web + App móvil
 * Ejecutar: node scripts/generate-user-manual.mjs
 */
import { jsPDF } from 'jspdf'
import { writeFileSync, mkdirSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outDir = join(__dirname, '..', 'docs')
const outPath = join(outDir, 'MANUAL_USUARIO_ZENITH.pdf')

mkdirSync(outDir, { recursive: true })

const doc = new jsPDF({ unit: 'mm', format: 'a4' })
const pageW = doc.internal.pageSize.getWidth()
const margin = 18
const maxW = pageW - margin * 2
let y = 20

const BRAND = { r: 193, g: 244, b: 41 }
const DARK = { r: 8, g: 8, b: 10 }

function newPage() {
  doc.addPage()
  y = 20
  drawHeader()
}

function drawHeader() {
  doc.setFillColor(DARK.r, DARK.g, DARK.b)
  doc.rect(0, 0, pageW, 14, 'F')
  doc.setTextColor(BRAND.r, BRAND.g, BRAND.b)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'bold')
  doc.text('ZENITH CRM — Manual de Usuario', margin, 9)
  doc.setTextColor(120, 120, 120)
  doc.setFont('helvetica', 'normal')
  doc.text('Web + App Móvil', pageW - margin, 9, { align: 'right' })
  y = 22
}

function checkSpace(need = 12) {
  if (y + need > 285) newPage()
}

function title(text) {
  checkSpace(16)
  doc.setTextColor(BRAND.r, BRAND.g, BRAND.b)
  doc.setFontSize(16)
  doc.setFont('helvetica', 'bold')
  doc.text(text, margin, y)
  y += 10
}

function h2(text) {
  checkSpace(12)
  doc.setTextColor(40, 40, 40)
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text(text, margin, y)
  y += 7
}

function h3(text) {
  checkSpace(10)
  doc.setTextColor(60, 60, 60)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.text(text, margin, y)
  y += 6
}

function body(text) {
  doc.setTextColor(50, 50, 50)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  const lines = doc.splitTextToSize(text, maxW)
  for (const line of lines) {
    checkSpace(5)
    doc.text(line, margin, y)
    y += 4.5
  }
  y += 2
}

function bullet(items) {
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  for (const item of items) {
    const lines = doc.splitTextToSize(`• ${item}`, maxW - 4)
    for (const line of lines) {
      checkSpace(5)
      doc.setTextColor(50, 50, 50)
      doc.text(line, margin + 2, y)
      y += 4.5
    }
  }
  y += 2
}

function table(headers, rows) {
  const colW = maxW / headers.length
  checkSpace(10 + rows.length * 6)
  doc.setFillColor(240, 240, 240)
  doc.rect(margin, y - 4, maxW, 7, 'F')
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(30, 30, 30)
  headers.forEach((h, i) => doc.text(h, margin + i * colW + 1, y))
  y += 6
  doc.setFont('helvetica', 'normal')
  for (const row of rows) {
    checkSpace(6)
    row.forEach((cell, i) => {
      const lines = doc.splitTextToSize(String(cell), colW - 2)
      doc.text(lines[0] ?? '', margin + i * colW + 1, y)
    })
    y += 5.5
  }
  y += 4
}

// ─── PORTADA ───
doc.setFillColor(DARK.r, DARK.g, DARK.b)
doc.rect(0, 0, pageW, 297, 'F')
doc.setTextColor(BRAND.r, BRAND.g, BRAND.b)
doc.setFontSize(28)
doc.setFont('helvetica', 'bold')
doc.text('ZENITH', pageW / 2, 90, { align: 'center' })
doc.setFontSize(14)
doc.text('Manual de Usuario', pageW / 2, 102, { align: 'center' })
doc.setTextColor(200, 200, 200)
doc.setFontSize(11)
doc.setFont('helvetica', 'normal')
doc.text('Plataforma CRM para Gimnasios', pageW / 2, 115, { align: 'center' })
doc.text('Versión Web + Aplicación Móvil', pageW / 2, 123, { align: 'center' })
doc.setFontSize(9)
doc.text('Junio 2026', pageW / 2, 140, { align: 'center' })
doc.text('Zenith Excellence — GymCRM', pageW / 2, 270, { align: 'center' })

doc.addPage()
drawHeader()

title('1. Introducción')
body('Zenith CRM es un sistema integral para administrar gimnasios: miembros, pagos, clases, entrenadores, inventario, finanzas y comunicaciones. Consta de dos interfaces complementarias:')
bullet([
  'Panel Web (gymcrm-pro): operación completa del gimnasio desde escritorio.',
  'App Móvil (Expo): experiencia para miembros, entrenadores, recepcionistas y administradores en campo.',
])
body('Ambas aplicaciones comparten la misma base de datos Supabase y autenticación unificada.')

h2('1.1 Roles del sistema')
table(
  ['Rol', 'Web', 'Móvil', 'Función principal'],
  [
    ['Admin', 'Sí', 'Sí', 'Control total del gimnasio'],
    ['Recepcionista', 'Sí', 'Sí', 'Atención, pagos, acceso, altas'],
    ['Entrenador', 'Sí', 'Sí', 'Clases, rutinas, medidas, asistencia'],
    ['Miembro', 'Limitado', 'Sí', 'Clases, rutinas, medidas, perfil'],
    ['Super Admin', 'Sí', 'Sí', 'Multi-sede y reportes globales'],
  ]
)

title('2. Acceso e inicio de sesión')
h3('2.1 Panel Web')
bullet([
  'URL: su dominio de producción o http://localhost:3000 en desarrollo.',
  'Ir a /login e ingresar correo y contraseña.',
  'Si es primer acceso con contraseña temporal, el sistema redirige a /cambiar-password.',
  'Recuperar contraseña: /recuperar-contrasena → enlace por email → /actualizar-contrasena.',
])
h3('2.2 App Móvil')
bullet([
  'Abrir la app Zenith e iniciar sesión con las credenciales entregadas por recepción.',
  'Primer acceso: cambio obligatorio de contraseña en pantalla dedicada.',
  'Cierre de sesión desde Perfil o menú del rol correspondiente.',
])

title('3. Panel Web — Módulos')
body('Tras iniciar sesión, el menú lateral organiza los módulos en cuatro grupos: Principal, Operaciones, Análisis y Sistema.')

h2('3.1 Principal')
h3('Dashboard (/dashboard)')
bullet([
  'KPIs: miembros activos, ingresos, asistencia, morosos.',
  'Widgets: clases de hoy, últimos pagos, alertas, actividad reciente.',
  'Botones: Nueva Operación, Sincronizar, filtros 7D/30D/90D, Nuevo Miembro.',
])
h3('Miembros (/miembros)')
bullet([
  'Tabla con filtros: todos, activo, mora, inactivo.',
  'REGISTRAR MIEMBRO: asistente en fases (datos, plan, pago, confirmación).',
  'Ver Perfil: ficha completa con pestañas Membresía, Clases, Rutinas, Medidas, Pagos.',
  'Acciones: renovar, asignar entrenador/rutina, reservar clase, habilitar acceso app.',
])
h3('CRM / Leads (/leads)')
bullet([
  'Pipeline visual de prospectos por estado.',
  'NUEVO PROSPECTO, mover tarjetas entre columnas.',
  'Enlaces a campañas y plantillas WhatsApp.',
])
h3('Asistencia')
bullet([
  'Terminal (/asistencia/terminal): check-in por QR, huella o manual.',
  'Panel (/asistencia/panel): monitor en vivo de ocupación.',
  'Gestión (/asistencia/gestion): registro manual de entradas.',
])
h3('Clases (/clases)')
bullet([
  'Calendario semanal de sesiones.',
  'Programar Clase: tipo, entrenador, horario, cupos.',
  'Editar/eliminar sesiones; ver reservas por clase.',
])
h3('Entrenadores (/entrenadores)')
bullet([
  'Listado del staff con especialidades y estado.',
  'NUEVO ENTRENADOR: alta con contraseña temporal automática.',
  'Ver Perfil: clases asignadas, miembros, comisiones.',
])
h3('Rutinas (/entrenamiento)')
bullet([
  'Plantillas de rutinas reutilizables.',
  'NUEVA PLANTILLA: constructor con ejercicios.',
  'Asignar rutina a miembro desde ficha o modal.',
  'Ejercicios (/entrenamiento/ejercicios): catálogo con filtros y tutorial.',
])

h2('3.2 Operaciones')
h3('Pagos y Membresías (/pagos)')
bullet([
  'Historial de transacciones con filtros y exportación.',
  'Registrar pago: efectivo, transferencia, tarjeta.',
  'Planes (/pagos/planes): crear/editar planes comerciales.',
  'Caja (/pagos/caja): turno de caja, gastos del turno, FINALIZAR TURNO.',
])
h3('Finanzas (/finanzas)')
bullet(['Resumen de ingresos, egresos y balance.', 'EXPORTAR REPORTES en CSV/PDF.'])
h3('Gastos (/gastos)')
bullet(['Registro de egresos por categoría.', 'Filtros, exportación y detalle por gasto.'])
h3('Inventario (/inventario)')
bullet([
  'Stock de productos, alertas de mínimo.',
  'Nuevo producto, ajuste de stock, movimientos.',
  'POS (/inventario/pos): punto de venta rápido en mostrador.',
])

h2('3.3 Análisis')
h3('Reportes (/reportes)')
bullet([
  'Pestañas: Financiero, Asistencia, Membresías, Clases.',
  'Gráficos interactivos y exportar CSV/PDF.',
])
h3('Analítica Financiera (/reportes/finanzas)')
bullet(['Profundización en ingresos, MRR, morosidad y proyecciones.'])
h3('Facturación (/facturas)')
bullet([
  'Listado de facturas emitidas y anuladas.',
  'Sincronizar BD, exportar CSV, ver detalle con líneas.',
])

h2('3.4 Sistema')
h3('Comunicaciones (/comunicaciones)')
bullet([
  'Mensaje directo, WhatsApp, Email, LANZAR CAMPAÑA.',
  'Configurar integraciones en Ajustes si están desconectadas.',
])
h3('Cumpleaños (/cumpleanos)')
bullet([
  'Lista de cumpleañeros: Hoy, Esta semana, Este mes.',
  'Basado en fecha de nacimiento registrada en ficha de miembro.',
])
h3('Notificaciones (/notificaciones)')
bullet(['Alertas del sistema.', 'Actualizar, Marcar todo leído, filtros por prioridad.'])
h3('Configuración (/configuracion)')
bullet([
  'Sedes, planes, roles, IVA, integraciones.',
  'CONSOLIDAR CAMBIOS al modificar ajustes.',
])
h3('Perfiles (/perfiles)')
bullet(['Usuarios del sistema.', 'REFRESCAR listado, editar roles.'])

title('4. Flujos operativos clave (Web)')
h3('4.1 Alta de miembro')
body('Miembros → REGISTRAR MIEMBRO → completar fases → asignar plan → registrar pago opcional → confirmar. El sistema genera contraseña temporal si se habilita acceso a la app.')
h3('4.2 Habilitar acceso a la app')
body('Desde ficha del miembro o entrenador → Habilitar acceso → el usuario recibe credenciales temporales → primer login obliga cambio de contraseña.')
h3('4.3 Cobro y caja')
body('Abrir turno en Caja → registrar pagos y ventas POS → registrar gastos del turno → FINALIZAR TURNO con arqueo.')
h3('4.4 Reserva de clase')
body('Clases → seleccionar sesión → ver cupos → desde ficha de miembro: Reservar clase → confirmación en app del miembro.')

title('5. App Móvil — Por rol')

h2('5.1 Miembro')
table(
  ['Pantalla', 'Funciones'],
  [
    ['Home', 'Resumen, próxima clase, notificaciones'],
    ['Clases', 'Ver horario, reservar/cancelar cupo'],
    ['Rutinas', 'Rutina asignada, ejercicios y series'],
    ['Mediciones', 'Historial corporal, gráficos de progreso'],
    ['Perfil', 'Datos personales, avatar, cerrar sesión'],
    ['Pagos', 'Estado de membresía y últimos pagos'],
  ]
)

h2('5.2 Entrenador')
table(
  ['Pantalla', 'Funciones'],
  [
    ['Home', 'Clases del día, acciones rápidas'],
    ['Clase [id]', 'Detalle, editar horario, lista de reservas'],
    ['Asistencia', 'Marcar presentes en clase'],
    ['Mediciones', 'Registrar medidas de alumnos'],
    ['Rutinas', 'Ver/asignar rutinas a miembros'],
    ['Alumno detalle', 'Ficha del miembro asignado'],
    ['Perfil', 'Datos y configuración personal'],
  ]
)

h2('5.2 Recepcionista')
bullet([
  'Home: accesos rápidos a check-in y miembros.',
  'Operaciones de mostrador vinculadas al panel web.',
])

h2('5.3 Admin / Super Admin')
bullet([
  'Admin: KPIs, miembros, pagos, configuración local.',
  'Super Admin: sedes múltiples, reportes consolidados.',
])

title('6. Contraseñas y seguridad')
bullet([
  'Nunca se usan contraseñas genéricas fijas: cada alta genera contraseña temporal única.',
  'requiere_cambio_password obliga cambio en primer acceso (web y móvil).',
  'Recuperación por email en web (/recuperar-contrasena).',
  'Roles y permisos (RBAC) limitan módulos visibles según el perfil.',
])

title('7. Solución de problemas')
table(
  ['Problema', 'Solución'],
  [
    ['No puedo iniciar sesión', 'Verificar email/contraseña; usar recuperar contraseña'],
    ['Redirige a cambiar contraseña', 'Es obligatorio en primer acceso; completar el formulario'],
    ['No veo un módulo', 'Su rol puede no tener permiso; contactar administrador'],
    ['Clases sin hora (NaN)', 'Actualizar app; verificar fecha y hora al crear clase'],
    ['Datos no actualizan', 'Sincronizar en dashboard; verificar conexión a internet'],
    ['Cumpleaños vacío', 'Registrar fecha de nacimiento en ficha del miembro'],
  ]
)

title('8. Resultado de pruebas (Jun 2026)')
body('Se realizó recorrido automatizado y manual del panel web con usuario administrador. Resultado: 25/26 módulos operativos al 100%. Corrección aplicada en módulo Cumpleaños (consulta a columna inexistente en perfiles). Placeholder de login actualizado a admin@zenith.com.')
bullet([
  'Módulos verificados: Dashboard, Miembros, Leads, Asistencia (3), Clases, Entrenadores, Rutinas, Ejercicios, Pagos, Caja, Finanzas, Gastos, Inventario, POS, Reportes, Facturas, Comunicaciones, Cumpleaños, Notificaciones, Configuración, Perfiles.',
  'Integraciones WhatsApp/Email: requieren configuración en Ajustes (estado esperado sin credenciales).',
  'Login con Google: marcado como próximamente (no bloquea operación).',
])

checkSpace(20)
doc.setTextColor(120, 120, 120)
doc.setFontSize(8)
doc.setFont('helvetica', 'italic')
doc.text('Documento generado automáticamente — Zenith CRM © 2026', pageW / 2, 290, { align: 'center' })

const pdfBuffer = Buffer.from(doc.output('arraybuffer'))
writeFileSync(outPath, pdfBuffer)
console.log(`PDF generado: ${outPath}`)
