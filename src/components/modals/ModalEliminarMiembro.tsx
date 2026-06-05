import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle, Trash2, X } from 'lucide-react'
import { MiembroCompleto } from '@/lib/tipos'
import GlassCard from '@/components/shared/GlassCard'
import { toast } from 'sonner'
import { memberService } from '@/modules/memberships/services/memberService'

interface ModalEliminarMiembroProps {
  isOpen: boolean
  onClose: () => void
  miembro: MiembroCompleto | null
  onSuccess: () => void
}

export function ModalEliminarMiembro({ isOpen, onClose, miembro, onSuccess }: ModalEliminarMiembroProps) {
  const [eliminando, setEliminando] = React.useState(false)

  if (!miembro) return null

  const handleEliminar = async () => {
    try {
      setEliminando(true)
      await memberService.delete(miembro.id)
      toast.success('Miembro purgado exitosamente')
      onSuccess()
      onClose()
    } catch (error: any) {
      console.error('Error al eliminar miembro:', error)
      toast.error('Fallo en la purga: ' + (error?.message || ''))
    } finally {
      setEliminando(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/95 backdrop-blur-xl"
            onClick={!eliminando ? onClose : undefined}
          />
          
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 30 }} 
            animate={{ scale: 1, opacity: 1, y: 0 }} 
            exit={{ scale: 0.9, opacity: 0, y: 30 }}
            className="relative w-full max-w-lg bg-[#0A0A0B] border border-red-500/20 p-10 rounded-[40px] shadow-[0_30px_60px_rgba(239,68,68,0.15)] overflow-hidden"
          >
            {/* Decoración Peligro */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-red-500/5 blur-[100px] -z-10" />

            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 rounded-3xl bg-red-500/10 flex items-center justify-center mb-8 border border-red-500/20 shadow-[0_0_40px_rgba(239,68,68,0.2)]">
                <AlertTriangle size={36} className="text-red-500 animate-pulse" />
              </div>
              
              <div className="space-y-2 mb-8">
                <h3 className="text-3xl font-black italic uppercase tracking-tighter text-white">
                  Purgar <span className="text-red-500">Registro</span>
                </h3>
                <p className="text-[10px] font-black uppercase tracking-[0.4em] text-red-500/40">Acción Crítica Irreversible</p>
              </div>
              
              <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/5 mb-10 w-full text-center">
                <p className="text-sm text-white/80 leading-relaxed mb-4">
                  Estás a punto de eliminar a <span className="font-black text-white italic">{miembro.nombre_completo}</span> del sistema.
                </p>
                <div className="bg-brand-primario/5 border border-brand-primario/20 rounded-xl p-4 text-[11px] font-medium text-brand-primario/80 text-left">
                  <p className="mb-2"><strong className="text-brand-primario">✓ Historial protegido:</strong> Sus pagos, facturas y asistencias se mantendrán intactos para no alterar la contabilidad ni las estadísticas del gimnasio.</p>
                  <p><strong className="text-brand-primario">✓ Acción segura:</strong> El usuario ya no aparecerá en el directorio ni podrá acceder a las instalaciones.</p>
                </div>
              </div>

              <div className="flex gap-4 w-full">
                <button 
                  onClick={onClose}
                  disabled={eliminando}
                  className="flex-1 h-16 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/40 hover:bg-white/5 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleEliminar}
                  disabled={eliminando}
                  className="flex-[2] h-16 rounded-2xl bg-red-500 text-white text-[11px] font-black uppercase tracking-[0.3em] hover:bg-red-600 transition-all shadow-[0_20px_40px_rgba(239,68,68,0.3)] disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {eliminando ? (
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      Purgando...
                    </span>
                  ) : (
                    <>
                      <Trash2 size={18} /> Confirmar Purga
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
