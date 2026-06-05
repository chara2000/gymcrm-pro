'use client';

import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import {
  FileText,
  Download,
  RefreshCw,
  CheckCircle2,
  Ban,
  DollarSign,
  CloudUpload,
} from 'lucide-react';
import GlassCard from '@/components/shared/GlassCard';
import { invoiceService } from '@/modules/invoices/services/invoiceService';
import { Invoice } from '@/modules/invoices/types';
import { useAuthStore } from '@/store/useAuthStore';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { SEO } from '@/components/shared/SEO';
import { FacturasTabla, type FiltroEstadoFactura } from '@/components/invoices/FacturasTabla';
import { ModalDetalleFactura } from '@/components/invoices/ModalDetalleFactura';
import {
  ModalFiltrosFacturas,
  type FiltrosFacturasForm,
} from '@/components/modals/ModalFiltrosFacturas';
import { descargarCsv } from '@/lib/exportCsv';
import { descargarFacturaPdf, imprimirFactura } from '@/lib/invoiceDocument';
import { formatearMoneda, cn } from '@/lib/utils';

export default function PaginaFacturas() {
  const { perfil } = useAuthStore();
  const gimnasio_id = perfil?.gimnasio_id ?? '';
  const queryClient = useQueryClient();

  const [filtro, setFiltro] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState<FiltroEstadoFactura>('todos');
  const [modalFiltros, setModalFiltros] = useState(false);
  const [filtrosAvanzados, setFiltrosAvanzados] = useState<FiltrosFacturasForm>({
    metodo: 'todos',
    fechaDesde: '',
    fechaHasta: '',
    origen: 'todos',
  });
  const [modalAbierto, setModalAbierto] = useState(false);
  const [seleccionada, setSeleccionada] = useState<Invoice | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);

  const { data: facturas = [], isLoading, refetch } = useQuery({
    queryKey: ['facturas', gimnasio_id],
    queryFn: () => invoiceService.getAllByGym(gimnasio_id, { sync: true }),
    enabled: !!gimnasio_id,
  });

  const { data: metricas } = useQuery({
    queryKey: ['facturas-metricas', gimnasio_id],
    queryFn: () => invoiceService.getMetricas(gimnasio_id),
    enabled: !!gimnasio_id && facturas.length > 0,
  });

  const filtrosActivos = useMemo(() => {
    let n = 0;
    if (filtrosAvanzados.metodo !== 'todos') n++;
    if (filtrosAvanzados.origen !== 'todos') n++;
    if (filtrosAvanzados.fechaDesde) n++;
    if (filtrosAvanzados.fechaHasta) n++;
    return n;
  }, [filtrosAvanzados]);

  const filtradas = useMemo(() => {
    const q = filtro.trim().toLowerCase();
    const desde = filtrosAvanzados.fechaDesde
      ? new Date(`${filtrosAvanzados.fechaDesde}T00:00:00`)
      : null;
    const hasta = filtrosAvanzados.fechaHasta
      ? new Date(`${filtrosAvanzados.fechaHasta}T23:59:59`)
      : null;

    return facturas.filter((f) => {
      if (estadoFiltro !== 'todos' && f.estado !== estadoFiltro) return false;

      if (filtrosAvanzados.metodo !== 'todos') {
        const m = (f.metodo || '').toLowerCase();
        if (m !== filtrosAvanzados.metodo) return false;
      }

      if (filtrosAvanzados.origen === 'factura' && f.origen !== 'factura') return false;
      if (filtrosAvanzados.origen === 'pago' && f.origen !== 'pago') return false;

      const fecha = new Date(f.pagado_en || f.creado_en);
      if (desde && fecha < desde) return false;
      if (hasta && fecha > hasta) return false;

      if (!q) return true;
      return (
        f.numero_factura.toLowerCase().includes(q) ||
        f.cliente_nombre.toLowerCase().includes(q) ||
        f.cliente_documento.toLowerCase().includes(q) ||
        (f.plan_nombre || '').toLowerCase().includes(q)
      );
    });
  }, [facturas, filtro, estadoFiltro, filtrosAvanzados]);

  const totalEmitido = useMemo(
    () => filtradas.filter((f) => f.estado === 'emitida').reduce((s, f) => s + f.monto_total, 0),
    [filtradas]
  );

  async function sincronizarManual() {
    if (!gimnasio_id) return;
    setSincronizando(true);
    try {
      const n = await invoiceService.syncFromPagos(gimnasio_id);
      await queryClient.invalidateQueries({ queryKey: ['facturas'] });
      toast.success(n > 0 ? `${n} comprobante(s) emitidos en BD` : 'Todo sincronizado');
    } catch {
      toast.error('Error al sincronizar');
    } finally {
      setSincronizando(false);
    }
  }

  function exportarTodo() {
    if (!filtradas.length) {
      toast.info('No hay comprobantes para exportar');
      return;
    }
    descargarCsv(`facturas-${format(new Date(), 'yyyy-MM-dd')}.csv`, [
      ['Número', 'Cliente', 'Documento', 'Plan', 'Fecha', 'Método', 'Estado', 'Total'],
      ...filtradas.map((f) => [
        f.numero_factura,
        f.cliente_nombre,
        f.cliente_documento,
        f.plan_nombre || '',
        format(new Date(f.pagado_en || f.creado_en), 'yyyy-MM-dd'),
        f.metodo || '',
        f.estado,
        String(f.monto_total),
      ]),
    ]);
    toast.success('CSV exportado');
  }

  function verDetalle(f: Invoice) {
    setSeleccionada(f);
    setModalAbierto(true);
  }

  async function emitirEnBd() {
    if (!seleccionada) return;
    setProcesando(true);
    try {
      const f = await invoiceService.emitir(seleccionada.id);
      setSeleccionada(f);
      await queryClient.invalidateQueries({ queryKey: ['facturas'] });
      toast.success('Comprobante registrado en facturación');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo emitir');
    } finally {
      setProcesando(false);
    }
  }

  async function anularFactura() {
    if (!seleccionada) return;
    setProcesando(true);
    try {
      const f = await invoiceService.anular(seleccionada.id);
      setSeleccionada(f);
      await queryClient.invalidateQueries({ queryKey: ['facturas'] });
      toast.success('Comprobante anulado');
    } catch {
      toast.error('No se pudo anular');
    } finally {
      setProcesando(false);
    }
  }

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto pb-24">
      <SEO title="Facturación" description="Comprobantes legales desde pagos completados" />

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-11 h-11 rounded-2xl bg-info/10 border border-info/20 flex items-center justify-center text-info">
              <FileText size={22} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.35em] text-white/35">
              Analítica · Legal
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-white">
            Legal <span className="text-info">Invoicing</span>
          </h1>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/30 mt-2">
            {facturas.length} comprobantes · filtrado {formatearMoneda(totalEmitido)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/pagos"
            className="h-12 px-5 rounded-xl border border-white/10 bg-white/5 text-[10px] font-black uppercase tracking-widest text-white/60 hover:text-white flex items-center"
          >
            Ir a pagos
          </Link>
          <button
            type="button"
            onClick={sincronizarManual}
            disabled={sincronizando}
            className="h-12 px-5 rounded-xl border border-info/30 bg-info/10 text-info text-[10px] font-black uppercase tracking-widest flex items-center gap-2"
          >
            <CloudUpload size={16} className={sincronizando ? 'animate-pulse' : ''} />
            Sincronizar BD
          </button>
          <button
            type="button"
            onClick={exportarTodo}
            className="h-12 px-5 rounded-xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/60 hover:text-white flex items-center gap-2"
          >
            <Download size={16} />
            Exportar CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Emitidas',
            value: String(metricas?.totalEmitidas ?? facturas.filter((f) => f.estado === 'emitida').length),
            icon: CheckCircle2,
            color: 'text-exito',
            border: 'border-exito/20',
          },
          {
            label: 'Anuladas',
            value: String(metricas?.totalAnuladas ?? 0),
            icon: Ban,
            color: 'text-peligro',
            border: 'border-peligro/20',
          },
          {
            label: 'Ingresos del mes',
            value: formatearMoneda(metricas?.montoMes ?? 0),
            icon: DollarSign,
            color: 'text-brand-primario',
            border: 'border-brand-primario/20',
          },
          {
            label: 'Pend. sincronizar',
            value: String(metricas?.pendientesSync ?? 0),
            icon: RefreshCw,
            color: 'text-advertencia',
            border: 'border-advertencia/20',
          },
        ].map((k) => (
          <GlassCard
            key={k.label}
            className={cn(
              'p-5 border transition-all hover:border-white/15 group',
              k.border
            )}
          >
            <div className="flex justify-between items-start mb-3">
              <span className="text-[9px] font-black uppercase tracking-widest text-white/30 group-hover:text-white/50">
                {k.label}
              </span>
              <div
                className={cn(
                  'w-9 h-9 rounded-xl flex items-center justify-center border border-white/5',
                  k.color
                )}
              >
                <k.icon size={17} />
              </div>
            </div>
            <p className={cn('text-2xl font-black italic tracking-tighter', k.color)}>{k.value}</p>
          </GlassCard>
        ))}
      </div>

      <FacturasTabla
        facturas={filtradas}
        cargando={isLoading || sincronizando}
        busqueda={filtro}
        onBusqueda={setFiltro}
        estadoFiltro={estadoFiltro}
        onEstadoFiltro={setEstadoFiltro}
        totalFiltrado={filtradas.length}
        onActualizar={() => {
          refetch();
          queryClient.invalidateQueries({ queryKey: ['facturas-metricas'] });
        }}
        onFiltrosAvanzados={() => setModalFiltros(true)}
        filtrosActivos={filtrosActivos}
        onVer={verDetalle}
        onDescargar={(f) => {
          try {
            descargarFacturaPdf(f);
            toast.success('PDF descargado');
          } catch {
            toast.error('Error al generar PDF');
          }
        }}
      />

      <ModalFiltrosFacturas
        abierto={modalFiltros}
        onCerrar={() => setModalFiltros(false)}
        valoresIniciales={filtrosAvanzados}
        onAplicar={setFiltrosAvanzados}
      />

      <ModalDetalleFactura
        factura={seleccionada}
        abierto={modalAbierto}
        onCerrar={() => setModalAbierto(false)}
        procesando={procesando}
        onImprimir={() => {
          if (!seleccionada) return;
          try {
            imprimirFactura(seleccionada);
            toast.success('Ventana de impresión abierta');
          } catch (e: unknown) {
            if (e instanceof Error && e.message === 'POPUP_BLOCKED') {
              toast.error('Permite ventanas emergentes');
            } else {
              toast.error('No se pudo imprimir');
            }
          }
        }}
        onPdf={() => {
          if (!seleccionada) return;
          try {
            descargarFacturaPdf(seleccionada);
            toast.success('PDF descargado');
          } catch {
            toast.error('Error al generar PDF');
          }
        }}
        onEmitir={seleccionada?.origen === 'pago' ? emitirEnBd : undefined}
        onAnular={seleccionada?.estado === 'emitida' ? anularFactura : undefined}
      />
    </div>
  );
}
