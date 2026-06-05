'use client'

import { motion } from 'framer-motion'
import { LucideIcon, Plus } from 'lucide-react'
import Link from 'next/link'

interface EmptyStateProps {
  titulo: string
  descripcion: string
  Icono: LucideIcon
  href?: string
  textoBoton?: string
  onClick?: () => void
}

export function EmptyState({
  titulo,
  descripcion,
  Icono,
  href,
  textoBoton,
  onClick
}: EmptyStateProps) {
  return (
    <motion.div 
      className="flex flex-col items-center justify-center py-20 px-6 text-center border-2 border-dashed rounded-3xl"
      style={{ borderColor: 'var(--borde-default)', background: 'var(--bg-sutil)' }}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <div 
        className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
        style={{ background: 'var(--bg-elevado)', border: '1px solid var(--borde-default)' }}
      >
        <Icono size={40} style={{ color: 'var(--texto-terciario)' }} />
      </div>
      
      <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--texto-primario)' }}>
        {titulo}
      </h3>
      <p className="text-sm max-w-xs mb-8" style={{ color: 'var(--texto-secundario)' }}>
        {descripcion}
      </p>

      {href ? (
        <Link href={href} className="btn-primario">
          <Plus size={18} />
          {textoBoton}
        </Link>
      ) : onClick ? (
        <button onClick={onClick} className="btn-primario">
          <Plus size={18} />
          {textoBoton}
        </button>
      ) : null}
    </motion.div>
  )
}
