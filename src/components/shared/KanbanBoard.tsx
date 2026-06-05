'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { LucideIcon, MoreVertical, Phone, MessageSquare, Mail, Calendar, ArrowUpRight, Plus, Pencil } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface KanbanColumn {
  id: string
  label: string
  icon: LucideIcon
  color: string
}

export interface KanbanItem {
  id: string
  title: string
  subtitle: string
  status: string
  priority: 'baja' | 'media' | 'alta'
  fecha: string
  monto?: number
}

interface KanbanBoardProps {
  columns: KanbanColumn[]
  items: KanbanItem[]
  onMoveItem?: (id: string, newStatus: string) => void
  onItemClick?: (id: string) => void
  onEditItem?: (id: string) => void
}

export function KanbanBoard({
  columns,
  items,
  onMoveItem,
  onItemClick,
  onEditItem
}: KanbanBoardProps) {
  return (
    <div className="flex gap-8 overflow-x-auto pb-12 no-scrollbar px-2">
      {columns.map((col, idx) => (
        <motion.div 
          key={col.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: idx * 0.1 }}
          className="flex flex-col gap-8 flex-shrink-0 w-[340px]"
        >
          {/* Header de Columna Zenith */}
          <div className="flex items-center justify-between px-4">
            <div className="flex items-center gap-4">
              <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center border", 
                col.id === 'convertido' ? "bg-exito/10 border-exito/20 text-exito shadow-[0_0_20px_rgba(34,197,94,0.2)]" :
                col.id === 'perdido' ? "bg-peligro/10 border-peligro/20 text-peligro shadow-[0_0_20px_rgba(239,68,68,0.2)]" :
                "bg-white/5 border-white/10 text-white/40"
              )}>
                <col.icon size={20} />
              </div>
              <div>
                <span className="text-[11px] font-black uppercase tracking-[0.3em] text-white">
                  {col.label}
                </span>
                <p className="text-[9px] font-bold text-white/20 uppercase tracking-widest mt-0.5">
                  Phase {idx + 1}
                </p>
              </div>
            </div>
            <div className="px-3 py-1 rounded-full bg-white/5 border border-white/5 text-[10px] font-mono font-bold text-white/30">
              {items.filter(i => i.status === col.id).length}
            </div>
          </div>

          {/* Área de Dropeo / Lista Premium */}
          <div className="flex-1 space-y-5 p-4 rounded-[40px] bg-white/[0.01] border border-white/[0.03] min-h-[700px] backdrop-blur-sm shadow-inner">
            <AnimatePresence mode="popLayout">
              {items.filter(i => i.status === col.id).map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  whileHover={{ y: -5, scale: 1.02 }}
                  onClick={() => onItemClick?.(item.id)}
                  className="group relative p-6 rounded-[32px] bg-[#0A0A0B] border border-white/5 hover:border-brand-primario/30 transition-all cursor-pointer shadow-[0_20px_40px_rgba(0,0,0,0.4)]"
                >
                  {/* Priority Accent */}
                  <div className={cn(
                    "absolute top-6 right-6 flex items-center gap-3"
                  )}>
                    <div className={cn(
                      "w-2 h-2 rounded-full",
                      item.priority === 'alta' ? "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]" : 
                      item.priority === 'media' ? "bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]" : 
                      "bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                    )} />
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditItem?.(item.id);
                      }}
                      className="p-2 rounded-lg bg-white/5 opacity-0 group-hover:opacity-100 transition-all hover:bg-brand-primario hover:text-black"
                    >
                       <Pencil size={12} />
                    </button>
                  </div>

                  <div className="flex flex-col gap-4">
                    <div className="space-y-1">
                      <h4 className="text-base font-black text-white uppercase tracking-tight group-hover:text-brand-primario transition-colors">
                        {item.title}
                      </h4>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-white/20 uppercase tracking-widest truncate max-w-[200px]">
                          {item.subtitle}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-4">
                       <div className="flex gap-2">
                          <a 
                            href={`tel:${item.subtitle}`}
                            onClick={(e) => e.stopPropagation()}
                            className="w-10 h-10 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center hover:bg-info hover:text-white transition-all group/btn"
                          >
                             <Phone size={14} className="group-hover/btn:scale-110 transition-transform" />
                          </a>
                          <a 
                            href={`https://wa.me/${item.subtitle?.replace(/\s/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="w-10 h-10 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center hover:bg-exito hover:text-white transition-all group/btn"
                          >
                             <MessageSquare size={14} className="group-hover/btn:scale-110 transition-transform" />
                          </a>
                       </div>
                       
                       <div className="text-right">
                          <div className="flex items-center gap-1 text-white/20 mb-1">
                             <Calendar size={10} />
                             <span className="text-[9px] font-mono font-bold uppercase">{item.fecha}</span>
                          </div>
                          {item.monto && (
                             <p className="text-[11px] font-black text-brand-primario tracking-tighter">
                               ${item.monto.toLocaleString()}
                             </p>
                          )}
                       </div>
                    </div>
                  </div>

                  {/* Hover Effects */}
                  <div className="absolute inset-0 bg-gradient-to-br from-brand-primario/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-[32px] pointer-events-none" />
                </motion.div>
              ))}
            </AnimatePresence>
            
            {items.filter(i => i.status === col.id).length === 0 && (
              <div className="h-full flex flex-col items-center justify-center opacity-10 py-20">
                 <div className="w-16 h-16 rounded-full border-2 border-dashed border-white flex items-center justify-center mb-4">
                    <Plus size={24} />
                 </div>
                 <p className="text-[10px] font-black uppercase tracking-widest text-center">Sin Prospectos</p>
              </div>
            )}
          </div>
        </motion.div>
      ))}
    </div>
  )
}

