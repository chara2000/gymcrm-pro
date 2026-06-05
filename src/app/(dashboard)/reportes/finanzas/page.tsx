'use client';

import { useState, useEffect } from 'react';
import {
  TrendingUp,
  Users,
  DollarSign,
  Download,
  Clock,
} from 'lucide-react';
import GlassCard from '@/components/shared/GlassCard';
import { SEO } from '@/components/shared/SEO';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { SafeResponsiveContainer } from '@/components/shared/SafeResponsiveContainer';
import { useAuthStore } from '@/store/useAuthStore';
import { formatearMoneda } from '@/lib/utils';
import { descargarCsv } from '@/lib/exportCsv';
import { toast } from 'sonner';
import { useReportesFinancieros } from '@/hooks/useReports';
import type { RangoReporte } from '@/modules/reports/services/reportsService';
import { MorososTabla } from '@/components/reports/MorososTabla';

const COLORS = ['#E8FF00', '#00D1FF', '#22C55E', '#EF4444', '#A855F7'];

export default function PaginaReportesFinancieros() {
  const { perfil } = useAuthStore();
  const gimnasioId = perfil?.gimnasio_id ?? '';
  const [rango, setRango] = useState<RangoReporte>('7d');
  const [mounted, setMounted] = useState(false);

  const { data, isLoading } = useReportesFinancieros(gimnasioId, rango);

  useEffect(() => setMounted(true), []);

  const metricas = data?.metricas;
  const ingresosSemana = data?.ingresosSemana ?? [];
  const metodos = data?.metodos ?? [];
  const morosos = data?.morosos ?? [];

  function exportarExcel() {
    if (!morosos.length && !ingresosSemana.length) {
      toast.info('No hay datos para exportar');
      return;
    }
    descargarCsv(`reporte-financiero-${rango}.csv`, [
      ['Tipo', 'Detalle', 'Valor'],
      ['Ingresos mes', '', String(metricas?.ingresosMes ?? 0)],
      ['Pendientes cobro', '', String(metricas?.pendientesCobro ?? 0)],
      ...ingresosSemana.map((d) => ['Ingreso día', d.name, String(d.ingresos)]),
      ...morosos.map((m) => ['Moroso', m.nombre, String(m.deuda)]),
    ]);
    toast.success('Reporte exportado');
  }

  const kpis = [
    {
      label: 'Ingresos mensuales',
      val: metricas?.ingresosMes ?? 0,
      icon: DollarSign,
      trend: metricas?.tendenciaIngresos ?? '—',
      color: 'text-brand-primario',
      money: true,
    },
    {
      label: 'Proyección cierre',
      val: metricas?.proyeccionCierre ?? 0,
      icon: TrendingUp,
      trend: 'Estimado',
      color: 'text-exito',
      money: true,
    },
    {
      label: 'Pendientes de cobro',
      val: metricas?.pendientesCobro ?? 0,
      icon: Clock,
      trend: morosos.length ? `${morosos.length} casos` : 'Al día',
      color: 'text-peligro',
      money: true,
    },
    {
      label: 'Retención clientes',
      val: metricas?.retencionClientes ?? '—',
      icon: Users,
      trend: metricas?.insight?.titulo ?? '—',
      color: 'text-info',
      money: false,
    },
  ];

  return (
    <div className="space-y-8 pb-24 max-w-7xl mx-auto">
      <SEO title="Reportes Financieros | GymCRM Pro" description="Análisis de ingresos y mora" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-5xl font-black italic uppercase tracking-tighter">
            Wealth <span className="text-brand-terciario">Analytics</span>
          </h1>
          <p className="text-[10px] font-bold uppercase tracking-[0.4em] opacity-30 mt-1">
            Análisis de rendimiento y salud financiera
          </p>
        </div>
        <button
          type="button"
          onClick={exportarExcel}
          className="px-6 py-3 rounded-xl bg-white/5 text-white border border-white/10 text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all flex items-center gap-3"
        >
          <Download size={16} /> Exportar CSV
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpis.map((m) => (
          <GlassCard key={m.label} className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div
                className={`w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center ${m.color}`}
              >
                <m.icon size={20} />
              </div>
              <span className="text-[9px] font-black uppercase tracking-widest opacity-30 max-w-[120px] truncate">
                {m.trend}
              </span>
            </div>
            <p className="text-[9px] font-black uppercase opacity-40 mb-1">{m.label}</p>
            <p className="text-2xl font-black italic">
              {m.money && typeof m.val === 'number' ? formatearMoneda(m.val) : m.val}
            </p>
          </GlassCard>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8">
          <GlassCard className="p-8 h-full">
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center gap-3">
                <TrendingUp className="text-brand-primario" size={20} />
                <h3 className="text-xs font-black uppercase tracking-widest">
                  Flujo de ingresos por día
                </h3>
              </div>
              <select
                value={rango}
                onChange={(e) => setRango(e.target.value as RangoReporte)}
                className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-[10px] font-bold outline-none"
              >
                <option value="7d">Últimos 7 días</option>
                <option value="30d">Últimos 30 días</option>
                <option value="90d">Últimos 90 días</option>
              </select>
            </div>
            <div className="h-[300px] w-full">
              {mounted && !isLoading && (
                <SafeResponsiveContainer height="100%">
                  <AreaChart data={ingresosSemana}>
                    <defs>
                      <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#E8FF00" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#E8FF00" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: '#ffffff40' }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: '#ffffff40' }}
                      tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0A0A0B',
                        border: '1px solid #ffffff10',
                        borderRadius: '16px',
                      }}
                      formatter={(v) => [formatearMoneda(Number(v ?? 0)), 'Ingresos']}
                    />
                    <Area
                      type="monotone"
                      dataKey="ingresos"
                      stroke="#E8FF00"
                      strokeWidth={3}
                      fill="url(#colorIngresos)"
                    />
                  </AreaChart>
                </SafeResponsiveContainer>
              )}
              {isLoading && (
                <div className="h-full flex items-center justify-center text-[10px] font-black uppercase opacity-30">
                  Cargando…
                </div>
              )}
            </div>
          </GlassCard>
        </div>

        <div className="lg:col-span-4">
          <GlassCard className="p-8 h-full flex flex-col">
            <h3 className="text-xs font-black uppercase tracking-widest mb-10">
              Distribución de pagos
            </h3>
            <div className="h-[250px] w-full shrink-0">
              {mounted && !isLoading && metodos.length > 0 && (
                <SafeResponsiveContainer height={250} minHeight={250}>
                  <PieChart>
                    <Pie
                      data={metodos}
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="monto"
                      nameKey="name"
                    >
                      {metodos.map((_, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v, _n, p) => {
                        const row = p?.payload as { name?: string; monto?: number; value?: number };
                        return [
                          `${row?.value ?? 0}% · ${formatearMoneda(Number(row?.monto ?? v ?? 0))}`,
                          row?.name ?? '',
                        ];
                      }}
                    />
                  </PieChart>
                </SafeResponsiveContainer>
              )}
              {isLoading && (
                <div className="h-full flex items-center justify-center text-[10px] font-black uppercase opacity-30">
                  Cargando gráfica…
                </div>
              )}
              {!isLoading && metodos.length === 0 && (
                <p className="text-center text-[10px] uppercase opacity-30 py-20">Sin pagos en el rango</p>
              )}
            </div>
            <div className="space-y-3 pt-6 border-t border-white/5">
              {metodos.map((item, i) => (
                <div key={item.name} className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                    <span className="text-[10px] font-bold uppercase opacity-60">{item.name}</span>
                  </div>
                  <span className="text-xs font-black">{item.value}%</span>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>

      <MorososTabla morosos={morosos} cargando={isLoading} />
    </div>
  );
}
