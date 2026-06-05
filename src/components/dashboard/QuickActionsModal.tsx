'use client'

import { PremiumModal } from '@/components/shared/PremiumModal'
import { 
  Users, DollarSign, Calendar, ShoppingCart, 
  ArrowRight, Zap, Target, UserPlus, Calculator
} from 'lucide-react'
import { motion } from 'framer-motion'
import Link from 'next/link'

interface QuickActionsModalProps {
  abierto: boolean
  onCerrar: () => void
}

export function QuickActionsModal({ abierto, onCerrar }: QuickActionsModalProps) {
  const acciones = [
    { 
      titulo: 'Registrar Pago', 
      desc: 'Cobro de membresía o mensualidad', 
      icon: DollarSign, 
      color: '#C1F429', 
      href: '/pagos' 
    },
    { 
      titulo: 'Inscribir Miembro', 
      desc: 'Alta de nuevo usuario en el sistema', 
      icon: UserPlus, 
      color: '#00FFC2', 
      href: '/miembros' 
    },
    { 
      titulo: 'Programar Clase', 
      desc: 'Nueva sesión en el horario grupal', 
      icon: Calendar, 
      color: '#a855f7', 
      href: '/clases' 
    },
    { 
      titulo: 'Punto de Venta', 
      desc: 'Venta rápida de productos/stock', 
      icon: ShoppingCart, 
      color: '#3b82f6', 
      href: '/inventario' 
    }
  ]

  return (
    <PremiumModal 
      abierto={abierto} 
      onCerrar={onCerrar} 
      titulo="Nueva Operación"
      subtitulo="Selecciona una acción rápida para comenzar"
      ancho="md"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {acciones.map((acc, idx) => (
          <motion.div
            key={acc.titulo}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
          >
            <Link 
              href={acc.href}
              onClick={onCerrar}
              className="group relative block p-6 rounded-3xl bg-white/[0.03] border border-white/5 hover:border-white/20 hover:bg-white/[0.05] transition-all overflow-hidden"
            >
              <div 
                className="absolute top-0 right-0 w-32 h-32 blur-[60px] opacity-0 group-hover:opacity-20 transition-opacity pointer-events-none"
                style={{ backgroundColor: acc.color }}
              />
              
              <div className="flex items-center gap-5 mb-4">
                <div 
                  className="w-14 h-14 rounded-2xl flex items-center justify-center border transition-all group-hover:scale-110"
                  style={{ backgroundColor: `${acc.color}10`, borderColor: `${acc.color}20`, color: acc.color }}
                >
                  <acc.icon size={28} />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-black uppercase tracking-tight text-white group-hover:text-white transition-colors">
                    {acc.titulo}
                  </h3>
                  <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest mt-0.5">
                    {acc.desc}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center justify-end">
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/20 group-hover:text-white transition-all">
                  Comenzar <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="mt-10 p-6 rounded-3xl bg-[#C1F429]/5 border border-[#C1F429]/10 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#C1F429]/20 flex items-center justify-center text-[#C1F429]">
            <Zap size={20} />
          </div>
          <div>
            <p className="text-xs font-black text-white uppercase">Acceso Rápido Inteligente</p>
            <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest">Usa CMD + K para buscar cualquier comando</p>
          </div>
        </div>
        <button className="text-[10px] font-black text-[#C1F429] uppercase tracking-widest hover:underline">Configurar</button>
      </div>
    </PremiumModal>
  )
}
