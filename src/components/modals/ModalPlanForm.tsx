'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, CreditCard } from 'lucide-react'
import { toast } from 'sonner'
import { planService } from '@/modules/membership_plans/services/planService'
import { MembershipPlan } from '@/modules/membership_plans/types'
import { cn } from '@/lib/utils'

const INPUT_CLASS =
  'w-full h-11 px-4 rounded-xl bg-white/[0.03] border border-white/10 text-white text-xs font-bold outline-none focus:border-brand-primario/40 placeholder:text-white/20'

interface ModalPlanFormProps {
  abierto: boolean
  onCerrar: () => void
  gimnasioId: string
  plan?: MembershipPlan | null
  onExito?: () => void
}

export function ModalPlanForm({ abierto, onCerrar, gimnasioId, plan, onExito }: ModalPlanFormProps) {
  const [nombre, setNombre] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [precio, setPrecio] = useState('')
  const [duracionDias, setDuracionDias] = useState('30')
  const [color, setColor] = useState('#C1F429')
  const [accesoClases, setAccesoClases] = useState(true)
  const [accesoSedes, setAccesoSedes] = useState(false)
  const [accesoPiscina, setAccesoPiscina] = useState(false)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!abierto) return
    if (plan) {
      setNombre(plan.nombre)
      setDescripcion(plan.descripcion || '')
      setPrecio(String(plan.precio))
      setDuracionDias(String(plan.duracion_dias))
      setColor(plan.color || '#C1F429')
      setAccesoClases(plan.acceso_clases)
      setAccesoSedes(plan.acceso_sedes)
      setAccesoPiscina(plan.acceso_piscina)
    } else {
      setNombre('')
      setDescripcion('')
      setPrecio('')
      setDuracionDias('30')
      setColor('#C1F429')
      setAccesoClases(true)
      setAccesoSedes(false)
      setAccesoPiscina(false)
    }
  }, [abierto, plan])

  const guardar = async () => {
    if (!nombre.trim() || !precio || !duracionDias) {
      toast.error('Completa nombre, precio y duración')
      return
    }
    setGuardando(true)
    try {
      const payload = {
        gimnasio_id: gimnasioId,
        nombre: nombre.trim(),
        descripcion: descripcion.trim() || undefined,
        precio: parseFloat(precio),
        moneda: 'COP',
        duracion_dias: parseInt(duracionDias, 10),
        esta_activo: true,
        color,
        acceso_clases: accesoClases,
        acceso_sedes: accesoSedes,
        acceso_piscina: accesoPiscina,
        orden: 0,
      }

      if (plan?.id) {
        await planService.update(plan.id, payload)
        toast.success('Plan actualizado')
      } else {
        await planService.create(payload)
        toast.success('Plan creado')
      }
      onExito?.()
      onCerrar()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar el plan')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <AnimatePresence>
      {abierto && (
        <motion.div
          key="modal-plan-form"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[150] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 backdrop-blur-md"
            onClick={onCerrar}
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 16 }}
            className="relative w-full max-w-lg bg-[#0A0A0B] border border-white/10 p-6 md:p-8 rounded-[32px] shadow-2xl max-h-[90dvh] overflow-y-auto"
          >
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-primario/10 border border-brand-primario/20 flex items-center justify-center text-brand-primario">
                  <CreditCard size={18} />
                </div>
                <div>
                  <h2 className="text-xl font-black italic uppercase text-white">
                    {plan ? 'Editar' : 'Nuevo'} <span className="text-brand-primario">Plan</span>
                  </h2>
                  <p className="text-[9px] text-white/30 uppercase tracking-widest">Membresía comercial</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCerrar}
                className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <Field label="Nombre del plan">
                <input
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className={INPUT_CLASS}
                  placeholder="Ej. Plan Premium"
                />
              </Field>
              <Field label="Descripción">
                <textarea
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  className={cn(INPUT_CLASS, 'min-h-[80px] py-3 resize-none')}
                  placeholder="Beneficios incluidos..."
                />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Precio (COP)">
                  <input
                    type="number"
                    min={0}
                    value={precio}
                    onChange={(e) => setPrecio(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </Field>
                <Field label="Duración (días)">
                  <input
                    type="number"
                    min={1}
                    value={duracionDias}
                    onChange={(e) => setDuracionDias(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </Field>
              </div>
              <Field label="Color identidad">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full h-12 rounded-xl cursor-pointer bg-transparent border border-white/10"
                />
              </Field>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: 'clases', val: accesoClases, set: setAccesoClases, label: 'Clases' },
                  { key: 'sedes', val: accesoSedes, set: setAccesoSedes, label: 'Multi-sede' },
                  { key: 'piscina', val: accesoPiscina, set: setAccesoPiscina, label: 'Piscina' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => f.set(!f.val)}
                    className={cn(
                      'px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all',
                      f.val
                        ? 'bg-brand-primario/15 border-brand-primario/30 text-brand-primario'
                        : 'border-white/10 text-white/30'
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button
                type="button"
                onClick={onCerrar}
                className="flex-1 h-12 rounded-xl border border-white/10 text-[10px] font-black uppercase text-white/40"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={guardando}
                onClick={guardar}
                className="flex-[2] h-12 rounded-xl bg-brand-primario text-black text-[10px] font-black uppercase tracking-widest disabled:opacity-50"
              >
                {guardando ? 'Guardando...' : plan ? 'Guardar cambios' : 'Crear plan'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-[9px] font-black uppercase tracking-widest text-white/40 mb-1.5 block">
        {label}
      </label>
      {children}
    </div>
  )
}
