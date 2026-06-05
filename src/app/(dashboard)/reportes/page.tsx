'use client';

import { useState, useEffect } from 'react';
import {
  Download,
  Calendar,
  PieChart,
  Activity,
  DollarSign,
  Target,
} from 'lucide-react';
import GlassCard from '@/components/shared/GlassCard';
import { SEO } from '@/components/shared/SEO';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart as RePieChart,
  Pie,
  Cell,
  BarChart as BarChartH,
} from 'recharts';
import { SafeResponsiveContainer } from '@/components/shared/SafeResponsiveContainer';
import { useAuthStore } from '@/store/useAuthStore';
import { formatearMoneda } from '@/lib/utils';
import { descargarCsv } from '@/lib/exportCsv';
import { toast } from 'sonner';
import {
  useReportesKPIs,
  useIngresosMensuales,
  useMixMembresias,
  useReportesAsistencia,
  useReportesMarketing,
  useRetencionCohorte,
} from '@/hooks/useReports';
import type { RangoReporte } from '@/modules/reports/services/reportsService';

const COLORS = ['#D4FF00', '#00FFC2', '#0A84FF', '#FF4D00', '#A855F7'];

const TABS = [
  { id: 'financiero', label: 'Financiero', icon: DollarSign },
  { id: 'asistencia', label: 'Asistencia', icon: Activity },
  { id: 'membresias', label: 'Membresías', icon: PieChart },
  { id: 'marketing', label: 'Marketing', icon: Target },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function PaginaReportes() {
  const { perfil } = useAuthStore();
  const gimnasioId = perfil?.gimnasio_id ?? '';
  const [reporteActivo, setReporteActivo] = useState<TabId>('financiero');
  const [rango, setRango] = useState<RangoReporte>('30d');
  const [mounted, setMounted] = useState(false);

  const { data: kpis, isLoading: kpisLoading } = useReportesKPIs(gimnasioId);
  const { data: ingresosData, isLoading: ingLoading } = useIngresosMensuales(gimnasioId);
  const { data: mix, isLoading: mixLoading } = useMixMembresias(gimnasioId);
  const { data: asistencia, isLoading: asisLoading } = useReportesAsistencia(gimnasioId, rango);
  const { data: marketing, isLoading: mktLoading } = useReportesMarketing(gimnasioId);
  const { data: cohorte, isLoading: cohorteLoading } = useRetencionCohorte(gimnasioId);

  useEffect(() => setMounted(true), []);

  const seriesIngresos = ingresosData?.series ?? [];
  const variacion = ingresosData?.variacion ?? 0;
  const mixData = mix ?? [];

  function exportarCsv() {
    const filas: string[][] = [['Reporte', 'Valor']];
    if (reporteActivo === 'financiero') {
      seriesIngresos.forEach((s) => filas.push([s.label, String(s.monto)]));
    } else if (reporteActivo === 'membresias') {
      mixData.forEach((m) => filas.push([m.name, String(m.value)]));
    } else if (reporteActivo === 'marketing' && marketing) {
      marketing.porEstado.forEach((e) => filas.push([e.name, String(e.value)]));
    } else if (asistencia) {
      filas.push(['Total asistencias', String(asistencia.total)]);
      filas.push(['Hora pico', asistencia.horaPico]);
    }
    descargarCsv(`business-intelligence-${reporteActivo}.csv`, filas);
    toast.success('CSV descargado');
  }

  function imprimirPdf() {
    window.print();
    toast.info('Usa «Guardar como PDF» en el diálogo de impresión');
  }

  const metricCards = [
    {
      label: 'Tasa de abandono',
      valor: kpis?.tasaAbandono ?? '—',
      tendencia: kpis?.tasaAbandonoNum ?? 0,
    },
    {
      label: 'CAC promedio',
      valor: kpis ? formatearMoneda(kpis.cacPromedio) : '—',
      tendencia: kpis?.conversionLeads ?? 0,
    },
    {
      label: 'LTV estimado',
      valor: kpis ? formatearMoneda(kpis.ltvEstimado) : '—',
      tendencia: variacion,
    },
    {
      label: 'Aforo promedio',
      valor: kpis?.aforoPromedio ?? '—',
      tendencia: kpis?.conversionLeads ?? 0,
    },
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-20">
      <SEO title="Business Intelligence" description="Reportes gerenciales con datos reales" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 print:hidden">
        <div>
          <h1 className="text-5xl font-black italic uppercase tracking-tighter">
            Business <span className="text-brand-primario">Intelligence</span>
          </h1>
          <p className="text-[10px] font-bold uppercase tracking-[0.4em] opacity-30 mt-1">
            Análisis predictivo y reportes gerenciales
          </p>
        </div>
        <div className="flex gap-4 flex-wrap">
          <select
            value={rango}
            onChange={(e) => setRango(e.target.value as RangoReporte)}
            className="btn-zenith-outline h-14 px-6 border-white/10 uppercase text-[10px] font-black tracking-widest flex items-center gap-2"
          >
            <option value="7d">7 días</option>
            <option value="30d">30 días</option>
            <option value="90d">90 días</option>
            <option value="6m">6 meses</option>
          </select>
          <button
            type="button"
            onClick={exportarCsv}
            className="btn-zenith h-14 px-8 gap-3"
          >
            <Download size={20} />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={imprimirPdf}
            className="btn-zenith-outline h-14 px-8 gap-3 border-white/10 uppercase text-[10px] font-black tracking-widest hidden sm:flex items-center"
          >
            <Calendar size={20} />
            PDF / Imprimir
          </button>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap bg-white/5 p-1 rounded-2xl w-fit print:hidden">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setReporteActivo(tab.id)}
            className={`px-6 md:px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-3 transition-all ${
              reporteActivo === tab.id
                ? 'bg-brand-primario text-black shadow-lg'
                : 'text-white/40 hover:text-white'
            }`}
          >
            <tab.icon size={14} />
            {tab.label}
          </button>
        ))}
      </div>

      {reporteActivo === 'financiero' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <GlassCard className="lg:col-span-2 p-8 min-h-[420px]">
            <div className="flex items-center justify-between mb-10">
              <div>
                <h3 className="font-black italic uppercase tracking-widest text-xs">
                  Flujo de ingresos mensuales
                </h3>
                <p className="text-[10px] font-bold opacity-30 uppercase tracking-[0.2em] mt-1">
                  Pagos completados + ventas POS
                </p>
              </div>
              <span className="badge border-brand-primario/30 text-brand-primario font-mono text-[10px]">
                {variacion >= 0 ? '+' : ''}
                {variacion}% periodo
              </span>
            </div>
            <div className="h-[320px] w-full">
              {mounted && !ingLoading && (
                <SafeResponsiveContainer height="100%">
                  <BarChart data={seriesIngresos}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis
                      dataKey="mes"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10, fontWeight: 700 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                      tickFormatter={(val) => `$${(val / 1000000).toFixed(1)}M`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '16px',
                      }}
                      formatter={(v) => [formatearMoneda(Number(v ?? 0)), 'Ingresos']}
                    />
                    <Bar dataKey="monto" fill="#D4FF00" radius={[8, 8, 0, 0]} barSize={40} />
                  </BarChart>
                </SafeResponsiveContainer>
              )}
            </div>
          </GlassCard>

          <GlassCard className="p-8 flex flex-col">
            <h3 className="font-black italic uppercase tracking-widest text-xs mb-6">
              Mix de membresías activas
            </h3>
            <div className="flex-grow flex items-center justify-center min-h-[200px]">
              {mounted && !mixLoading && mixData.length > 0 && (
                <SafeResponsiveContainer height={220}>
                  <RePieChart>
                    <Pie
                      data={mixData}
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={6}
                      dataKey="value"
                    >
                      {mixData.map((_, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </RePieChart>
                </SafeResponsiveContainer>
              )}
              {!mixLoading && mixData.length === 0 && (
                <p className="text-[10px] uppercase opacity-30">Sin membresías activas</p>
              )}
            </div>
            <div className="space-y-3 pt-6 border-t border-white/5">
              {mixData.map((m, i) => (
                <div key={m.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                    <span className="text-[10px] font-black uppercase opacity-40">{m.name}</span>
                  </div>
                  <span className="text-xs font-bold">{m.porcentaje}%</span>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}

      {reporteActivo === 'asistencia' && (
        <GlassCard className="p-8">
          <h3 className="font-black italic uppercase tracking-widest text-xs mb-2">
            Asistencia diaria
          </h3>
          <p className="text-[10px] opacity-30 uppercase mb-6">
            {asisLoading ? 'Cargando…' : `${asistencia?.total ?? 0} check-ins en el rango`}
          </p>
          <div className="grid grid-cols-7 gap-2">
            {(asistencia?.heatmap ?? []).slice(-35).map((celda, i) => (
              <div
                key={i}
                className="rounded-xl aspect-square min-h-[28px] group relative"
                style={{
                  backgroundColor: '#18FFC8',
                  opacity: 0.08 + celda.intensity * 0.92,
                }}
                title={`${celda.count} visitas`}
              />
            ))}
          </div>
          <p className="mt-6 text-center text-[10px] font-black uppercase tracking-widest opacity-50">
            Horas pico: {asistencia?.horaPico ?? '—'}
          </p>
        </GlassCard>
      )}

      {reporteActivo === 'membresias' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <GlassCard className="p-8">
            <h3 className="font-black italic uppercase tracking-widest text-xs mb-8">
              Retención por cohorte
            </h3>
            <div className="grid grid-cols-7 gap-2">
              {(cohorte ?? []).map((celda, i) => (
                <div
                  key={i}
                  className="rounded-xl h-10 flex items-center justify-center relative group cursor-default"
                  style={{
                    backgroundColor: '#C1F429',
                    opacity: 0.05 + celda.intensity * 0.9,
                  }}
                  title={celda.label}
                />
              ))}
            </div>
            {cohorteLoading && (
              <p className="text-[10px] uppercase opacity-30 mt-4">Calculando cohortes…</p>
            )}
          </GlassCard>
          <GlassCard className="p-8">
            <h3 className="font-black italic uppercase tracking-widest text-xs mb-6">
              Planes activos
            </h3>
            <div className="space-y-4">
              {mixData.map((m, i) => (
                <div key={m.name} className="flex items-center gap-4">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                  <div className="flex-1 h-2 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${m.porcentaje}%`,
                        backgroundColor: COLORS[i],
                      }}
                    />
                  </div>
                  <span className="text-xs font-black w-12 text-right">{m.value}</span>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}

      {reporteActivo === 'marketing' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <GlassCard className="p-8">
            <h3 className="font-black italic uppercase tracking-widest text-xs mb-6">
              Leads por estado
            </h3>
            <div className="h-[280px]">
              {mounted && !mktLoading && (marketing?.porEstado.length ?? 0) > 0 && (
                <SafeResponsiveContainer height="100%">
                  <BarChartH data={marketing?.porEstado} layout="vertical" margin={{ left: 80 }}>
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      tick={{ fill: '#fff6', fontSize: 10 }}
                      width={70}
                    />
                    <Tooltip />
                    <Bar dataKey="value" fill="#D4FF00" radius={[0, 8, 8, 0]} />
                  </BarChartH>
                </SafeResponsiveContainer>
              )}
            </div>
          </GlassCard>
          <GlassCard className="p-8">
            <h3 className="font-black italic uppercase tracking-widest text-xs mb-6">
              Fuentes de captación
            </h3>
            <div className="space-y-4">
              {(marketing?.porFuente ?? []).map((f, i) => (
                <div key={f.name} className="flex justify-between items-center border-b border-white/5 pb-3">
                  <span className="text-[10px] font-black uppercase opacity-50">{f.name}</span>
                  <span className="text-sm font-black">{f.value}</span>
                </div>
              ))}
              {!mktLoading && (marketing?.total ?? 0) === 0 && (
                <p className="text-[10px] uppercase opacity-30">Sin leads registrados</p>
              )}
            </div>
            <p className="mt-6 text-[10px] font-black uppercase text-brand-primario">
              Conversión: {kpis?.conversionLeads ?? 0}%
            </p>
          </GlassCard>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {metricCards.map((metric) => (
          <GlassCard
            key={metric.label}
            className="p-6 border-white/5 hover:border-white/10 transition-all group"
          >
            <p className="text-[9px] font-black uppercase opacity-30 tracking-widest mb-2">
              {metric.label}
            </p>
            <div className="flex items-end justify-between gap-2">
              <p className="text-2xl font-black italic group-hover:text-brand-primario transition-colors">
                {kpisLoading ? '…' : metric.valor}
              </p>
              {typeof metric.tendencia === 'number' && metric.tendencia !== 0 && (
                <span className="px-2 py-1 rounded-xl border border-brand-primario/30 text-brand-primario font-mono text-[9px]">
                  {metric.tendencia > 0 ? '+' : ''}
                  {metric.tendencia}%
                </span>
              )}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
