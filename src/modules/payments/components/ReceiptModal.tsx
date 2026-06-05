'use client';

import { motion } from 'framer-motion';
import { Download, Printer, X, FileCheck, Zap } from 'lucide-react';
import { formatearMoneda } from '@/lib/utils';
import { descargarReciboPdf, imprimirRecibo, type PagoRecibo } from '@/lib/receiptDocument';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  pago: PagoRecibo | null;
}

export function ReceiptModal({ isOpen, onClose, pago }: ReceiptModalProps) {
  if (!pago) return null;

  const recibo = pago;
  const fechaRecibo = recibo.pagado_en || recibo.creado_en;

  const handlePrint = () => {
    try {
      imprimirRecibo(recibo);
      toast.success('Ventana de impresión abierta');
    } catch (e) {
      if (e instanceof Error && e.message === 'POPUP_BLOCKED') {
        toast.error('Permite ventanas emergentes para imprimir el recibo');
      } else {
        toast.error('No se pudo abrir la impresión');
      }
    }
  };

  const handlePdf = () => {
    try {
      descargarReciboPdf(recibo);
      toast.success('PDF descargado');
    } catch {
      toast.error('Error al generar el PDF');
    }
  };

  return (
    <div className={`fixed inset-0 z-[150] flex items-center justify-center p-4 ${isOpen ? 'visible' : 'invisible'}`}>
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: isOpen ? 1 : 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/90 backdrop-blur-md" 
      />
      
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }} 
        animate={{ scale: isOpen ? 1 : 0.9, opacity: isOpen ? 1 : 0, y: isOpen ? 0 : 20 }}
        className="relative w-full max-w-2xl bg-[#0A0A0B] border border-white/10 rounded-[40px] shadow-2xl overflow-hidden overflow-y-auto max-h-[90dvh] scrollbar-hide"
      >
        {/* Header Actions */}
        <div className="sticky top-0 z-10 flex justify-between items-center p-8 bg-[#0A0A0B]/80 backdrop-blur-xl border-b border-white/5 print:hidden">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handlePrint}
              className="px-6 py-2 rounded-xl bg-brand-primario text-black text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all flex items-center gap-2"
            >
              <Printer size={14} /> IMPRIMIR
            </button>
            <button
              type="button"
              onClick={handlePdf}
              className="px-6 py-2 rounded-xl bg-white/5 text-white border border-white/10 text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all flex items-center gap-2"
            >
              <Download size={14} /> PDF
            </button>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-all">
            <X size={20} />
          </button>
        </div>

        {/* Receipt Content (The printable part) */}
        <div id="printable-receipt" className="p-12 text-white font-sans print:p-0 print:text-black">
          {/* Logo & Header */}
          <div className="flex justify-between items-start mb-12">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-brand-primario flex items-center justify-center">
                  <Zap size={20} color="#000" strokeWidth={3} />
                </div>
                <h1 className="text-2xl font-black italic uppercase tracking-tighter">GymCRM <span className="text-brand-primario">Pro</span></h1>
              </div>
              <p className="text-[9px] font-bold uppercase opacity-40 tracking-[0.2em]">NIT: 901.442.883-1 • Cali, Colombia</p>
              <p className="text-[9px] font-bold uppercase opacity-40 tracking-[0.2em]">Calle 5 # 38 - 12 • Tel: (602) 448 2211</p>
            </div>
            <div className="text-right">
              <h2 className="text-4xl font-black italic uppercase tracking-tighter text-brand-primario mb-1">Recibo</h2>
              <p className="text-xs font-mono opacity-60"># {pago.numero_factura}</p>
              <p className="text-[9px] font-black uppercase opacity-40 tracking-widest mt-2">
                {fechaRecibo
                  ? format(new Date(fechaRecibo), "dd MMM yyyy · HH:mm", { locale: es })
                  : '—'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-12 mb-12">
            <div>
              <h3 className="text-[9px] font-black uppercase opacity-30 tracking-[0.3em] mb-4">Miembro</h3>
              <p className="text-lg font-black uppercase mb-1">{pago.miembro?.perfiles?.nombre_completo || 'Miembro General'}</p>
              <p className="text-xs opacity-60 font-mono">{pago.miembro?.codigo_miembro || '—'}</p>
            </div>
            <div className="text-right">
              <h3 className="text-[9px] font-black uppercase opacity-30 tracking-[0.3em] mb-4">Método de Pago</h3>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 print:border-black/10">
                <span className="text-[10px] font-black uppercase tracking-widest">{pago.metodo}</span>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="mb-12">
            <div className="grid grid-cols-12 border-b border-white/10 pb-4 mb-4 text-[9px] font-black uppercase opacity-30 tracking-[0.2em]">
              <div className="col-span-8">Descripción</div>
              <div className="col-span-2 text-center">Cant.</div>
              <div className="col-span-2 text-right">Total</div>
            </div>
            <div className="grid grid-cols-12 py-4 text-sm font-bold">
              <div className="col-span-8">
                <p className="uppercase">Membresía {pago.membresia?.planes?.nombre || 'Plan Fitness'}</p>
                <p className="text-[10px] opacity-40 font-normal mt-1">
                  {pago.membresia?.fecha_fin
                    ? `Vigente hasta: ${new Date(pago.membresia.fecha_fin).toLocaleDateString('es-CO')}`
                    : `Pagado: ${pago.pagado_en ? new Date(pago.pagado_en).toLocaleDateString('es-CO') : '—'}`}
                </p>
              </div>
              <div className="col-span-2 text-center">1</div>
              <div className="col-span-2 text-right font-black italic">{formatearMoneda(pago.monto)}</div>
            </div>
          </div>

          {/* Totals */}
          <div className="flex justify-end mb-16">
            <div className="w-64 space-y-4">
              <div className="flex justify-between text-xs opacity-60">
                <span className="uppercase font-bold tracking-widest">Subtotal</span>
                <span>{formatearMoneda(pago.monto)}</span>
              </div>
              <div className="flex justify-between text-xs opacity-60">
                <span className="uppercase font-bold tracking-widest">IVA (0%)</span>
                <span>$0</span>
              </div>
              <div className="flex justify-between items-center pt-4 border-t border-white/10 print:border-black/10">
                <span className="text-[10px] font-black uppercase tracking-[0.3em]">Total Pagado</span>
                <span className="text-2xl font-black italic text-brand-primario print:text-black">{formatearMoneda(pago.monto)}</span>
              </div>
            </div>
          </div>

          {/* Footer Footer */}
          <div className="pt-12 border-t border-white/10 print:border-black/10 text-center">
            <div className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] opacity-40 mb-4">
              <FileCheck size={14} className="text-exito" /> Transacción Autorizada
            </div>
            <p className="text-[8px] opacity-30 uppercase max-w-sm mx-auto leading-relaxed">
              Este documento es un soporte de pago electrónico generado por GymCRM Pro. 
              No representa una factura legal ante la DIAN a menos que se especifique lo contrario.
              Gracias por entrenar con nosotros.
            </p>
          </div>
        </div>
      </motion.div>

      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-receipt, #printable-receipt * {
            visibility: visible;
          }
          #printable-receipt {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            color: black !important;
          }
          .text-brand-primario {
            color: black !important;
          }
        }
      `}</style>
    </div>
  );
}
