'use client'

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle, Trash2, X } from 'lucide-react'

interface ModalConfirmacionEliminarProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => Promise<void> | void
  titulo: string
  subtitulo?: string
  mensaje: string
  consejos?: string[]
  botonConfirmarText?: string
}

export function ModalConfirmacionEliminar({
  isOpen,
  onClose,
  onConfirm,
  titulo,
  subtitulo = 'Acción Crítica Irreversible',
  mensaje,
  consejos = [],
  botonConfirmarText = 'Confirmar Eliminación'
}: ModalConfirmacionEliminarProps) {
  const [procesando, setProcesando] = React.useState(false)

  const handleConfirmar = async () => {
    try {
      setProcesando(true)
      await onConfirm()
      onClose()
    } catch (error) {
      console.error('Error al ejecutar confirmación:', error)
    } finally {
      setProcesando(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/95 backdrop-blur-xl"
            onClick={!procesando ? onClose : undefined}
          />
          
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 30 }} 
            animate={{ scale: 1, opacity: 1, y: 0 }} 
            exit={{ scale: 0.9, opacity: 0, y: 30 }}
            className="relative w-full max-w-lg bg-[#0A0A0B] border border-red-500/20 p-10 rounded-[40px] shadow-[0_30px_60px_rgba(239,68,68,0.15)] overflow-hidden"
          >
            {/* Decoración Peligro */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-red-500/5 blur-[100px] -z-10" />

            <button 
              onClick={onClose} 
              disabled={procesando}
              className="absolute top-6 right-6 w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group disabled:opacity-50"
            >
              <X size={16} className="group-hover:rotate-90 transition-transform text-white" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 rounded-3xl bg-red-500/10 flex items-center justify-center mb-8 border border-red-500/20 shadow-[0_0_40px_rgba(239,68,68,0.2)]">
                <AlertTriangle size={36} className="text-red-500 animate-pulse" />
              </div>
              
              <div className="space-y-2 mb-8">
                <h3 className="text-3xl font-black italic uppercase tracking-tighter text-white">
                  {titulo}
                </h3>
                <p className="text-[10px] font-black uppercase tracking-[0.4em] text-red-500/40">
                  {subtitulo}
                </p>
              </div>
              
              <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/5 mb-10 w-full text-center">
                <p className="text-sm text-white/80 leading-relaxed">
                  {mensaje}
                </p>
                {consejos.length > 0 && (
                  <div className="bg-brand-primario/5 border border-brand-primario/20 rounded-xl p-4 text-[11px] font-medium text-brand-primario/80 text-left mt-4 space-y-2">
                    {consejos.map((consejo, index) => (
                      <p key={index}>
                        <strong className="text-brand-primario">✓ </strong> 
                        {consejo}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-4 w-full">
                <button 
                  onClick={onClose}
                  disabled={procesando}
                  className="flex-1 h-16 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/45 hover:bg-white/5 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleConfirmar}
                  disabled={procesando}
                  className="flex-[2] h-16 rounded-2xl bg-red-500 text-white text-[11px] font-black uppercase tracking-[0.3em] hover:bg-red-600 transition-all shadow-[0_20px_40px_rgba(239,68,68,0.3)] disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {procesando ? (
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      Procesando...
                    </span>
                  ) : (
                    <>
                      <Trash2 size={18} /> {botonConfirmarText}
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
