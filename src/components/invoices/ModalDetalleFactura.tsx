'use client';

import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { X, FileText, Printer, Download, Ban, ExternalLink, CreditCard } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatearMoneda, cn } from '@/lib/utils';
import type { Invoice } from '@/modules/invoices/types';

type Props = {
  factura: Invoice | null;
  abierto: boolean;
  onCerrar: () => void;
  onImprimir: () => void;
  onPdf: () => void;
  onAnular?: () => void;
  onEmitir?: () => void;
  procesando?: boolean;
};

export function ModalDetalleFactura({
  factura,
  abierto,
  onCerrar,
  onImprimir,
  onPdf,
  onAnular,
  onEmitir,
  procesando,
}: Props) {
  if (!factura) return null;

  return (
    <AnimatePresence>
      {abierto && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[180]"
            onClick={onCerrar}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 24 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[190] w-full max-w-lg max-h-[90dvh] overflow-y-auto"
          >
            <div className="rounded-[32px] border border-white/10 bg-[#0a0a0b] shadow-2xl overflow-hidden">
              <div className="h-1 w-full bg-gradient-to-r from-info/20 via-info to-info/20" />
              <div className="p-6 md:p-8">
                <div className="flex items-start justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-info/10 border border-info/20 flex items-center justify-center text-info">
                      <FileText size={24} />
                    </div>
                    <div>
                      <h2 className="text-xl font-black italic uppercase tracking-tight">
                        Comprobante
                      </h2>
                      <p className="text-[11px] font-mono text-info/80 mt-1">
                        {factura.numero_factura}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCerrar}
                    className="h-10 w-10 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 space-y-4 mb-6">
                  <Row label="Miembro" value={factura.cliente_nombre} bold />
                  <Row label="Documento" value={factura.cliente_documento} mono />
                  {factura.plan_nombre && <Row label="Concepto" value={factura.plan_nombre} />}
                  <Row
                    label="Fecha de pago"
                    value={format(
                      new Date(factura.pagado_en || factura.creado_en),
                      "dd 'de' MMMM yyyy · HH:mm",
                      { locale: es }
                    )}
                  />
                  {factura.metodo && (
                    <Row
                      label="Método"
                      value={
                        <span className="flex items-center gap-2 uppercase">
                          <CreditCard size={14} className="text-info" />
                          {factura.metodo}
                        </span>
                      }
                    />
                  )}
                  {factura.referencia && <Row label="Referencia" value={factura.referencia} mono />}
                  <Row
                    label="Estado"
                    value={
                      <span
                        className={cn(
                          'badge text-[8px] uppercase font-black',
                          factura.estado === 'emitida'
                            ? 'bg-exito/10 text-exito border-exito/20'
                            : 'bg-peligro/10 text-peligro border-peligro/20'
                        )}
                      >
                        {factura.estado}
                      </span>
                    }
                  />
                  <div className="pt-4 border-t border-white/10 flex justify-between items-end">
                    <span className="text-[10px] font-black uppercase opacity-40">Total</span>
                    <span className="text-3xl font-black italic text-brand-primario">
                      {formatearMoneda(factura.monto_total)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={onImprimir}
                    disabled={procesando}
                    className="btn-zenith h-12 gap-2 text-[10px] font-black uppercase tracking-widest col-span-2"
                  >
                    <Printer size={16} />
                    Imprimir
                  </button>
                  <button
                    type="button"
                    onClick={onPdf}
                    disabled={procesando}
                    className="btn-zenith-outline h-12 gap-2 text-[10px] font-black uppercase border-info/30 text-info"
                  >
                    <Download size={16} />
                    PDF
                  </button>
                  {factura.pago_id && (
                    <Link
                      href={`/pagos/${factura.pago_id}`}
                      className="btn-zenith-outline h-12 gap-2 text-[10px] font-black uppercase border-white/10 flex items-center justify-center"
                    >
                      <ExternalLink size={16} />
                      Ver pago
                    </Link>
                  )}
                </div>

                <div className="flex gap-3 mt-4">
                  {factura.origen === 'pago' && onEmitir && (
                    <button
                      type="button"
                      onClick={onEmitir}
                      disabled={procesando}
                      className="flex-1 h-11 rounded-xl bg-info/20 text-info border border-info/30 text-[9px] font-black uppercase tracking-widest"
                    >
                      Emitir en BD
                    </button>
                  )}
                  {factura.estado === 'emitida' && onAnular && (
                    <button
                      type="button"
                      onClick={onAnular}
                      disabled={procesando}
                      className="flex-1 h-11 rounded-xl bg-peligro/10 text-peligro border border-peligro/20 text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-2"
                    >
                      <Ban size={14} />
                      Anular
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function Row({
  label,
  value,
  bold,
  mono,
}: {
  label: string;
  value: React.ReactNode;
  bold?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4 items-start">
      <dt className="text-[10px] font-black uppercase opacity-40 shrink-0">{label}</dt>
      <dd
        className={cn(
          'text-right text-sm',
          bold && 'font-bold uppercase',
          mono && 'font-mono text-white/70 text-xs'
        )}
      >
        {value}
      </dd>
    </div>
  );
}
