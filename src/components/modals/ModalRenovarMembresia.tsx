'use client'

import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  CreditCard,
  Banknote,
  ArrowUpRight,
  Smartphone,
  RefreshCw,
  Calendar,
  Receipt,
  AlertCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn, formatearMoneda } from '@/lib/utils'
import { paymentService } from '@/modules/payments/services/paymentService'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

const METODOS = [
  { id: 'efectivo', label: 'Efectivo', icon: Banknote },
  { id: 'tarjeta', label: 'Tarjeta', icon: CreditCard },
  { id: 'transferencia', label: 'Transferencia', icon: ArrowUpRight },
  { id: 'nequi', label: 'Nequi', icon: Smartphone },
  { id: 'daviplata', label: 'Daviplata', icon: Smartphone },
]

function calcularNuevaFechaFin(fechaFinActual: string | undefined, duracionDias: number): string {
  const hoy = new Date()
  hoy.setHours(12, 0, 0, 0)
  let base = new Date(hoy)
  if (fechaFinActual) {
    const fin = new Date(`${fechaFinActual}T12:00:00`)
    if (fin > base) base = fin
  }
  const nueva = new Date(base.getTime() + duracionDias * 86_400_000)
  return nueva.toISOString().split('T')[0]
}

export type MiembroRenovacion = {
  id: string
  nombre_completo: string
  gimnasio_id: string
  nombre_plan?: string
  precio_plan?: number
  fin_membresia?: string
  plan_id?: string
  duracion_plan_dias?: number
}

interface ModalRenovarMembresiaProps {
  abierto: boolean
  onCerrar: () => void
  miembro: MiembroRenovacion
  onExito?: () => void
}

export function ModalRenovarMembresia({ abierto, onCerrar, miembro, onExito }: ModalRenovarMembresiaProps) {
  const [metodo, setMetodo] = useState('efectivo')
  const [procesando, setProcesando] = useState(false)

  const duracion = miembro.duracion_plan_dias ?? 30
  const precio = miembro.precio_plan ?? 0
  const puedeRenovar = Boolean(miembro.plan_id && precio > 0)

  const nuevaFechaFin = useMemo(
    () => calcularNuevaFechaFin(miembro.fin_membresia, duracion),
    [miembro.fin_membresia, duracion]
  )

  const fechaFinFormateada = format(new Date(`${nuevaFechaFin}T12:00:00`), "dd 'de' MMMM yyyy", { locale: es })

  const procesarRenovacion = async () => {
    if (!puedeRenovar) {
      toast.error('Asigna un plan con precio antes de renovar')
      return
    }
    setProcesando(true)
    try {
      const res = await paymentService.renovarMembresia({
        miembro_id: miembro.id,
        gimnasio_id: miembro.gimnasio_id,
        metodo,
        notas: `Renovación manual — ${miembro.nombre_plan}`,
      })
      toast.success(
        `Renovación exitosa. Factura ${res.numeroFactura}. Vigente hasta ${format(new Date(`${res.nuevaFechaFin}T12:00:00`), 'dd/MM/yyyy')}`
      )
      onExito?.()
      onCerrar()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error al procesar la renovación')
    } finally {
      setProcesando(false)
    }
  }

  return (
    <AnimatePresence>
      {abierto && (
        <motion.div
          key="modal-renovar-membresia"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[220] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 backdrop-blur-xl"
            onClick={!procesando ? onCerrar : undefined}
          />

          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 24 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 24 }}
            className="relative w-full max-w-md bg-[#0A0A0B] border border-brand-primario/20 rounded-[32px] shadow-[0_30px_80px_rgba(193,244,41,0.12)] overflow-hidden"
          >
            <div className="px-8 pt-8 pb-4">
              <div className="h-2 w-full rounded-full bg-gradient-to-r from-brand-primario to-brand-terciario mb-6" />
            </div>

            <div className="px-8 pb-8">
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-brand-primario/10 border border-brand-primario/25 flex items-center justify-center text-brand-primario">
                    <RefreshCw size={22} />
                  </div>
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30">
                      Confirmación requerida
                    </p>
                    <h2 className="text-xl font-black italic uppercase text-white tracking-tight">
                      Renovar <span className="text-brand-primario">membresía</span>
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onCerrar}
                  disabled={procesando}
                  className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center"
                >
                  <X size={18} />
                </button>
              </div>

              <p className="text-sm text-white/50 leading-relaxed mb-5">
                La renovación genera un <strong className="text-white">nuevo cobro</strong> por el valor del plan.
                Solo cuando el pago se procese se extenderá la vigencia del miembro.
              </p>

              {!puedeRenovar ? (
                <div className="p-4 rounded-2xl bg-peligro/10 border border-peligro/20 flex gap-3 mb-6">
                  <AlertCircle className="text-peligro shrink-0" size={20} />
                  <p className="text-xs text-peligro/90 font-bold uppercase tracking-wide">
                    Sin plan con precio configurado. Registra un pago con plan desde Pagos primero.
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3 mb-5">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                      <span className="text-white/35">Miembro</span>
                      <span className="text-white">{miembro.nombre_completo}</span>
                    </div>
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                      <span className="text-white/35">Plan</span>
                      <span className="text-brand-primario">{miembro.nombre_plan}</span>
                    </div>
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                      <span className="text-white/35">Cobro</span>
                      <span className="text-brand-terciario font-mono text-sm">{formatearMoneda(precio)}</span>
                    </div>
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                      <span className="text-white/35">Extensión</span>
                      <span className="text-white">+{duracion} días</span>
                    </div>
                    <div className="h-px bg-white/5" />
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-widest text-white/35 flex items-center gap-1">
                        <Calendar size={12} /> Nueva vigencia hasta
                      </span>
                      <span className="text-[10px] font-bold text-white text-right">{fechaFinFormateada}</span>
                    </div>
                    <p className="text-[9px] text-white/25 uppercase tracking-widest flex items-center gap-1.5 pt-1">
                      <Receipt size={11} /> Se emitirá una factura nueva por cada renovación
                    </p>
                  </div>

                  <p className="text-[9px] font-black uppercase tracking-widest text-white/30 mb-2">
                    Método de pago
                  </p>
                  <div className="grid grid-cols-3 gap-2 mb-6">
                    {METODOS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        disabled={procesando}
                        onClick={() => setMetodo(m.id)}
                        className={cn(
                          'flex flex-col items-center gap-1.5 py-3 rounded-xl border text-[8px] font-black uppercase tracking-widest transition-all',
                          metodo === m.id
                            ? 'border-brand-primario bg-brand-primario/15 text-brand-primario'
                            : 'border-white/10 bg-white/[0.02] text-white/35 hover:border-white/20'
                        )}
                      >
                        <m.icon size={16} />
                        {m.label}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onCerrar}
                  disabled={procesando}
                  className="flex-1 h-12 rounded-xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/40 hover:bg-white/5"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={procesando || !puedeRenovar}
                  onClick={procesarRenovacion}
                  className="flex-[1.4] h-12 rounded-xl bg-brand-primario text-black text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] transition-transform disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  {procesando ? (
                    <>
                      <span className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                      Procesando...
                    </>
                  ) : (
                    <>Cobrar y renovar</>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
