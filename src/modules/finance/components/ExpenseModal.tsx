'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowDownRight, Lock } from 'lucide-react'
import { financeService } from '../services/financeService'
import { toast } from 'sonner'
import { useAuthStore } from '@/store/useAuthStore'
import { InputMonto } from '@/components/shared/InputMonto'
import { CATEGORIAS_GASTO, METODOS_PAGO_GASTO } from '@/modules/expenses/constants'

interface ExpenseModalProps {
  isOpen: boolean
  onClose: () => void
  cajaId?: string
  onSuccess: () => void
  onSolicitarApertura?: () => void
}

const initialFormData = {
  monto: '',
  categoria: 'servicios',
  descripcion: '',
  metodo_pago: 'efectivo',
}

export function ExpenseModal({
  isOpen,
  onClose,
  cajaId,
  onSuccess,
  onSolicitarApertura,
}: ExpenseModalProps) {
  const { perfil, user } = useAuthStore()

  const [loading, setLoading] = useState(false)
  const [verificandoCaja, setVerificandoCaja] = useState(false)
  const [cajaResuelta, setCajaResuelta] = useState<string | undefined>(cajaId)
  const [formData, setFormData] = useState(initialFormData)

  // Solo buscar caja activa cuando el modal se abre SIN cajaId explícito
  useEffect(() => {
    if (!isOpen) {
      // Reset al cerrar — usar timeout para evitar setState síncrono en effect
      const timer = setTimeout(() => {
        setFormData(initialFormData)
        setCajaResuelta(cajaId)
      }, 0)
      return () => clearTimeout(timer)
    }

    // Si llega cajaId como prop, usarla directamente
    if (cajaId) {
      if (cajaResuelta !== cajaId) {
        const timer = setTimeout(() => {
          setCajaResuelta(cajaId)
        }, 0)
        return () => clearTimeout(timer)
      }
      return
    }

    // Si no hay cajaId, buscar la caja activa del gimnasio
    if (!perfil?.gimnasio_id) return

    const timer = setTimeout(() => {
      setVerificandoCaja(true)
      financeService
        .getCajaActiva(perfil.gimnasio_id!)
        .then((caja) => setCajaResuelta(caja?.id))
        .finally(() => setVerificandoCaja(false))
    }, 0)
    return () => clearTimeout(timer)
  }, [isOpen, cajaId, perfil?.gimnasio_id, cajaResuelta])

  function alertaCajaCerrada() {
    toast.error('Caja cerrada', {
      description:
        'Debes realizar la apertura de caja antes de registrar un egreso. Los gastos se vinculan al turno activo.',
      duration: 6000,
    })
    onSolicitarApertura?.()
  }

  async function handleSubmit() {
    if (!formData.monto || !formData.descripcion) {
      toast.error('Completa el monto y la descripción')
      return
    }
    if (Number(formData.monto) <= 0) {
      toast.error('El monto debe ser mayor a cero')
      return
    }
    if (!cajaResuelta) {
      alertaCajaCerrada()
      return
    }

    setLoading(true)
    try {
      await financeService.registrarGasto({
        gimnasio_id: perfil?.gimnasio_id as string,
        monto: Number(formData.monto),
        categoria: formData.categoria,
        descripcion: formData.descripcion,
        metodo_pago: formData.metodo_pago,
        caja_id: cajaResuelta,
        registrado_por: perfil?.id,
        created_by: user?.id,
      })
      toast.success('Egreso registrado y descontado de la caja activa')
      onSuccess()
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al registrar gasto'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const sinCaja = !verificandoCaja && !cajaResuelta

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />
          <motion.div
            key="expense-modal-panel"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="relative w-full max-w-md bg-[#0A0A0B] border border-white/10 p-10 rounded-[40px] shadow-2xl"
          >
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-peligro/10 text-peligro flex items-center justify-center border border-peligro/20">
                <ArrowDownRight size={24} />
              </div>
              <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white">
                Registrar egreso
              </h2>
            </div>

            {sinCaja && (
              <div
                role="alert"
                className="mb-6 flex gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4"
              >
                <Lock className="shrink-0 text-amber-400 mt-0.5" size={18} />
                <div className="space-y-2">
                  <p className="text-[10px] font-black uppercase tracking-widest text-amber-200">
                    Caja sin apertura
                  </p>
                  <p className="text-[11px] text-white/60 leading-relaxed">
                    Abre un turno de caja para registrar egresos y reflejarlos en movimientos de sesión.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      onSolicitarApertura?.()
                    }}
                    className="text-[9px] font-black uppercase tracking-widest text-brand-primario hover:underline"
                  >
                    Ir a apertura de caja
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-6">
              <div>
                <label className="text-[9px] font-black uppercase opacity-40 tracking-[0.2em] mb-2 block ml-1">
                  Monto del gasto
                </label>
                <InputMonto
                  value={formData.monto}
                  onChange={(monto) => setFormData({ ...formData, monto })}
                  accent="peligro"
                  disabled={sinCaja || loading}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[9px] font-black uppercase opacity-40 tracking-[0.2em] mb-2 block ml-1">
                    Categoría
                  </label>
                  <select
                    className="input-base h-14 text-xs font-bold w-full"
                    value={formData.categoria}
                    onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                    disabled={sinCaja || loading}
                  >
                    {CATEGORIAS_GASTO.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[9px] font-black uppercase opacity-40 tracking-[0.2em] mb-2 block ml-1">
                    Método
                  </label>
                  <select
                    className="input-base h-14 text-xs font-bold w-full"
                    value={formData.metodo_pago}
                    onChange={(e) => setFormData({ ...formData, metodo_pago: e.target.value })}
                    disabled={sinCaja || loading}
                  >
                    {METODOS_PAGO_GASTO.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[9px] font-black uppercase opacity-40 tracking-[0.2em] mb-2 block ml-1">
                  Descripción / concepto
                </label>
                <textarea
                  placeholder="Ej: Pago de luz local 1..."
                  value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  className="input-base p-5 h-32 text-xs font-bold resize-none w-full"
                  disabled={sinCaja || loading}
                />
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 h-14 rounded-2xl bg-white/5 text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all text-white"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading || verificandoCaja || sinCaja}
                  className="flex-[2] btn-zenith h-14 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {loading
                    ? 'Registrando...'
                    : verificandoCaja
                      ? 'Verificando caja...'
                      : 'Registrar gasto'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
