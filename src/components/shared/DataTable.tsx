'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Search, Filter, Download, MoreHorizontal, ChevronLeft, ChevronRight } from 'lucide-react';

interface Column<T> {
  header: string;
  accessor: keyof T | ((item: T) => React.ReactNode);
  className?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  onRowClick?: (item: T) => void;
  title?: string;
  actions?: React.ReactNode;
  searchPlaceholder?: string;
}

export function DataTable<T>({ 
  data, 
  columns, 
  loading, 
  onRowClick, 
  title, 
  actions,
  searchPlaceholder = "Buscar..."
}: DataTableProps<T>) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        {title && (
          <h3 className="text-xl font-black italic uppercase tracking-tighter">{title}</h3>
        )}
        
        <div className="flex flex-1 max-w-xl gap-4">
          <div className="relative flex-1 group">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-brand-primario transition-colors" size={18} />
            <input 
              type="text" 
              placeholder={searchPlaceholder}
              className="w-full h-14 bg-white/5 border border-white/5 rounded-2xl pl-14 pr-6 text-sm font-bold outline-none focus:border-brand-primario/30 focus:bg-white/[0.07] transition-all"
            />
          </div>
          <button className="p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-white/10 transition-all">
            <Filter size={18} className="opacity-40" />
          </button>
        </div>

        <div className="flex gap-3">
          {actions}
          <button className="p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-white/10 transition-all">
            <Download size={18} className="opacity-40" />
          </button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-[32px] border border-white/5 bg-white/[0.02] backdrop-blur-xl shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.02]">
                {columns.map((col, idx) => (
                  <th 
                    key={idx} 
                    className={cn(
                      "px-8 py-6 text-left text-[10px] font-black uppercase tracking-[0.2em] text-white/30",
                      col.className
                    )}
                  >
                    {col.header}
                  </th>
                ))}
                <th className="px-8 py-6"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.03]">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {columns.map((_, j) => (
                      <td key={j} className="px-8 py-6">
                        <div className="h-4 bg-white/5 rounded-lg w-full" />
                      </td>
                    ))}
                    <td className="px-8 py-6"><div className="h-4 bg-white/5 rounded-lg w-8" /></td>
                  </tr>
                ))
              ) : data.length > 0 ? (
                data.map((item, idx) => (
                  <motion.tr 
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    onClick={() => onRowClick?.(item)}
                    className={cn(
                      "hover:bg-white/[0.04] transition-all cursor-pointer group relative"
                    )}
                  >
                    {columns.map((col, cIdx) => (
                      <td key={cIdx} className={cn("px-8 py-6 text-sm font-bold", col.className)}>
                        {typeof col.accessor === 'function' 
                          ? col.accessor(item) 
                          : (item[col.accessor] as React.ReactNode)}
                      </td>
                    ))}
                    <td className="px-8 py-6 text-right">
                      <button className="p-2 rounded-xl hover:bg-white/10 opacity-0 group-hover:opacity-100 transition-all">
                        <MoreHorizontal size={18} className="opacity-40" />
                      </button>
                    </td>
                  </motion.tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length + 1} className="px-8 py-20 text-center">
                    <p className="text-sm font-bold opacity-20 uppercase tracking-widest">No se encontraron registros</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Footer */}
        <div className="px-8 py-6 border-t border-white/5 bg-white/[0.01] flex items-center justify-between">
          <p className="text-[10px] font-black uppercase opacity-20 tracking-widest">
            Mostrando <span className="text-white/60">{data.length}</span> resultados
          </p>
          <div className="flex gap-2">
            <button className="p-2 rounded-xl bg-white/5 border border-white/5 opacity-50 cursor-not-allowed">
              <ChevronLeft size={16} />
            </button>
            <button className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
