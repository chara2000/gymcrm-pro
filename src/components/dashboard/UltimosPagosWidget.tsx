'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Clock, Wallet, ChevronRight, AlertCircle, CheckCircle2, Timer } from 'lucide-react'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { cn, formatearMoneda } from '@/lib/utils'
import Link from 'next/link'

export function UltimosPagosWidget() {
  const supabase = crearClienteSupabase()
  const [pagos, setPagos] = useState<any[]>([])
  const [cargando, setCargando] = useState(true)

  const cargarPagos = useCallback(async () => {
    setCargando(true)
    try {
      const { data, error } = await supabase
        .from('pagos')
        .select(`
          id,
          monto,
          estado,
          pagado_en,
          creado_en,
          miembro:miembros(
            perfiles:perfiles!miembros_perfil_id_fkey(nombre_completo)
          ),
          membresia:membresias(
            planes(nombre)
          )
        `)
        .order('creado_en', { ascending: false })
        .limit(5)

      if (error) throw error
      setPagos(data || [])
    } catch (err) {
      console.error('Error al cargar últimos pagos:', err)
    } finally {
      setCargando(false)
    }
  }, [supabase])

  useEffect(() => {
    cargarPagos()
  }, [cargarPagos])

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase()
  }

  return (
    <div className="p-8 rounded-[40px] bg-[#0A0A0A]/60 border border-white/5 backdrop-blur-xl overflow-hidden h-full flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-sm font-black uppercase tracking-[0.3em] text-white/30 flex items-center gap-3">
          <Wallet size={16} /> Últimos pagos
        </h3>
        <button 
          onClick={cargarPagos}
          className="text-[10px] font-black text-[#C1F429] uppercase tracking-widest hover:underline opacity-50"
        >
          Sincronizar
        </button>
      </div>

      <div className="space-y-5 flex-1">
        <AnimatePresence mode="popLayout">
          {cargando ? (
            Array(4).fill(0).map((_, i) => (
              <div key={i} className="h-16 rounded-2xl bg-white/5 animate-pulse" />
            ))
          ) : pagos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 opacity-20">
              <AlertCircle size={32} className="mb-2" />
              <p className="text-[10px] font-black uppercase tracking-widest text-center">No hay pagos<br/>registrados</p>
            </div>
          ) : pagos.map((p, idx) => {
            const nombre = p.miembro?.perfiles?.nombre_completo || 'Miembro Desconocido'
            const initials = getInitials(nombre)
            const plan = p.membresia?.planes?.nombre || 'Plan'
            const hora = new Date(p.creado_en).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
            const monto = formatearMoneda(p.monto)
            const esPendiente = p.estado === 'pendiente'

            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xs font-black text-[#C1F429] group-hover:bg-[#C1F429]/10 group-hover:border-[#C1F429]/30 transition-all shadow-[0_0_15px_rgba(0,0,0,0.5)]">
                    {initials}
                  </div>
                  <div>
                    <p className="text-xs font-black text-white uppercase tracking-tight leading-tight">
                      {nombre}
                    </p>
                    <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest mt-1">
                      {plan} <span className="opacity-40 font-black italic">· {hora}</span>
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-black text-white italic tracking-tighter mb-1">
                    {monto}
                  </p>
                  <div className="flex items-center justify-end gap-1.5">
                    {esPendiente ? (
                      <span className="flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-rose-500">
                        <Timer size={10} /> Pendiente
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-[#00FFC2]">
                        <CheckCircle2 size={10} /> Pagado
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      <div className="mt-8 pt-6 border-t border-white/5">
        <Link 
          href="/pagos"
          className="flex items-center justify-between w-full group/link"
        >
          <span className="text-[10px] font-black text-white/40 group-hover/link:text-[#C1F429] uppercase tracking-[0.2em] transition-colors">
            Ver todos los pagos
          </span>
          <div className="w-6 h-6 rounded-lg bg-white/5 flex items-center justify-center text-white/20 group-hover/link:bg-[#C1F429] group-hover/link:text-black transition-all">
            <ChevronRight size={14} />
          </div>
        </Link>
      </div>
    </div>
  )
}
