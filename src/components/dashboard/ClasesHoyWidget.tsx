'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Clock, Users, QrCode, Zap, AlertCircle } from 'lucide-react'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { useAuthStore } from '@/store/useAuthStore'

export function ClasesHoyWidget() {
  const supabase = crearClienteSupabase()
  const gimnasioId = useAuthStore((s) => s.perfil?.gimnasio_id)
  const [sesiones, setSesiones] = useState<any[]>([])
  const [cargando, setCargando] = useState(true)

  const cargarClases = useCallback(async () => {
    if (!gimnasioId) return
    const localNow = new Date(Date.now() - 5 * 60 * 60 * 1000)
    const hoy = localNow.toISOString().split('T')[0]
    setCargando(true)
    try {
      let query = supabase
        .from('sesiones_clase')
        .select(`
          *,
          horario:horarios_clase!inner (
            *,
            tipo:tipos_clase (*)
          )
        `)
        .eq('fecha', hoy)
        .eq('gimnasio_id', gimnasioId)
        .order('horario(hora_inicio)', { ascending: true })

      const { data, error } = await query

      if (error) throw error
      setSesiones(data || [])
    } catch (err) {
      console.error('Error al cargar clases de hoy:', err)
    } finally {
      setCargando(false)
    }
  }, [supabase, gimnasioId])

  useEffect(() => {
    cargarClases()
  }, [cargarClases])

  return (
    <div className="p-8 rounded-[40px] bg-[#0A0A0A]/60 border border-white/5 backdrop-blur-xl overflow-hidden h-full flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <Link href="/clases" className="flex items-center gap-3 group cursor-pointer">
          <div className="w-10 h-10 rounded-xl bg-[#C1F429]/10 flex items-center justify-center border border-[#C1F429]/20 group-hover:scale-110 transition-transform">
            <Zap size={18} className="text-[#C1F429]" />
          </div>
          <div>
            <h3 className="text-sm font-black uppercase tracking-[0.3em] text-white/30 group-hover:text-white transition-colors">
              Clases de hoy <span className="text-[#C1F429]">({sesiones.length})</span>
            </h3>
          </div>
        </Link>
        <button 
          onClick={cargarClases}
          className="text-[10px] font-black text-[#C1F429] uppercase tracking-widest hover:underline opacity-50 hover:opacity-100 transition-opacity"
        >
          Sincronizar
        </button>
      </div>

      <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar flex-1">
        <AnimatePresence mode="popLayout">
          {cargando ? (
            Array(4).fill(0).map((_, i) => (
              <div key={i} className="h-20 rounded-2xl bg-white/5 animate-pulse" />
            ))
          ) : sesiones.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 opacity-20">
              <AlertCircle size={32} className="mb-2" />
              <p className="text-[10px] font-black uppercase tracking-widest text-center">No hay sesiones<br/>programadas para hoy</p>
            </div>
          ) : sesiones.map((sesion, idx) => {
            const color = sesion.horario?.tipo?.color || '#C1F429'
            const ocupacionPct = ((sesion.asistentes_count || 0) / (sesion.horario?.capacidad_maxima || 1)) * 100

            return (
              <motion.div
                key={sesion.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="relative"
              >
                <Link href="/clases" className="group relative flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-white/10 hover:bg-white/[0.04] transition-all cursor-pointer">
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full transition-all group-hover:h-12" style={{ background: color }} />
                  
                  <div className="flex items-center gap-4 pl-2">
                    <div className="text-center">
                      <p className="text-xs font-black text-white italic tracking-tighter">
                        {sesion.horario?.hora_inicio?.slice(0, 5) || '--:--'} - {sesion.horario?.hora_fin?.slice(0, 5) || '--:--'}
                      </p>
                    </div>
                    
                    <div>
                      <p className="text-xs font-black text-white uppercase tracking-tight group-hover:text-[#C1F429] transition-colors">
                        {sesion.horario?.tipo?.nombre || 'Clase'}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        <div className="flex items-center gap-1.5 opacity-30 group-hover:opacity-60 transition-opacity">
                          <Users size={10} />
                          <span className="text-[10px] font-bold font-mono">
                            {sesion.asistentes_count || 0}/{sesion.horario?.capacidad_maxima || 0}
                          </span>
                        </div>
                        <div className="w-12 h-1 bg-white/5 rounded-full overflow-hidden">
                          <div 
                            className="h-full transition-all duration-1000" 
                            style={{ width: `${ocupacionPct}%`, background: color }} 
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <button 
                    className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/20 hover:text-[#C1F429] hover:bg-[#C1F429]/10 border border-transparent hover:border-[#C1F429]/20 transition-all group/btn"
                    title="Generar QR de asistencia"
                    onClick={(e) => e.preventDefault()}
                  >
                    <QrCode size={18} className="group-hover/btn:scale-110 transition-transform" />
                  </button>
                </Link>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}
