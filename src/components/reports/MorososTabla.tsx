'use client';

import Link from 'next/link';
import { UserX } from 'lucide-react';
import { formatearMoneda } from '@/lib/utils';
import type { MorosoRow } from '@/modules/reports/services/reportsService';

const FILAS_VISIBLES = 10;
const ALTURA_FILA_PX = 64;
const MAX_SCROLL_PX = FILAS_VISIBLES * ALTURA_FILA_PX;

type Props = {
  morosos: MorosoRow[];
  cargando?: boolean;
};

export function MorososTabla({ morosos, cargando }: Props) {
  return (
    <div className="rounded-[28px] overflow-hidden border border-white/[0.06] bg-white/[0.02]">
      <div
        className="h-1 w-full bg-gradient-to-r from-peligro/30 via-peligro to-peligro/30"
        aria-hidden
      />
      <div className="flex items-center gap-3 px-5 py-3 border-b border-white/[0.06] text-peligro">
        <UserX size={18} />
        <p className="text-[10px] font-black uppercase tracking-widest">Usuarios en mora</p>
      </div>
      <div
        className="overflow-auto scrollbar-thin scrollbar-thumb-peligro/40"
        style={{ maxHeight: MAX_SCROLL_PX }}
      >
        <table className="w-full table-fixed text-left min-w-[640px]">
          <colgroup>
            <col style={{ width: '32%' }} />
            <col style={{ width: '18%' }} />
            <col style={{ width: '14%' }} />
            <col style={{ width: '16%' }} />
            <col style={{ width: '20%' }} />
          </colgroup>
          <thead className="sticky top-0 z-10 bg-[#0c0c0d]/95">
            <tr className="border-b border-white/5">
              <th className="py-3 px-4 text-[9px] font-black uppercase opacity-30">Miembro</th>
              <th className="py-3 px-4 text-[9px] font-black uppercase opacity-30">Deuda</th>
              <th className="py-3 px-4 text-[9px] font-black uppercase opacity-30">Días</th>
              <th className="py-3 px-4 text-[9px] font-black uppercase opacity-30">Estado</th>
              <th className="py-3 px-4 text-[9px] font-black uppercase opacity-30 text-right">
                Acción
              </th>
            </tr>
          </thead>
          <tbody>
            {cargando
              ? Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={5} className="h-16 animate-pulse bg-white/[0.02]" />
                  </tr>
                ))
              : morosos.length === 0
                ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-[10px] font-black uppercase text-white/30">
                        Sin morosos registrados
                      </td>
                    </tr>
                  )
                : morosos.map((m) => (
                    <tr
                      key={m.id}
                      className="border-b border-white/5 hover:bg-white/5 transition-colors"
                      style={{ height: ALTURA_FILA_PX }}
                    >
                      <td className="px-4 py-3">
                        <p className="text-xs font-bold uppercase truncate">{m.nombre}</p>
                        <p className="text-[9px] opacity-30 font-mono">{m.codigo}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-black italic">
                        {formatearMoneda(m.deuda)}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold text-peligro">{m.dias} días</td>
                      <td className="px-4 py-3">
                        <span className="badge bg-peligro/10 text-peligro border-peligro/20 text-[8px]">
                          {m.estado}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={
                            m.pago_id
                              ? `/pagos?cobrar=${m.pago_id}`
                              : m.membresia_id
                                ? `/pagos?cobrarMembresia=${m.membresia_id}`
                                : `/pagos?cobrarMiembro=${m.miembro_id}`
                          }
                          className="inline-block px-4 py-2 rounded-lg bg-brand-primario text-black text-[9px] font-black uppercase tracking-widest hover:scale-105 transition-all"
                        >
                          Cobrar
                        </Link>
                      </td>
                    </tr>
                  ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
