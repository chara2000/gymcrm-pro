'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, Search, User, CreditCard, CheckCircle2,
  ChevronRight, ChevronLeft, DollarSign, Wallet,
  Banknote, Smartphone, ArrowUpRight, Tag, FileText
} from 'lucide-react'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { paymentService } from '@/modules/payments/services/paymentService'
import { formatearMoneda, cn } from '@/lib/utils'
import { toast } from 'sonner'
import { useAuthStore } from '@/store/useAuthStore'
import { useQueryClient } from '@tanstack/react-query'

interface Props {
  abierto: boolean
  onCerrar: () => void
  onExito?: () => void
  miembroPreseleccionado?: { id: string; nombre: string; gimnasio_id: string }
  /** Cobro de un pago en estado pendiente (desde morosos / ?cobrar=) */
  pagoPendienteId?: string | null
  /** Cobro por membresía vencida / en mora (?cobrarMembresia=) */
  membresiaMoraId?: string | null
}

const METODOS = [
  { id: 'efectivo', label: 'Efectivo', icon: Banknote },
  { id: 'tarjeta', label: 'Tarjeta', icon: CreditCard },
  { id: 'transferencia', label: 'Transferencia', icon: ArrowUpRight },
  { id: 'nequi', label: 'Nequi', icon: Smartphone },
  { id: 'daviplata', label: 'Daviplata', icon: Smartphone },
]

export function ModalNuevoPago({
  abierto,
  onCerrar,
  onExito,
  miembroPreseleccionado,
  pagoPendienteId,
  membresiaMoraId,
}: Props) {
  const supabase = crearClienteSupabase()
  const queryClient = useQueryClient()
  const { perfil } = useAuthStore()
  const gimnasioId = miembroPreseleccionado?.gimnasio_id || perfil?.gimnasio_id
  type MembresiaMoraQuery = {
    id: string
    miembro_id: string
    gimnasio_id: string
    precio_pagado: number | string | null
    fecha_fin: string | null
    miembro: { codigo_miembro: string | null; perfiles: { nombre_completo: string } | null } | null
    planes: { nombre?: string; precio?: number; duracion_dias?: number } | { nombre?: string; precio?: number; duracion_dias?: number }[] | null
  }
  const [paso, setPaso] = useState(miembroPreseleccionado ? 2 : 1)
  const [pagoPendiente, setPagoPendiente] = useState<any>(null)
  const [membresiaMora, setMembresiaMora] = useState<any>(null)
  const [cargandoPendiente, setCargandoPendiente] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [miembros, setMiembros] = useState<any[]>([])
  const [miembroSel, setMiembroSel] = useState<any>(miembroPreseleccionado ?? null)
  const [planes, setPlanes] = useState<any[]>([])
  const [planSel, setPlanSel] = useState<any>(null)
  const [metodo, setMetodo] = useState('efectivo')
  const [descuento, setDescuento] = useState(0)
  const [notas, setNotas] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (!abierto) {
      setTimeout(() => {
        setPaso(miembroPreseleccionado ? 2 : 1)
        setBusqueda(''); setMiembros([])
        if (!miembroPreseleccionado) setMiembroSel(null)
        setPlanSel(null); setMetodo('efectivo')
        setDescuento(0); setNotas('')
        setPagoPendiente(null)
        setMembresiaMora(null)
      }, 300)
    }
  }, [abierto, miembroPreseleccionado])

  useEffect(() => {
    if (!abierto || !membresiaMoraId || pagoPendienteId) return
    setCargandoPendiente(true)
    supabase
      .from('membresias')
      .select(
        `
        id,
        miembro_id,
        gimnasio_id,
        precio_pagado,
        fecha_fin,
        miembro:miembros(
          id,
          codigo_miembro,
          perfiles!miembros_perfil_id_fkey(nombre_completo)
        ),
        planes(nombre, precio, duracion_dias)
      `
      )
      .eq('id', membresiaMoraId)
      .is('deleted_at', null)
      .single()
      .then(({ data, error }: { data: MembresiaMoraQuery | null; error: unknown }) => {
        if (error || !data) throw error
        setMembresiaMora(data)
        const perfil = data.miembro?.perfiles
        const plan = Array.isArray(data.planes) ? data.planes[0] : data.planes
        setMiembroSel({
          id: data.miembro_id,
          gimnasio_id: data.gimnasio_id,
          codigo_miembro: data.miembro?.codigo_miembro,
          perfiles: perfil,
          nombre: perfil?.nombre_completo,
        })
        setPlanSel({
          id: plan?.nombre || data.id,
          nombre: plan?.nombre || 'Renovación membresía',
          precio: Number(data.precio_pagado) || Number(plan?.precio) || 0,
          duracion_dias: plan?.duracion_dias,
        })
        setPaso(3)
      })
      .catch(() => toast.error('No se pudo cargar la membresía en mora'))
      .finally(() => setCargandoPendiente(false))
  }, [abierto, membresiaMoraId, pagoPendienteId, supabase])

  useEffect(() => {
    if (!abierto || !pagoPendienteId) return
    setCargandoPendiente(true)
    paymentService
      .getById(pagoPendienteId)
      .then((p) => {
        setPagoPendiente(p)
        const perfil = p.miembro?.perfiles
        setMiembroSel({
          id: p.miembro_id,
          gimnasio_id: p.gimnasio_id,
          codigo_miembro: p.miembro?.codigo_miembro,
          perfiles: perfil,
          nombre: perfil?.nombre_completo,
        })
        setPlanSel({
          id: p.membresia?.planes?.nombre ? 'pendiente' : p.membresia_id,
          nombre: p.membresia?.planes?.nombre || 'Deuda pendiente',
          precio: Number(p.monto),
          duracion_dias: p.membresia?.planes?.duracion_dias,
        })
        setPaso(3)
      })
      .catch(() => toast.error('No se pudo cargar el pago pendiente'))
      .finally(() => setCargandoPendiente(false))
  }, [abierto, pagoPendienteId])

  useEffect(() => {
    if (paso !== 1 || !busqueda.trim() || !gimnasioId) {
      setMiembros([])
      return
    }
    const t = setTimeout(async () => {
      const q = busqueda.trim().toLowerCase()
      const { data, error } = await supabase
        .from('miembros')
        .select('id, codigo_miembro, gimnasio_id, perfiles!miembros_perfil_id_fkey(nombre_completo, url_avatar)')
        .eq('gimnasio_id', gimnasioId)
        .is('deleted_at', null)
        .limit(40)

      if (error) {
        setMiembros([])
        return
      }
      const filtrados = (data || []).filter((m: any) => {
        const nombre = m.perfiles?.nombre_completo?.toLowerCase() || ''
        const codigo = m.codigo_miembro?.toLowerCase() || ''
        return nombre.includes(q) || codigo.includes(q)
      })
      setMiembros(filtrados.slice(0, 8))
    }, 300)
    return () => clearTimeout(t)
  }, [busqueda, paso, gimnasioId, supabase])

  useEffect(() => {
    if (paso === 2 && gimnasioId) {
      supabase
        .from('planes')
        .select('*')
        .eq('gimnasio_id', gimnasioId)
        .eq('esta_activo', true)
        .is('deleted_at', null)
        .order('precio', { ascending: true })
        .then(({ data }: { data: any[] | null }) => {
          setPlanes(
            (data || []).map((p) => ({
              ...p,
              precio: parseFloat(p.precio) || 0,
            }))
          )
        })
    }
  }, [paso, gimnasioId, supabase])

  const invalidarReportes = () => {
    queryClient.invalidateQueries({ queryKey: ['reportes-financieros'] })
    queryClient.invalidateQueries({ queryKey: ['reportes-kpis'] })
    queryClient.invalidateQueries({ queryKey: ['reportes-ingresos-mes'] })
    queryClient.invalidateQueries({ queryKey: ['miembros'] })
    queryClient.invalidateQueries({ queryKey: ['facturas'] })
    queryClient.invalidateQueries({ queryKey: ['facturas-metricas'] })
  }

  const confirmar = async () => {
    if (!miembroSel || !planSel) return
    setEnviando(true)
    try {
      if (pagoPendiente?.id) {
        await paymentService.completarPendiente(pagoPendiente.id, metodo)
        toast.success('Deuda cobrada — miembro al día')
      } else if (membresiaMora?.id) {
        await paymentService.cobrarMoraMembresia(membresiaMora.id, metodo)
        toast.success('Membresía renovada — miembro al día')
      } else {
        await paymentService.create({
          miembro_id: miembroSel.id,
          gimnasio_id: miembroSel.gimnasio_id,
          plan_id: planSel.id,
          monto: planSel.precio,
          metodo,
          descuento_pct: descuento,
          notas: notas || undefined,
        })
        toast.success('¡Pago registrado con éxito!')
      }
      invalidarReportes()
      onExito?.()
      onCerrar()
    } catch (err: any) {
      toast.error(err?.message ?? 'Error al procesar el pago')
    } finally {
      setEnviando(false)
    }
  }

  const montoFinal = planSel ? planSel.precio * (1 - descuento / 100) : 0

  if (!abierto) return null

  if (cargandoPendiente) {
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90">
        <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Cargando cobro pendiente…</p>
      </div>
    )
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/90 backdrop-blur-md"
          onClick={onCerrar}
        />

        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 30 }} 
          animate={{ scale: 1, opacity: 1, y: 0 }} 
          exit={{ scale: 0.9, opacity: 0, y: 30 }}
          className="relative w-full max-w-xl bg-[#0A0A0B] border border-white/10 px-6 pb-8 md:px-10 md:pb-10 rounded-[40px] shadow-[0_30px_60px_rgba(0,0,0,0.6)] overflow-hidden"
        >
          {/* Decoración — abajo para no chocar con barra ni avatares */}
          <div className="absolute -bottom-20 -left-16 w-56 h-56 bg-brand-terciario/8 blur-[90px] -z-10 pointer-events-none" />

          {/* Barra de progreso — separada del borde y del encabezado */}
          <div className="relative z-10 pt-8 pb-6 mb-0 border-b border-white/[0.06]">
            <div className="flex items-center justify-between gap-4 mb-3">
              <span className="text-[9px] font-black uppercase tracking-[0.25em] text-white/35">
                Paso {paso} de 3
              </span>
              <span className="text-[9px] font-black uppercase tracking-widest text-brand-terciario">
                {Math.round((paso / 3) * 100)}%
              </span>
            </div>
            <div
              className="w-full h-2 rounded-full bg-white/[0.06] border border-white/[0.06] overflow-hidden"
              role="progressbar"
              aria-valuenow={paso}
              aria-valuemin={1}
              aria-valuemax={3}
            >
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-brand-primario to-brand-terciario shadow-[0_0_12px_rgba(193,244,41,0.35)]"
                initial={false}
                animate={{ width: `${(paso / 3) * 100}%` }}
                transition={{ type: 'spring', stiffness: 280, damping: 28 }}
              />
            </div>
            <div className="flex justify-between mt-3 px-0.5">
              {(['Miembro', 'Plan', 'Cobro'] as const).map((label, i) => {
                const n = i + 1
                const activo = paso === n
                const hecho = paso > n
                return (
                  <span
                    key={label}
                    className={cn(
                      'text-[8px] font-black uppercase tracking-widest transition-colors',
                      activo && 'text-brand-primario',
                      hecho && 'text-white/50',
                      !activo && !hecho && 'text-white/20'
                    )}
                  >
                    {label}
                  </span>
                )
              })}
            </div>
          </div>

          <div className="flex justify-between items-center pt-8 pb-2 mb-6 relative z-10">
            <div className="space-y-1">
              <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white">
                {pagoPendiente || membresiaMora ? 'Cobrar' : 'Procesar'}{' '}
                <span className="text-brand-terciario">Mora</span>
              </h2>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">
                {pagoPendiente
                  ? `Liquidar ${pagoPendiente.numero_factura || 'pago pendiente'}`
                  : membresiaMora
                    ? 'Renovación por membresía vencida'
                    : `Paso ${paso} de 3 — Gestión de Ingresos`}
              </p>
            </div>
            <button 
              onClick={onCerrar} 
              className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
            >
              <X size={20} className="group-hover:rotate-90 transition-transform" />
            </button>
          </div>

          <div className="min-h-[400px] flex flex-col">
            <AnimatePresence mode="wait">
              {paso === 1 && (
                <motion.div key="p1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8 flex-1">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Identificar Miembro</label>
                    <div className="relative group">
                      <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-terciario/5 flex items-center justify-center border border-brand-terciario/10 group-focus-within:bg-brand-terciario/20 transition-all">
                        <Search className="text-brand-terciario" size={16} />
                      </div>
                      <input 
                        autoFocus
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-terciario/30 focus:bg-white/[0.05] transition-all outline-none"
                        placeholder="BUSCAR MIEMBRO POR NOMBRE..."
                      />
                    </div>
                  </div>

                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                    {miembros.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => { setMiembroSel(m); setPaso(2) }}
                        className="w-full flex items-center gap-4 p-4 rounded-3xl bg-white/[0.02] border border-white/5 hover:border-brand-terciario/30 hover:bg-white/[0.05] transition-all text-left group"
                      >
                        <div className="w-12 h-12 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-center font-black italic text-brand-terciario group-hover:scale-110 transition-transform">
                          {m.perfiles?.nombre_completo?.[0] ?? '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-black uppercase tracking-tight text-white">{m.perfiles?.nombre_completo}</p>
                          <p className="text-[10px] font-mono font-bold text-white/20 tracking-widest">{m.codigo_miembro}</p>
                        </div>
                        <ChevronRight size={18} className="text-white/20 group-hover:translate-x-1 transition-transform" />
                      </button>
                    ))}
                    {busqueda && miembros.length === 0 && (
                      <div className="text-center py-12 opacity-30 italic text-sm">No se encontraron miembros activos</div>
                    )}
                  </div>
                </motion.div>
              )}

              {paso === 2 && (
                <motion.div key="p2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8 flex-1">
                  {miembroSel && (
                    <div className="mt-2 mb-2 p-4 rounded-3xl bg-brand-terciario/5 border border-brand-terciario/10 flex items-center gap-4">
                      <div className="w-11 h-11 shrink-0 rounded-xl bg-brand-terciario/20 flex items-center justify-center font-black italic text-brand-terciario">
                        {miembroSel.nombre?.[0] ?? miembroSel.perfiles?.nombre_completo?.[0] ?? '?'}
                      </div>
                      <div className="flex-1">
                        <p className="text-[9px] font-black uppercase tracking-widest text-brand-terciario/60">Miembro Seleccionado</p>
                        <p className="text-sm font-black uppercase text-white">{miembroSel.nombre ?? miembroSel.perfiles?.nombre_completo}</p>
                      </div>
                      {!miembroPreseleccionado && (
                        <button onClick={() => setPaso(1)} className="text-[10px] font-black uppercase tracking-widest text-white/30 hover:text-white transition-colors">Cambiar</button>
                      )}
                    </div>
                  )}

                  <div className="space-y-4">
                    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Seleccionar Portafolio</label>
                    <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                      {planes.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => setPlanSel(p)}
                          className={cn(
                            'w-full flex items-center justify-between p-5 rounded-3xl border transition-all text-left group',
                            planSel?.id === p.id
                              ? 'border-brand-terciario bg-brand-terciario/10'
                              : 'border-white/5 bg-white/[0.02] hover:border-white/20'
                          )}
                        >
                          <div>
                            <p className="text-sm font-black uppercase tracking-tight text-white">{p.nombre}</p>
                            <p className="text-[10px] font-bold text-white/30">{p.duracion_dias} DÍAS DE ACCESO</p>
                          </div>
                          <div className="text-right">
                            <p className={cn('text-lg font-black font-mono tracking-tighter italic', planSel?.id === p.id ? 'text-brand-terciario' : 'text-white/60')}>
                              {formatearMoneda(p.precio)}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button onClick={() => setPaso(1)} className="flex-1 h-16 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/40 hover:bg-white/5 transition-all">Atrás</button>
                    <button
                      disabled={!planSel}
                      onClick={() => setPaso(3)}
                      className="flex-[2] h-16 rounded-2xl bg-white text-black text-[11px] font-black uppercase tracking-[0.3em] hover:bg-brand-terciario transition-all disabled:opacity-30"
                    >
                      Configurar Pago
                    </button>
                  </div>
                </motion.div>
              )}

              {paso === 3 && planSel && (
                <motion.div key="p3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8 flex-1">
                  {/* Resumen Maestro */}
                  <div className="p-8 rounded-[32px] bg-white/[0.03] border border-white/10 space-y-4 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-5"><DollarSign size={80} /></div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-black uppercase tracking-widest text-white/40">Base Plan</span>
                      <span className="text-sm font-black text-white font-mono">{formatearMoneda(planSel.precio)}</span>
                    </div>

                    {!pagoPendiente && !membresiaMora && (
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-black uppercase tracking-widest text-white/40 flex items-center gap-2"><Tag size={12} className="text-brand-terciario" /> Descuento Aplicado</span>
                        <div className="flex items-center gap-3">
                          <input
                            type="number" min={0} max={100} value={descuento}
                            onChange={(e) => setDescuento(Math.min(100, Math.max(0, +e.target.value)))}
                            className="w-16 h-10 bg-black/40 border border-white/10 rounded-xl text-center text-xs font-black text-brand-terciario outline-none focus:border-brand-terciario/40"
                          />
                          <span className="text-xs font-black text-white/40">%</span>
                        </div>
                      </div>
                    )}

                    <div className="pt-6 border-t border-white/10 flex justify-between items-end">
                      <div>
                        <p className="text-[9px] font-black uppercase tracking-[0.4em] text-brand-terciario">Total a Liquidar</p>
                        <p className="text-4xl font-black italic tracking-tighter text-white font-mono">{formatearMoneda(montoFinal)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Métodos */}
                  <div className="space-y-3">
                    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Modalidad de Pago</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {METODOS.map((m) => (
                        <button
                          key={m.id}
                          onClick={() => setMetodo(m.id)}
                          className={cn(
                            'flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border transition-all group',
                            metodo === m.id
                              ? 'border-brand-terciario bg-brand-terciario/10 text-brand-terciario'
                              : 'border-white/5 bg-white/[0.02] text-white/40 hover:text-white hover:border-white/20'
                          )}
                        >
                          <m.icon size={20} className={cn('transition-transform', metodo === m.id && 'scale-110')} />
                          <span className="text-[8px] font-black uppercase tracking-widest">{m.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button onClick={() => setPaso(2)} className="flex-1 h-16 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/40 hover:bg-white/5 transition-all">Atrás</button>
                    <button
                      onClick={confirmar}
                      disabled={enviando}
                      className="flex-[2] h-16 rounded-2xl bg-brand-terciario text-black text-[11px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all shadow-[0_20px_40px_rgba(193,244,41,0.2)] disabled:opacity-50"
                    >
                      {enviando ? 'PROCESANDO...' : 'CONFIRMAR OPERACIÓN'}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
