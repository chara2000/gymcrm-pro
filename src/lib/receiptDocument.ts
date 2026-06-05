import { jsPDF } from 'jspdf';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatearMoneda } from '@/lib/utils';

export type PagoRecibo = {
  id?: string;
  numero_factura?: string | null;
  monto: number;
  metodo?: string | null;
  estado?: string;
  pagado_en?: string | null;
  creado_en?: string;
  referencia?: string | null;
  notas?: string | null;
  miembro?: {
    codigo_miembro?: string;
    perfiles?: { nombre_completo?: string; email?: string; telefono?: string } | null;
  } | null;
  membresia?: {
    fecha_inicio?: string;
    fecha_fin?: string;
    planes?: { nombre?: string; duracion_dias?: number } | null;
  } | null;
};

function fechaPago(pago: PagoRecibo): Date {
  const raw = pago.pagado_en || pago.creado_en;
  return raw ? new Date(raw) : new Date();
}

function numeroRecibo(pago: PagoRecibo): string {
  return pago.numero_factura || `TXN-${(pago.id || '').slice(0, 8).toUpperCase()}`;
}

function nombreCliente(pago: PagoRecibo): string {
  return pago.miembro?.perfiles?.nombre_completo || 'Cliente general';
}

function planDescripcion(pago: PagoRecibo): string {
  return pago.membresia?.planes?.nombre || 'Membresía / servicio';
}

function nombreArchivo(pago: PagoRecibo): string {
  const n = numeroRecibo(pago).replace(/[^\w-]/g, '_');
  return `recibo-${n}.pdf`;
}

/** Genera y descarga el PDF del recibo con jsPDF. */
export function descargarReciboPdf(pago: PagoRecibo): void {
  const doc = new jsPDF();
  const fecha = fechaPago(pago);
  const montoStr = formatearMoneda(pago.monto);

  doc.setFillColor(10, 10, 10);
  doc.rect(0, 0, 210, 48, 'F');

  doc.setTextColor(193, 244, 41);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('GYMCRM PRO', 15, 22);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('COMPROBANTE DE PAGO', 15, 32);
  doc.text(`N° ${numeroRecibo(pago)}`, 15, 40);
  doc.text(format(fecha, "dd MMM yyyy · HH:mm", { locale: es }), 130, 40);

  let y = 58;
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Cliente', 15, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  y += 7;
  doc.text(nombreCliente(pago), 15, y);
  y += 6;
  if (pago.miembro?.codigo_miembro) {
    doc.text(`ID: ${pago.miembro.codigo_miembro}`, 15, y);
    y += 6;
  }

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('Detalle', 15, y);
  doc.setFont('helvetica', 'normal');
  y += 7;
  doc.text(planDescripcion(pago), 15, y);
  y += 6;
  if (pago.membresia?.fecha_fin) {
    doc.text(
      `Vigente hasta: ${format(new Date(pago.membresia.fecha_fin), 'dd/MM/yyyy', { locale: es })}`,
      15,
      y
    );
    y += 6;
  }
  doc.text(`Método: ${(pago.metodo || 'efectivo').toUpperCase()}`, 15, y);
  y += 6;
  if (pago.estado) {
    doc.text(`Estado: ${pago.estado.toUpperCase()}`, 15, y);
    y += 6;
  }

  y += 8;
  doc.setDrawColor(200, 200, 200);
  doc.line(15, y, 195, y);
  y += 12;

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Total pagado', 15, y);
  doc.setFontSize(18);
  doc.text(montoStr, 120, y);

  y += 16;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  const nota =
    'Documento generado por GymCRM Pro. Soporte de pago electrónico. ' +
    'Para factura legal ante la DIAN, solicítela en recepción.';
  doc.text(doc.splitTextToSize(nota, 180), 15, y);

  doc.save(nombreArchivo(pago));
}

/** Abre ventana dedicada solo al recibo e invoca impresión del navegador. */
export function imprimirRecibo(pago: PagoRecibo): void {
  const fecha = fechaPago(pago);
  const montoStr = formatearMoneda(pago.monto);
  const cliente = nombreCliente(pago);
  const plan = planDescripcion(pago);
  const vigencia = pago.membresia?.fecha_fin
    ? format(new Date(pago.membresia.fecha_fin), "dd 'de' MMMM yyyy", { locale: es })
    : format(fecha, "dd 'de' MMMM yyyy", { locale: es });

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Recibo ${numeroRecibo(pago)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: system-ui, sans-serif; padding: 32px; color: #111; max-width: 720px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; border-bottom: 2px solid #c1f429; padding-bottom: 16px; }
    .brand { font-size: 22px; font-weight: 900; font-style: italic; text-transform: uppercase; }
    .brand span { color: #6b8f00; }
    .meta { text-align: right; font-size: 12px; color: #555; }
    .recibo-title { font-size: 28px; font-weight: 900; font-style: italic; text-transform: uppercase; }
    h2 { font-size: 10px; text-transform: uppercase; letter-spacing: 0.2em; color: #888; margin-bottom: 8px; margin-top: 20px; }
    .row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 14px; }
    .total { margin-top: 24px; padding-top: 16px; border-top: 1px solid #ddd; display: flex; justify-content: space-between; align-items: center; }
    .total span:last-child { font-size: 24px; font-weight: 900; font-style: italic; }
    .footer { margin-top: 40px; text-align: center; font-size: 9px; color: #999; text-transform: uppercase; line-height: 1.6; }
    @media print { body { padding: 16px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <p class="brand">GymCRM <span>Pro</span></p>
      <p class="meta" style="text-align:left;margin-top:8px">NIT: 901.442.883-1 · Cali, Colombia</p>
    </div>
    <div class="meta">
      <p class="recibo-title">Recibo</p>
      <p><strong># ${numeroRecibo(pago)}</strong></p>
      <p>${format(fecha, "dd MMM yyyy · HH:mm", { locale: es })}</p>
    </div>
  </div>
  <h2>Cliente</h2>
  <p style="font-size:18px;font-weight:700;text-transform:uppercase">${escapeHtml(cliente)}</p>
  ${pago.miembro?.codigo_miembro ? `<p style="font-size:12px;color:#666;font-family:monospace">${escapeHtml(pago.miembro.codigo_miembro)}</p>` : ''}
  <h2>Detalle del servicio</h2>
  <div class="row"><span>${escapeHtml(plan)}</span><span>× 1</span></div>
  <div class="row"><span style="color:#666">Vigencia</span><span>${escapeHtml(vigencia)}</span></div>
  <div class="row"><span style="color:#666">Método de pago</span><span style="text-transform:uppercase;font-weight:700">${escapeHtml(pago.metodo || 'efectivo')}</span></div>
  <div class="total">
    <span style="font-size:11px;text-transform:uppercase;letter-spacing:0.15em;font-weight:700">Total pagado</span>
    <span>${escapeHtml(montoStr)}</span>
  </div>
  <p class="footer">
    Transacción autorizada · GymCRM Pro<br/>
    Este documento es soporte de pago. No sustituye factura electrónica DIAN salvo indicación expresa.
  </p>
  <script>window.onload = function() { window.print(); }<\/script>
</body>
</html>`;

  const ventana = window.open('', '_blank', 'width=800,height=900');
  if (!ventana) {
    throw new Error('POPUP_BLOCKED');
  }
  ventana.document.open();
  ventana.document.write(html);
  ventana.document.close();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
