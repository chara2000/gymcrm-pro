'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { 
  DollarSign, TrendingUp, TrendingDown, Wallet, 
  PieChart, Download, Calendar, 
  ArrowUpRight, ArrowDownRight, RefreshCw, Calculator
} from 'lucide-react';
import { financialService } from '@/modules/finance/services/financialService';
import { PremiumCard } from '@/components/shared/PremiumCard';
import { SEO } from '@/components/shared/SEO';
import { cn, formatearMoneda } from '@/lib/utils';
import { 
  BarChart, Bar, XAxis, Tooltip, Cell 
} from 'recharts';
import { SafeResponsiveContainer } from '@/components/shared/SafeResponsiveContainer';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { useResumenFinanciero, useFinanzasAnalytics } from '@/hooks/useFinance';
import { formatDistanceToNow } from 'date-fns';
import { es as localeEs } from 'date-fns/locale';
import { toast } from 'sonner';

const FILAS_TRANSACCIONES = 10;
const ALTURA_FILA_TRANSACCION_PX = 76;
const MAX_SCROLL_TRANSACCIONES_PX = FILAS_TRANSACCIONES * ALTURA_FILA_TRANSACCION_PX;

export default function PaginaFinanzas() {
  const [isMounted, setIsMounted] = useState(false);
  const { perfil } = useAuthStore();
  const gimnasioId = perfil?.gimnasio_id || '';
  
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const {
    data: balance,
    isLoading: loadingBalance,
    refetch: refetchBalance,
  } = useQuery({
    queryKey: ['daily-balance', gimnasioId],
    queryFn: () => financialService.getDailyBalance(gimnasioId),
    enabled: !!gimnasioId,
  });

  const {
    data: movimientos,
    isLoading: loadingMovimientos,
    isError: errorMovimientos,
    refetch: refetchMovimientos,
  } = useQuery({
    queryKey: ['recent-payments', gimnasioId],
    queryFn: () => financialService.getRecentPayments(gimnasioId),
    enabled: !!gimnasioId,
    retry: 1,
  });

  const { data: resumen } = useResumenFinanciero(gimnasioId);
  const {
    data: analytics,
    isLoading: loadingAnalytics,
    refetch: refetchAnalytics,
  } = useFinanzasAnalytics(gimnasioId);

  const breakdown = analytics?.breakdown ?? [];
  const insight = analytics?.insight;
  const chartData = breakdown.map((b) => ({
    name: b.shortLabel,
    val: b.porcentaje,
    monto: b.monto,
    fill: b.chartColor,
  }));
  const hayIngresosMes = breakdown.some((b) => b.monto > 0);
  const totalMovimientos = movimientos?.length ?? 0;
  const hayMasMovimientos = totalMovimientos > FILAS_TRANSACCIONES;

  const stats = [
    { label: 'Ingresos Hoy', valor: balance?.ingresos || 0, icon: TrendingUp, color: 'text-green-400', accent: 'primario' },
    { label: 'Egresos Hoy', valor: balance?.egresos || 0, icon: TrendingDown, color: 'text-red-400', accent: 'terciario' },
    { label: 'Balance Diario', valor: balance?.balance || 0, icon: Wallet, color: 'text-brand-primario', accent: 'primario' },
    { label: 'Ingresos del Mes', valor: resumen?.ingresosMes ?? 0, icon: DollarSign, color: 'text-brand-terciario', accent: 'terciario' },
  ];

  return (
    <div className="space-y-12 pb-24">
      <SEO title="Control Financiero — Admin HQ" description="Gestión de caja, pagos y egresos" />

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-brand-terciario/10 flex items-center justify-center border border-brand-terciario/20 shadow-[0_0_20px_rgba(255,255,255,0.05)]">
              <DollarSign size={24} className="text-brand-terciario" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">Financial Governance</p>
              <h2 className="text-xs font-bold text-brand-terciario/60 uppercase tracking-widest">Global Finance Hub</h2>
            </div>
          </div>
          <h1 className="text-7xl lg:text-8xl font-black italic uppercase tracking-tighter leading-[0.8] text-white">
            MONEY <span className="text-brand-terciario">FLOW</span>
          </h1>
        </motion.div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            className="btn-zenith-outline px-8 h-14 border-white/5"
            onClick={async () => {
              if (!movimientos || movimientos.length === 0) {
                toast.info('No hay movimientos recientes para exportar');
                return;
              }
              const headers = ['Tipo', 'Origen', 'Método', 'Monto', 'Fecha', 'Concepto'];
              const filas = movimientos.map((m) => [
                m.tipo,
                m.origen,
                m.metodo,
                String(m.monto),
                m.creado_en,
                m.titulo,
              ]);
              const csv = [headers, ...filas]
                .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
                .join('\n');
              const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `finanzas-${new Date().toISOString().slice(0, 10)}.csv`;
              a.click();
              URL.revokeObjectURL(url);
              toast.success('Reporte financiero exportado');
            }}
          >
            <Download size={20} />
            EXPORTAR REPORTES
          </button>
          <Link href="/pagos/caja" className="btn-zenith px-10 h-14 bg-brand-terciario text-black flex items-center gap-3">
            <Calculator size={20} />
            ARQUEO DE CAJA
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {stats.map((s, idx) => (
          <PremiumCard key={idx} accent={s.accent as any} className="p-8">
            <div className="flex items-start justify-between mb-6">
              <div className={cn("p-4 rounded-2xl bg-white/5 border border-white/5", s.color)}>
                <s.icon size={24} />
              </div>
              <div className="p-2 rounded-xl bg-white/5 text-white/20">
                <Calendar size={14} />
              </div>
            </div>
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30 mb-1">
                {s.label}
              </h3>
              {loadingBalance && idx < 3 ? (
                <div className="h-10 w-32 bg-white/5 animate-pulse rounded-lg" />
              ) : (
                <p className="text-4xl font-black italic uppercase tracking-tighter text-white">
                  {formatearMoneda(s.valor || 0)}
                </p>
              )}
            </div>
          </PremiumCard>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Transaction Table */}
        <PremiumCard className="xl:col-span-2 p-0 overflow-hidden" accent="primario" innerClassName="p-0">
          <div
            className="h-1 w-full bg-gradient-to-r from-brand-primario/30 via-brand-primario to-brand-primario/30 shadow-[0_0_24px_rgba(0,230,118,0.25)]"
            aria-hidden
          />

          <div className="flex items-center justify-between gap-4 px-8 pt-8 pb-4">
            <div>
              <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white">
                Recent Transactions
              </h3>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-primario/70 mt-1">
                Últimos movimientos de ingresos y egresos
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {!loadingMovimientos && hayMasMovimientos && (
                <p className="text-[9px] font-black uppercase tracking-widest text-white/35 hidden sm:block">
                  Scroll para ver más
                </p>
              )}
              <button
                type="button"
                className="p-3 rounded-xl bg-white/5 text-white/40 hover:text-white transition-all"
                onClick={() => {
                  refetchBalance();
                  refetchMovimientos();
                  refetchAnalytics();
                }}
              >
                <RefreshCw size={18} className={loadingMovimientos ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          <div
            className={cn(
              'px-6 pb-2 overflow-y-auto overflow-x-hidden overscroll-contain',
              'scrollbar-thin scrollbar-thumb-brand-primario/50 scrollbar-track-transparent hover:scrollbar-thumb-brand-primario/70'
            )}
            style={{ maxHeight: MAX_SCROLL_TRANSACCIONES_PX }}
          >
            <div className="space-y-3 pr-1">
              {loadingMovimientos ? (
                Array(FILAS_TRANSACCIONES)
                  .fill(0)
                  .map((_, i) => (
                    <div
                      key={i}
                      className="bg-white/5 animate-pulse rounded-2xl"
                      style={{ height: ALTURA_FILA_TRANSACCION_PX }}
                    />
                  ))
              ) : errorMovimientos ? (
                <div className="py-12 text-center space-y-4">
                  <p className="text-xs font-black uppercase tracking-widest text-peligro">
                    No se pudieron cargar los movimientos
                  </p>
                  <button
                    type="button"
                    onClick={() => refetchMovimientos()}
                    className="h-10 px-5 rounded-xl bg-white/5 text-[10px] font-black uppercase border border-white/10"
                  >
                    Reintentar
                  </button>
                </div>
              ) : !movimientos?.length ? (
                <div className="py-12 text-center">
                  <p className="text-xs font-black uppercase tracking-widest text-white/30">
                    Sin movimientos recientes
                  </p>
                  <p className="text-[10px] text-white/20 mt-2">
                    Registra pagos, ventas POS o egresos para verlos aquí
                  </p>
                </div>
              ) : (
                movimientos.map((p) => {
                  const fechaTexto = formatDistanceToNow(new Date(p.creado_en), {
                    addSuffix: true,
                    locale: localeEs,
                  });
                  return (
                    <div
                      key={`${p.origen}-${p.id}`}
                      className="group flex items-center gap-4 sm:gap-6 px-4 py-3 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/5 transition-all"
                      style={{ minHeight: ALTURA_FILA_TRANSACCION_PX }}
                    >
                      <div
                        className={cn(
                          'w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 border border-white/5',
                          p.tipo === 'ingreso' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                        )}
                      >
                        {p.tipo === 'ingreso' ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-black text-white uppercase tracking-tight truncate group-hover:text-brand-primario transition-colors">
                          {p.titulo}
                        </p>
                        <p className="text-[9px] font-mono text-white/30 uppercase tracking-widest truncate">
                          {p.subtitulo || p.origen}
                        </p>
                      </div>

                      <div className="text-center w-24 sm:w-32 hidden sm:block shrink-0">
                        <div className="px-2 py-1 rounded-lg bg-white/5 border border-white/5 text-[9px] font-black uppercase tracking-widest text-white/40 truncate">
                          {p.metodo}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p
                          className={cn(
                            'text-base sm:text-lg font-black italic uppercase tracking-tighter tabular-nums',
                            p.tipo === 'ingreso' ? 'text-green-400' : 'text-red-400'
                          )}
                        >
                          {p.tipo === 'ingreso' ? '+' : '−'}
                          {formatearMoneda(p.monto)}
                        </p>
                        <p className="text-[9px] font-bold text-white/20 uppercase tracking-widest whitespace-nowrap">
                          {fechaTexto}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {!loadingMovimientos && !errorMovimientos && hayMasMovimientos && (
            <div className="px-8 py-3 border-t border-white/[0.06] bg-white/[0.02] text-[9px] font-black uppercase tracking-widest text-white/25 text-center">
              Desplázate para ver más movimientos · {totalMovimientos} en total
            </div>
          )}

          <div className="h-2" />
        </PremiumCard>

        {/* Financial Distribution */}
        <div className="space-y-8">
          <PremiumCard className="p-8" accent="terciario">
            <div className="flex items-center justify-between mb-10">
              <h3 className="text-xs font-black uppercase tracking-[0.3em] text-white/30 flex items-center gap-2">
                <PieChart size={16} /> Revenue Breakdown
              </h3>
              <span className="text-[9px] font-black uppercase tracking-widest text-white/25">
                Mes actual
              </span>
            </div>

            <div className="h-64 w-full">
              {loadingAnalytics ? (
                <div className="h-full w-full bg-white/5 animate-pulse rounded-2xl" />
              ) : isMounted && hayIngresosMes ? (
                <SafeResponsiveContainer height="100%">
                  <BarChart data={chartData}>
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'rgba(255,255,255,0.2)', fontSize: 10, fontWeight: 900 }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                      contentStyle={{
                        background: '#0A0A0B',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '12px',
                        fontSize: '10px',
                      }}
                      formatter={(value, _name, props) => {
                        const porcentaje = typeof value === 'number' ? value : Number(value ?? 0);
                        const monto = (props?.payload as { monto?: number } | undefined)?.monto ?? 0;
                        return [`${porcentaje}% · ${formatearMoneda(monto)}`, 'Participación'];
                      }}
                    />
                    <Bar dataKey="val" radius={[8, 8, 0, 0]}>
                      {chartData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} fillOpacity={0.75} />
                      ))}
                    </Bar>
                  </BarChart>
                </SafeResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-center px-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-white/25">
                    Sin ingresos del mes para desglosar
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-4 mt-10">
              {loadingAnalytics
                ? Array(3)
                    .fill(0)
                    .map((_, i) => (
                      <div key={i} className="h-6 bg-white/5 animate-pulse rounded-lg" />
                    ))
                : breakdown.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={cn('w-2 h-2 rounded-full shrink-0', item.colorClass)} />
                        <span className="text-[10px] font-black uppercase tracking-widest text-white/40 truncate">
                          {item.label}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[10px] font-black text-white">{item.porcentaje}%</span>
                        <span className="text-[9px] text-white/30 ml-2 font-mono">
                          {formatearMoneda(item.monto)}
                        </span>
                      </div>
                    </div>
                  ))}
            </div>
          </PremiumCard>

          <PremiumCard className="p-8 bg-brand-primario/5 border-brand-primario/20" hover={false}>
            {loadingAnalytics ? (
              <div className="space-y-4">
                <div className="h-12 w-12 bg-white/5 animate-pulse rounded-2xl" />
                <div className="h-4 w-full bg-white/5 animate-pulse rounded" />
                <div className="h-4 w-3/4 bg-white/5 animate-pulse rounded" />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-4 mb-6">
                  <div
                    className={cn(
                      'w-12 h-12 rounded-2xl flex items-center justify-center',
                      (insight?.tendencia ?? 0) >= 0
                        ? 'bg-brand-primario text-black'
                        : 'bg-peligro/20 text-peligro border border-peligro/30'
                    )}
                  >
                    {(insight?.tendencia ?? 0) >= 0 ? (
                      <TrendingUp size={24} />
                    ) : (
                      <TrendingDown size={24} />
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-brand-primario">
                      Smart Insights
                    </p>
                    <h4 className="text-sm font-black text-white uppercase tracking-tight">
                      {insight?.titulo ?? 'Análisis del mes'}
                    </h4>
                  </div>
                </div>
                <p className="text-xs font-bold text-white/40 leading-relaxed mb-4">{insight?.mensaje}</p>
                <p className="text-[10px] font-black uppercase tracking-widest text-white/25 border-t border-white/5 pt-4">
                  {insight?.recomendacion}
                </p>
              </>
            )}
          </PremiumCard>
        </div>
      </div>
    </div>
  );
}
