'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Search, Users, Calendar, DollarSign, Settings, 
  X, Zap, Activity, MessageSquare, Target,
  ChevronRight, Command
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'

interface CommandPaletteProps {
  abierto: boolean
  onCerrar: () => void
}

export function CommandPalette({ abierto, onCerrar }: CommandPaletteProps) {
  const [busqueda, setBusqueda] = useState('')
  const router = useRouter()

  const comandos = [
    { id: '1', nombre: 'Ir a Miembros', desc: 'Gestionar base de datos de usuarios', icon: Users, href: '/miembros', cat: 'Navegación' },
    { id: '2', nombre: 'Ver Inventario', desc: 'Control de stock y productos', icon: Activity, href: '/inventario', cat: 'Navegación' },
    { id: '3', nombre: 'Configuración HQ', desc: 'Ajustes globales del gimnasio', icon: Settings, href: '/configuracion', cat: 'Navegación' },
    { id: '4', nombre: 'Reportes Financieros', desc: 'Análisis de ingresos y gastos', icon: DollarSign, href: '/finanzas', cat: 'Análisis' },
    { id: '5', nombre: 'Calendario de Clases', desc: 'Programación semanal', icon: Calendar, href: '/clases', cat: 'Navegación' },
    { id: '6', nombre: 'Lead Center', desc: 'Gestión de prospectos CRM', icon: Target, href: '/leads', cat: 'Análisis' },
    { id: '7', nombre: 'Comunicaciones', desc: 'Envío masivo de mensajes', icon: MessageSquare, href: '/comunicaciones', cat: 'Operación' },
  ]

  const filtrados = comandos.filter(c => 
    c.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    c.desc.toLowerCase().includes(busqueda.toLowerCase())
  )

  const ejecutar = (href: string) => {
    router.push(href)
    onCerrar()
  }

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        if (abierto) onCerrar()
        else onCerrar() // This is handled by parent, but for safety
      }
      if (e.key === 'Escape') onCerrar()
    }
    document.addEventListener('keydown', down)
    return () => document.removeEventListener('keydown', down)
  }, [abierto, onCerrar])

  if (!abierto) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[150] flex items-start justify-center pt-[15vh] p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onCerrar}
          className="absolute inset-0 bg-black/90 backdrop-blur-xl"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -20 }}
          className="relative w-full max-w-2xl bg-zinc-900/50 border border-white/10 rounded-[32px] overflow-hidden backdrop-blur-3xl shadow-[0_0_100px_rgba(0,0,0,0.8)]"
        >
          <div className="flex items-center gap-4 p-6 border-bottom border-white/5 bg-white/[0.02]">
            <Search className="text-[#C1F429] opacity-50" size={24} />
            <input
              autoFocus
              placeholder="Escribe un comando o busca un módulo..."
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              className="flex-1 bg-transparent border-none outline-none text-xl font-black italic uppercase tracking-tighter text-white placeholder:text-white/10"
            />
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black text-white/40 uppercase tracking-widest">
              ESC
            </div>
          </div>

          <div className="max-h-[450px] overflow-y-auto p-4 custom-scrollbar">
            {filtrados.length === 0 ? (
              <div className="py-20 text-center opacity-20">
                <Search size={48} className="mx-auto mb-4" />
                <p className="text-sm font-black uppercase tracking-widest">No se encontraron resultados</p>
              </div>
            ) : (
              <div className="space-y-6">
                {['Navegación', 'Análisis', 'Operación'].map(cat => {
                  const items = filtrados.filter(f => f.cat === cat)
                  if (items.length === 0) return null
                  return (
                    <div key={cat}>
                      <h4 className="px-4 text-[10px] font-black uppercase tracking-[0.3em] text-[#C1F429]/40 mb-3">{cat}</h4>
                      <div className="space-y-1">
                        {items.map(cmd => (
                          <button
                            key={cmd.id}
                            onClick={() => ejecutar(cmd.href)}
                            className="w-full flex items-center justify-between p-4 rounded-2xl hover:bg-white/5 border border-transparent hover:border-white/5 transition-all group text-left"
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/20 group-hover:text-[#C1F429] group-hover:bg-[#C1F429]/10 transition-all border border-transparent group-hover:border-[#C1F429]/20">
                                <cmd.icon size={20} />
                              </div>
                              <div>
                                <p className="text-sm font-black uppercase tracking-tight text-white/80 group-hover:text-white transition-colors">{cmd.nombre}</p>
                                <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest mt-0.5">{cmd.desc}</p>
                              </div>
                            </div>
                            <ChevronRight size={18} className="text-white/10 group-hover:text-[#C1F429] transition-all group-hover:translate-x-1" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="p-4 bg-black/40 border-t border-white/5 flex items-center justify-between text-[9px] font-black uppercase tracking-[0.2em] text-white/20">
            <div className="flex gap-4">
              <span className="flex items-center gap-1.5"><ChevronRight size={10} /> Navegar</span>
              <span className="flex items-center gap-1.5"><Command size={10} /> + K Paleta</span>
            </div>
            <span>Zenith OS v1.2</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
