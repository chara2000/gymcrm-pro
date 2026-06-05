import { jsPDF } from 'jspdf';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatearMoneda } from '@/lib/utils';
import type { Invoice } from '@/modules/invoices/types';

function fechaFactura(f: Invoice): Date {
  const raw = f.pagado_en || f.creado_en;
  return new Date(raw);
}

export function descargarFacturaPdf(factura: Invoice): void {
  const doc = new jsPDF();
  const fecha = fechaFactura(factura);

  doc.setFillColor(10, 10, 10);
  doc.rect(0, 0, 210, 48, 'F');

  doc.setTextColor(0, 209, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('GYMCRM PRO', 15, 22);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('COMPROBANTE / FACTURA', 15, 32);
  doc.text(`N° ${factura.numero_factura}`, 15, 40);
  doc.text(format(fecha, "dd MMM yyyy · HH:mm", { locale: es }), 120, 40);

  let y = 58;
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Cliente', 15, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  y += 7;
  doc.text(factura.cliente_nombre, 15, y);
  y += 6;
  doc.text(`Doc: ${factura.cliente_documento}`, 15, y);
  y += 8;

  if (factura.plan_nombre) {
    doc.setFont('helvetica', 'bold');
    doc.text('Concepto', 15, y);
    doc.setFont('helvetica', 'normal');
    y += 7;
    doc.text(factura.plan_nombre, 15, y);
    y += 8;
  }

  if (factura.metodo) {
    doc.text(`Método: ${factura.metodo.toUpperCase()}`, 15, y);
    y += 6;
  }
  if (factura.referencia) {
    doc.text(`Ref: ${factura.referencia}`, 15, y);
    y += 6;
  }

  doc.text(`Estado: ${factura.estado.toUpperCase()}`, 15, y);
  y += 10;

  doc.setDrawColor(200, 200, 200);
  doc.line(15, y, 195, y);
  y += 12;

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Total', 15, y);
  doc.setFontSize(18);
  doc.text(formatearMoneda(factura.monto_total), 120, y);

  doc.save(`factura-${factura.numero_factura.replace(/[^\w-]/g, '_')}.pdf`);
}

export function imprimirFactura(factura: Invoice): void {
  const fecha = fechaFactura(factura);
  const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"/><title>${factura.numero_factura}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,sans-serif;padding:32px;color:#111;max-width:720px;margin:0 auto}
  .header{display:flex;justify-content:space-between;border-bottom:2px solid #00d1ff;padding-bottom:16px;margin-bottom:24px}
  .brand{font-size:22px;font-weight:900;font-style:italic;text-transform:uppercase}
  .brand span{color:#0099cc}
  .title{font-size:26px;font-weight:900;font-style:italic}
  h2{font-size:10px;text-transform:uppercase;letter-spacing:.2em;color:#888;margin:16px 0 8px}
  .row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eee;font-size:14px}
  .total{margin-top:24px;padding-top:16px;border-top:2px solid #111;display:flex;justify-content:space-between;align-items:center}
  .total span:last-child{font-size:24px;font-weight:900;font-style:italic}
  .footer{margin-top:40px;text-align:center;font-size:9px;color:#999;text-transform:uppercase}
</style></head><body>
  <div class="header">
    <div><p class="brand">GymCRM <span>Pro</span></p><p style="font-size:11px;color:#666;margin-top:8px">Comprobante de pago</p></div>
    <div style="text-align:right"><p class="title">Factura</p><p><strong>${factura.numero_factura}</strong></p>
    <p style="font-size:12px;color:#666">${format(fecha, "dd MMM yyyy · HH:mm", { locale: es })}</p></div>
  </div>
  <h2>Cliente</h2>
  <p style="font-size:18px;font-weight:700;text-transform:uppercase">${factura.cliente_nombre}</p>
  <p style="font-size:12px;color:#666;font-family:monospace">${factura.cliente_documento}</p>
  ${factura.plan_nombre ? `<h2>Concepto</h2><p style="font-weight:600">${factura.plan_nombre}</p>` : ''}
  <div class="row"><span>Método</span><strong>${(factura.metodo || '—').toUpperCase()}</strong></div>
  <div class="row"><span>Estado</span><strong>${factura.estado.toUpperCase()}</strong></div>
  <div class="total"><span style="font-size:11px;text-transform:uppercase;letter-spacing:.15em;font-weight:700">Total</span>
  <span>${formatearMoneda(factura.monto_total)}</span></div>
  <p class="footer">Documento generado por GymCRM Pro · Soporte de pago</p>
  <script>window.onload=function(){window.print()}<\/script>
</body></html>`;

  const ventana = window.open('', '_blank', 'width=800,height=900');
  if (!ventana) throw new Error('POPUP_BLOCKED');
  ventana.document.open();
  ventana.document.write(html);
  ventana.document.close();
}
