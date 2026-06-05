'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  ChevronLeft, Printer, Download, RotateCcw,
  CheckCircle2, AlertCircle, Clock, User,
  CreditCard, Calendar, Hash, FileText,
  Building2, Phone, Mail, Banknote, Wallet
} from 'lucide-react'
import { paymentService } from '@/modules/payments/services/paymentService'
import { formatearMoneda, cn } from '@/lib/utils'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { toast } from 'sonner'
import { descargarReciboPdf, imprimirRecibo } from '@/lib/receiptDocument'
import GlassCard from '@/components/shared/GlassCard'
import { useConfirm } from '@/components/shared/ConfirmDialog'
import { SEO } from '@/components/shared/SEO'

const ESTADO_CONFIG: Record<string, { label: string; icon: any; cls: string }> = {
  completado: { label: 'Pago Confirmado', icon: CheckCircle2, cls: 'text-exito bg-exito/10 border-exito/20' },
  pendiente:  { label: 'Pendiente de Cobro', icon: Clock, cls: 'text-advertencia bg-advertencia/10 border-advertencia/20' },
  fallido:    { label: 'Transacción Fallida', icon: AlertCircle, cls: 'text-peligro bg-peligro/10 border-peligro/20' },
  reembolsado:{ label: 'Reembolso Emitido', icon: RotateCcw, cls: 'text-info bg-info/10 border-info/20' },
}

export default function DetallePago() {
  const { id } = useParams()
  const router = useRouter()
  const [pago, setPago] = useState<any>(null)
  const [cargando, setCargando] = useState(true)
  const [reembolsando, setReembolsando] = useState(false)
  const { confirm, dialog } = useConfirm()

  useEffect(() => {
    if (id) {
      paymentService.getById(id as string)
        .then(setPago)
        .catch(() => toast.error('No se encontró el pago'))
        .finally(() => setCargando(false))
    }
  }, [id])

  const handleReembolso = async () => {
    const ok = await confirm({
      title: 'Emitir Reembolso',
      message: '¿Confirmar el reembolso de este pago? Esta acción no se puede deshacer.',
      confirmLabel: 'Sí, Reembolsar',
      variant: 'warning',
    })
    if (!ok) return
    setReembolsando(true)
    try {
      await paymentService.refund(id as string)
      toast.success('Reembolso emitido correctamente')
      setPago((p: any) => ({ ...p, estado: 'reembolsado' }))
    } catch {
      toast.error('Error al procesar el reembolso')
    } finally {
      setReembolsando(false)
    }
  }

  if (cargando) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-16 h-16 rounded-full border-4 border-white/5 border-t-brand-terciario animate-spin" />
        <p className="text-xs font-black uppercase tracking-[0.4em] opacity-30">Cargando Recibo...</p>
      </div>
    )
  }

  if (!pago) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
        <AlertCircle size={48} className="text-peligro opacity-60" />
        <p className="text-lg font-bold uppercase italic opacity-60">Pago no encontrado</p>
        <button onClick={() => router.back()} className="btn-zenith-outline">Volver</button>
      </div>
    )
  }

  const estadoConf = ESTADO_CONFIG[pago.estado] ?? ESTADO_CONFIG.completado
  const EstadoIcono = estadoConf.icon
  const fechaPago = new Date(pago.pagado_en ?? pago.creado_en)

  return (
    <div className="max-w-3xl mx-auto pb-24 space-y-8">
      {dialog}
      <SEO title={`Recibo ${pago.numero_factura ?? pago.id.slice(0, 8).toUpperCase()}`} description="Comprobante de pago GymCRM Pro" />

      {/* Nav */}
      <div className="flex items-center justify-between print:hidden">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest opacity-30 hover:opacity-100 transition-opacity"
        >
          <ChevronLeft size={16} /> Volver a Pagos
        </button>
        <div className="flex gap-3">
          {pago.estado === 'completado' && (
            <button
              onClick={handleReembolso}
              disabled={reembolsando}
              className="btn-zenith-outline border-peligro/20 text-peligro hover:bg-peligro/10 h-11 px-6 gap-2 text-xs"
            >
              <RotateCcw size={16} /> {reembolsando ? 'Procesando...' : 'REEMBOLSAR'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              try {
                imprimirRecibo(pago)
                toast.success('Ventana de impresión abierta')
              } catch (e) {
                if (e instanceof Error && e.message === 'POPUP_BLOCKED') {
                  toast.error('Permite ventanas emergentes para imprimir')
                } else {
                  toast.error('No se pudo imprimir')
                }
              }
            }}
            className="btn-zenith-outline h-11 px-6 gap-2 text-xs font-black uppercase tracking-widest"
          >
            <Printer size={16} /> IMPRIMIR
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                descargarReciboPdf(pago)
                toast.success('PDF descargado')
              } catch {
                toast.error('Error al generar el PDF')
              }
            }}
            className="btn-zenith h-11 px-8 bg-brand-terciario text-black gap-2 text-xs"
          >
            <Download size={16} /> PDF
          </button>
        </div>
      </div>

      {/* Recibo Principal */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        id="recibo-imprimible"
      >
        <GlassCard className="!p-0 relative overflow-hidden">
          {/* Franja de estado — en flujo, con espacio arriba y abajo */}
          <div className="px-8 md:px-10 pt-8 pb-6">
            <div
              className={cn(
                'h-2 w-full rounded-full',
                pago.estado === 'completado'
                  ? 'bg-gradient-to-r from-brand-primario to-brand-terciario shadow-[0_0_16px_rgba(193,244,41,0.25)]'
                  : pago.estado === 'pendiente'
                    ? 'bg-advertencia'
                    : pago.estado === 'reembolsado'
                      ? 'bg-info'
                      : 'bg-peligro'
              )}
              role="presentation"
            />
          </div>

          <div className="h-px bg-white/[0.06] mx-8 md:mx-10" />

          {/* Encabezado del recibo */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 px-8 md:px-10 pt-8 pb-4 mb-8">
            <div>
              <div className="flex items-center gap-4 mb-5">
                <div className="w-14 h-14 shrink-0 rounded-2xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center text-brand-primario font-black text-xl italic">
                  G
                </div>
                <div>
                  <p className="text-sm font-black italic uppercase tracking-tighter">GymCRM Pro</p>
                  <p className="text-[9px] opacity-30 uppercase font-black tracking-widest">Sistema de Gestión Premium</p>
                </div>
              </div>
              <p className="text-[9px] opacity-30 uppercase font-black">COMPROBANTE DE TRANSACCIÓN</p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-4xl font-black italic text-brand-terciario tracking-tighter leading-none">
                {formatearMoneda(pago.monto)}
              </p>
              <p className="text-[9px] font-mono opacity-30 mt-1 uppercase">{pago.numero_factura ?? `TXN-${pago.id.slice(0, 8).toUpperCase()}`}</p>
              <div className={cn('inline-flex items-center gap-2 mt-3 px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border', estadoConf.cls)}>
                <EstadoIcono size={12} />
                {estadoConf.label}
              </div>
            </div>
          </div>

          {/* Cuerpo del recibo — 2 columnas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 px-8 md:px-10">

            {/* Datos del cliente */}
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.25em] opacity-30 mb-5 flex items-center gap-2">
                <User size={12} /> Datos del Cliente
              </p>
              <div className="space-y-4">
                <Row label="Nombre" value={pago.miembro?.perfiles?.nombre_completo ?? '—'} />
                <Row label="ID de Miembro" value={pago.miembro?.codigo_miembro ?? '—'} mono />
                <Row label="Correo" value={pago.miembro?.perfiles?.email ?? '—'} />
                <Row label="Teléfono" value={pago.miembro?.perfiles?.telefono ?? '—'} />
              </div>
            </div>

            {/* Datos de la transacción */}
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.25em] opacity-30 mb-5 flex items-center gap-2">
                <FileText size={12} /> Detalle de Transacción
              </p>
              <div className="space-y-4">
                <Row label="N° Factura" value={pago.numero_factura ?? '—'} mono />
                <Row label="Referencia" value={pago.referencia ?? '—'} mono />
                <Row label="Fecha de Pago" value={format(fechaPago, "dd 'de' MMMM 'de' yyyy", { locale: es })} />
                <Row label="Hora" value={format(fechaPago, 'HH:mm:ss')} mono />
              </div>
            </div>
          </div>

          <div className="my-10 h-px bg-white/5 mx-8 md:mx-10" />

          {/* Desglose del plan */}
          <div className="px-8 md:px-10">
            <p className="text-[9px] font-black uppercase tracking-[0.25em] opacity-30 mb-5 flex items-center gap-2">
              <CreditCard size={12} /> Detalle del Servicio
            </p>
            <div className="rounded-2xl border border-white/5 overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 bg-white/[0.03]">
                <div>
                  <p className="text-sm font-black uppercase tracking-tight">
                    {pago.membresia?.planes?.nombre ?? 'Membresía'}
                  </p>
                  <p className="text-[9px] opacity-30 mt-0.5">
                    {pago.membresia?.planes?.duracion_dias ?? '—'} días de acceso •
                    Desde {pago.membresia?.fecha_inicio ? format(new Date(pago.membresia.fecha_inicio), 'dd MMM yyyy') : '—'} hasta {pago.membresia?.fecha_fin ? format(new Date(pago.membresia.fecha_fin), 'dd MMM yyyy') : '—'}
                  </p>
                </div>
                <p className="text-sm font-black font-mono text-brand-terciario">{formatearMoneda(pago.monto)}</p>
              </div>
              <div className="px-6 py-4 flex items-center justify-between border-t border-white/5 bg-white/[0.01]">
                <div className="flex items-center gap-2 text-[10px] opacity-40 uppercase font-black tracking-widest">
                  {pago.metodo === 'efectivo' ? <Banknote size={14} /> : <CreditCard size={14} />}
                  {pago.metodo ?? 'Efectivo'}
                </div>
                <div className="text-right">
                  <p className="text-xs opacity-30 uppercase font-black tracking-widest">Total Cobrado</p>
                  <p className="text-2xl font-black italic font-mono text-brand-terciario">{formatearMoneda(pago.monto)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Notas */}
          {pago.notas && (
            <div className="mt-8 mx-8 md:mx-10 p-4 rounded-2xl bg-white/[0.02] border border-white/5">
              <p className="text-[9px] opacity-30 uppercase font-black mb-2">Notas internas</p>
              <p className="text-xs opacity-60">{pago.notas}</p>
            </div>
          )}

          {/* Footer del recibo */}
          <div className="mt-12 mx-8 md:mx-10 mb-10 pt-8 border-t border-white/5 flex flex-col sm:flex-row justify-between gap-4 text-[9px] opacity-20 uppercase font-black tracking-widest">
            <p>GymCRM Pro · Sistema de Gestión Premium</p>
            <p>Generado: {format(new Date(), "dd MMM yyyy 'a las' HH:mm", { locale: es })}</p>
          </div>
        </GlassCard>
      </motion.div>

      {/* Print styles */}
      <style jsx global>{`
        @media print {
          body > * { display: none !important; }
          #recibo-imprimible { display: block !important; }
          .print\\:hidden { display: none !important; }
        }
      `}</style>
    </div>
  )
}

function Row({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-[9px] opacity-30 uppercase font-black tracking-widest shrink-0">{label}</span>
      <span className={cn('text-xs font-bold text-right', mono && 'font-mono')}>{value}</span>
    </div>
  )
}
