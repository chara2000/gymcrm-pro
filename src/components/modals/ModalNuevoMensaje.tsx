'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Send, Search, Users, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { crearClienteSupabase } from '@/lib/supabase/cliente'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/useAuthStore'
import { notificationService } from '@/modules/notifications/services/notificationService'

interface ModalNuevoMensajeProps {
  abierto: boolean
  onCerrar: () => void
  onEnviado?: () => void
}

export function ModalNuevoMensaje({ abierto, onCerrar, onEnviado }: ModalNuevoMensajeProps) {
  const { perfil } = useAuthStore()
  const gimnasio_id = perfil?.gimnasio_id
  const [destinatario, setDestinatario] = useState('')
  const [asunto, setAsunto] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [enviando, setEnviando] = useState(false)
  const queryClient = useQueryClient()

  const supabase = crearClienteSupabase()

  const manejarEnvio = async (e: React.FormEvent) => {
    e.preventDefault()
    setEnviando(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('No hay sesión activa')

      let q = supabase
        .from('perfiles')
        .select('id')
        .or(`nombre_completo.ilike.%${destinatario}%,email.ilike.%${destinatario}%`)
        .limit(1)
      if (gimnasio_id) q = q.eq('gimnasio_id', gimnasio_id)
      const { data: perfiles, error: errBusca } = await q

      const destinatarioId = perfiles && perfiles.length > 0 ? perfiles[0].id : user.id

      await notificationService.create({
        usuario_id: destinatarioId,
        titulo: asunto,
        cuerpo: mensaje,
        tipo: 'alerta',
      })
      
      toast.success('¡Comunicado enviado con éxito!')
      onEnviado?.()
      onCerrar()
      setDestinatario('')
      setAsunto('')
      setMensaje('')
      queryClient.invalidateQueries({ queryKey: ['notificaciones-page'] })
    } catch (error: any) {
      toast.error('Error al despachar el mensaje: ' + error.message)
    } finally {
      setEnviando(false)
    }
  }

  if (!abierto) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/90 backdrop-blur-md"
          onClick={onCerrar}
        />
        
        <motion.div 
          initial={{ scale: 0.9, opacity: 0, y: 30 }} 
          animate={{ scale: 1, opacity: 1, y: 0 }} 
          exit={{ scale: 0.9, opacity: 0, y: 30 }}
          className="relative w-full max-w-lg bg-[#0A0A0B] border border-white/10 p-10 rounded-[40px] shadow-[0_30px_60px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col"
        >
          {/* Decoración */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-primario/5 blur-[100px] -z-10" />

          <div className="flex justify-between items-center mb-10">
            <div className="space-y-1">
              <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white leading-none">
                Redactar <span className="text-brand-primario">Mensaje</span>
              </h2>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Comunicación Omnicanal — Zenith Outreach</p>
            </div>
            <button 
              onClick={onCerrar} 
              className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
            >
              <X size={20} className="group-hover:rotate-90 transition-transform" />
            </button>
          </div>

          <form onSubmit={manejarEnvio} className="space-y-8 flex-1">
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Destinatario</label>
                <div className="relative group">
                  <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                    <Users className="text-brand-primario" size={16} />
                  </div>
                  <input 
                    required type="text" 
                    className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none"
                    placeholder="BUSCAR MIEMBRO O EMAIL..."
                    value={destinatario}
                    onChange={e => setDestinatario(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Título del Comunicado</label>
                <div className="relative group">
                  <div className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                    <Mail className="text-brand-primario" size={16} />
                  </div>
                  <input 
                    required type="text" 
                    className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-16 text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none"
                    placeholder="ASUNTO DEL MENSAJE..."
                    value={asunto}
                    onChange={e => setAsunto(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Cuerpo del Mensaje</label>
                <textarea 
                  required
                  className="w-full bg-white/[0.03] border border-white/10 rounded-3xl p-6 min-h-[160px] text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none resize-none"
                  placeholder="ESCRIBE EL CONTENIDO DEL COMUNICADO AQUÍ..."
                  value={mensaje}
                  onChange={e => setMensaje(e.target.value)}
                />
              </div>
            </div>

            <div className="flex gap-4 pt-4">
              <button 
                type="button" 
                onClick={onCerrar}
                className="flex-1 h-16 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/40 hover:bg-white/5 transition-all"
              >
                Cancelar
              </button>
              <button 
                type="submit" 
                disabled={enviando}
                className="flex-[2] h-16 rounded-2xl bg-brand-primario text-black text-[11px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all shadow-[0_20px_40px_rgba(193,244,41,0.2)] disabled:opacity-50 flex items-center justify-center gap-3"
              >
                {enviando ? <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin" /> : <><Send size={18} /> Despachar Mensaje</>}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
