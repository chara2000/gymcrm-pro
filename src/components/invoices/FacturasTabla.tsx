'use client';

import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  FileText,
  Download,
  ExternalLink,
  Eye,
  CreditCard,
  Search,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { cn, formatearMoneda } from '@/lib/utils';
import type { Invoice } from '@/modules/invoices/types';

const FILAS_VISIBLES = 10;
const ALTURA_FILA_PX = 56;
const MAX_SCROLL_PX = FILAS_VISIBLES * ALTURA_FILA_PX;
const MIN_ANCHO_TABLA = 960;

const COLGROUP = (
  <colgroup>
    <col style={{ width: '17%' }} />
    <col style={{ width: '26%' }} />
    <col style={{ width: '11%' }} />
    <col style={{ width: '11%' }} />
    <col style={{ width: '11%' }} />
    <col style={{ width: '12%' }} />
    <col style={{ width: '12%' }} />
  </colgroup>
);

const TH =
  'px-4 py-3.5 text-[9px] font-black uppercase tracking-widest text-info/70 align-middle whitespace-nowrap';

const ESTADOS_FILTRO = [
  { id: 'todos', label: 'Todos' },
  { id: 'emitida', label: 'Emitidas' },
  { id: 'anulada', label: 'Anuladas' },
] as const;

export type FiltroEstadoFactura = (typeof ESTADOS_FILTRO)[number]['id'];

type Props = {
  facturas: Invoice[];
  cargando: boolean;
  onVer: (f: Invoice) => void;
  onDescargar: (f: Invoice) => void;
  busqueda: string;
  onBusqueda: (v: string) => void;
  estadoFiltro: FiltroEstadoFactura;
  onEstadoFiltro: (e: FiltroEstadoFactura) => void;
  onActualizar: () => void;
  onFiltrosAvanzados?: () => void;
  filtrosActivos?: number;
  totalFiltrado?: number;
};

export function FacturasTabla({
  facturas,
  cargando,
  onVer,
  onDescargar,
  busqueda,
  onBusqueda,
  estadoFiltro,
  onEstadoFiltro,
  onActualizar,
  onFiltrosAvanzados,
  filtrosActivos = 0,
  totalFiltrado,
}: Props) {
  const total = totalFiltrado ?? facturas.length;
  const hayMas = facturas.length > FILAS_VISIBLES;

  return (
    <div className="rounded-[28px] overflow-hidden border border-white/[0.06] bg-white/[0.02] backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.35)]">
      <div
        className="h-1 w-full bg-gradient-to-r from-info/30 via-info to-info/30 shadow-[0_0_24px_rgba(0,209,255,0.25)]"
        aria-hidden
      />

      {/* Búsqueda y filtros rápidos */}
      <div className="relative px-5 pt-5 pb-4 border-b border-white/[0.06] bg-gradient-to-b from-white/[0.04] to-transparent">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,209,255,0.06),transparent_55%)] pointer-events-none" />

        <div className="relative space-y-4">
          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-info/50 pointer-events-none"
              size={18}
            />
            <input
              value={busqueda}
              onChange={(e) => onBusqueda(e.target.value)}
              placeholder="Buscar por número, cliente o documento..."
              className="w-full h-12 pl-12 pr-4 rounded-2xl bg-black/40 border border-white/[0.08] text-white text-xs font-bold tracking-wide placeholder:text-white/25 placeholder:uppercase focus:border-info/50 focus:outline-none focus:ring-1 focus:ring-info/20 transition-all"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-black/30 border border-white/[0.06] w-full sm:w-auto overflow-x-auto scrollbar-none">
              {ESTADOS_FILTRO.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => onEstadoFiltro(e.id)}
                  className={cn(
                    'px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap shrink-0 border',
                    estadoFiltro === e.id
                      ? 'bg-info/25 text-info border-info/50 shadow-[0_0_16px_rgba(0,209,255,0.15)]'
                      : 'border-transparent text-white/40 hover:text-white hover:bg-white/5'
                  )}
                >
                  {e.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
              {onFiltrosAvanzados && (
                <button
                  type="button"
                  onClick={onFiltrosAvanzados}
                  className="h-11 flex-1 sm:flex-none px-5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-info/10 hover:border-info/30 text-[10px] font-black uppercase tracking-widest text-white/70 hover:text-info flex items-center justify-center gap-2 transition-all"
                >
                  <SlidersHorizontal size={15} className="text-info/80" />
                  Filtros
                  {filtrosActivos > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-md bg-info text-white text-[8px] font-black flex items-center justify-center">
                      {filtrosActivos}
                    </span>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={onActualizar}
                disabled={cargando}
                className="h-11 flex-1 sm:flex-none px-5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-info/10 hover:border-info/30 text-[10px] font-black uppercase tracking-widest text-white/60 hover:text-info flex items-center justify-center gap-2 transition-all disabled:opacity-40"
              >
                <RefreshCw size={15} className={cargando ? 'animate-spin' : ''} />
                Actualizar
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Cabecera de tabla (fija, alineada con columnas) */}
      <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-white/[0.06] bg-white/[0.03]">
        <p className="text-[10px] font-black uppercase tracking-widest text-info">
          Registro de comprobantes
          <span className="ml-2 px-2 py-0.5 rounded-md bg-info/10 border border-info/20 text-[9px] text-info">
            {total}
          </span>
        </p>
        {!cargando && hayMas && (
          <p className="text-[9px] font-black uppercase tracking-widest text-white/35 shrink-0">
            Scroll para ver más
          </p>
        )}
      </div>

      <div className="overflow-x-auto border-b border-white/[0.06] bg-white/[0.04]">
        <table className="w-full table-fixed border-collapse" style={{ minWidth: MIN_ANCHO_TABLA }}>
          {COLGROUP}
          <thead>
            <tr>
              <th className={cn(TH, 'text-left')}>N° comprobante</th>
              <th className={cn(TH, 'text-left')}>Miembro</th>
              <th className={cn(TH, 'text-left')}>Fecha</th>
              <th className={cn(TH, 'text-left')}>Método</th>
              <th className={cn(TH, 'text-left')}>Estado</th>
              <th className={cn(TH, 'text-right')}>Monto</th>
              <th className={cn(TH, 'text-right pr-5')}>Acciones</th>
            </tr>
          </thead>
        </table>
      </div>

      <div
        className={cn(
          'overflow-y-auto overflow-x-auto overscroll-contain',
          'scrollbar-thin scrollbar-thumb-info/50 scrollbar-track-transparent hover:scrollbar-thumb-info/70'
        )}
        style={{ maxHeight: MAX_SCROLL_PX }}
      >
        <table className="w-full table-fixed border-collapse" style={{ minWidth: MIN_ANCHO_TABLA }}>
          {COLGROUP}
          <tbody className="divide-y divide-white/[0.04]">
            {cargando
              ? Array(FILAS_VISIBLES)
                  .fill(0)
                  .map((_, i) => (
                    <tr key={i} style={{ height: ALTURA_FILA_PX }}>
                      {Array(7)
                        .fill(0)
                        .map((_, j) => (
                          <td key={j} className="px-4 py-3">
                            <div className="h-4 bg-white/5 rounded-lg animate-pulse w-3/4" />
                          </td>
                        ))}
                    </tr>
                  ))
              : facturas.length === 0
                ? (
                    <tr>
                      <td colSpan={7} className="py-20 text-center">
                        <FileText size={32} className="mx-auto text-white/10 mb-3" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-white/35">
                          Sin comprobantes en este filtro
                        </p>
                        <p className="text-[9px] text-white/20 mt-1 uppercase tracking-widest">
                          Sincroniza pagos completados
                        </p>
                      </td>
                    </tr>
                  )
                : facturas.map((fact) => (
                    <tr
                      key={fact.id}
                      className="group hover:bg-info/[0.04] transition-colors"
                      style={{ height: ALTURA_FILA_PX }}
                    >
                      <td className="px-4 align-middle">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-info/10 border border-info/15 flex items-center justify-center shrink-0">
                            <FileText size={14} className="text-info" />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[11px] font-mono font-black text-white/85 truncate block">
                              {fact.numero_factura}
                            </span>
                            {fact.origen === 'pago' && (
                              <span className="text-[8px] font-black uppercase text-advertencia/90">
                                Pend. BD
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 align-middle min-w-0">
                        <p className="text-xs font-bold uppercase truncate text-white/90">
                          {fact.cliente_nombre}
                        </p>
                        <p className="text-[9px] text-white/30 font-mono truncate">
                          {fact.cliente_documento}
                        </p>
                      </td>
                      <td className="px-4 align-middle">
                        <span className="text-[10px] font-black uppercase text-white/45">
                          {format(new Date(fact.pagado_en || fact.creado_en), 'dd MMM yy', {
                            locale: es,
                          })}
                        </span>
                      </td>
                      <td className="px-4 align-middle">
                        <span className="inline-flex items-center gap-1.5 text-[9px] font-black uppercase text-white/50">
                          <CreditCard size={12} className="text-info/70 shrink-0" />
                          <span className="truncate">{(fact.metodo || '—').slice(0, 10)}</span>
                        </span>
                      </td>
                      <td className="px-4 align-middle">
                        <span
                          className={cn(
                            'inline-flex px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-wider border',
                            fact.estado === 'emitida'
                              ? 'bg-exito/10 text-exito border-exito/25'
                              : 'bg-peligro/10 text-peligro border-peligro/25'
                          )}
                        >
                          {fact.estado}
                        </span>
                      </td>
                      <td className="px-4 align-middle text-right whitespace-nowrap">
                        <span className="text-sm font-black italic text-brand-primario tabular-nums">
                          {formatearMoneda(fact.monto_total)}
                        </span>
                      </td>
                      <td className="px-4 pr-5 align-middle">
                        <div className="flex gap-1 justify-end opacity-60 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => onVer(fact)}
                            className="h-8 w-8 rounded-lg bg-white/5 hover:bg-info/30 hover:text-info flex items-center justify-center transition-all text-white/70"
                            title="Ver detalle"
                          >
                            <Eye size={14} />
                          </button>
                          {fact.pago_id && (
                            <Link
                              href={`/pagos/${fact.pago_id}`}
                              className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-all text-white/70"
                              title="Ver pago"
                            >
                              <ExternalLink size={14} />
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => onDescargar(fact)}
                            className="h-8 w-8 rounded-lg bg-white/5 hover:bg-brand-primario/20 hover:text-brand-primario flex items-center justify-center transition-all text-white/70"
                            title="PDF"
                          >
                            <Download size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
          </tbody>
        </table>
      </div>

      {!cargando && hayMas && total > 0 && (
        <div className="px-5 py-2 border-t border-white/[0.04] bg-white/[0.02] text-[9px] font-black uppercase tracking-widest text-white/25 text-center">
          Desplázate para ver más comprobantes · {total} en total
        </div>
      )}
    </div>
  );
}
