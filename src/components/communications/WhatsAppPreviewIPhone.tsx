'use client';

import { useEffect, useState } from 'react';
import { Battery, Signal, Wifi, ChevronLeft, Video, Phone, Zap } from 'lucide-react';

type Props = {
  nombreGym: string;
  mensaje: string;
  className?: string;
};

function formatHora(date: Date) {
  return new Intl.DateTimeFormat('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(date)
    .replace(/\u00A0/g, ' ')
    .trim();
}

/** Vista previa estilo WhatsApp dentro de marco iPhone 14 Pro Max (escala ~68%) */
export function WhatsAppPreviewIPhone({ nombreGym, mensaje, className }: Props) {
  const [hora, setHora] = useState('--:--');

  useEffect(() => {
    setHora(formatHora(new Date()));
  }, []);

  return (
    <div className={className}>
      <div
        className="relative mx-auto select-none"
        style={{
          width: 293,
          height: 634,
        }}
      >
        {/* Marco exterior — titanio */}
        <div
          className="absolute inset-0 rounded-[52px] p-[10px] shadow-[0_0_0_1px_rgba(255,255,255,0.15),0_25px_80px_rgba(15,23,42,0.2),inset_0_0_0_1px_rgba(255,255,255,0.15)]"
          style={{
            background: 'linear-gradient(145deg, #f8fafc 0%, #e2e8f0 35%, #cbd5e1 70%, #f8fafc 100%)',
          }}
        >
          {/* Botones laterales */}
          <div className="absolute -left-[2px] top-[108px] w-[3px] h-7 rounded-l-sm bg-[#4a4a4e]" aria-hidden />
          <div className="absolute -left-[2px] top-[156px] w-[3px] h-12 rounded-l-sm bg-[#4a4a4e]" aria-hidden />
          <div className="absolute -left-[2px] top-[208px] w-[3px] h-12 rounded-l-sm bg-[#4a4a4e]" aria-hidden />
          <div className="absolute -right-[2px] top-[172px] w-[3px] h-16 rounded-r-sm bg-[#4a4a4e]" aria-hidden />

          {/* Pantalla */}
          <div className="relative w-full h-full rounded-[42px] overflow-hidden bg-slate-100">
            {/* Dynamic Island */}
            <div className="absolute top-[10px] left-1/2 -translate-x-1/2 z-30 w-[84px] h-[26px] bg-slate-200 rounded-full shadow-[inset_0_0_0_1px_rgba(15,23,42,0.08)]" />

            {/* Status bar iOS */}
            <div className="relative z-20 flex items-center justify-between px-6 pt-[14px] pb-1 text-[10px] font-semibold text-slate-700 bg-white/90">
              <span className="w-12">{hora}</span>
              <span className="w-[84px]" />
              <div className="flex items-center gap-1 w-12 justify-end text-slate-700">
                <Signal size={11} strokeWidth={2.5} />
                <Wifi size={11} strokeWidth={2.5} />
                <Battery size={14} strokeWidth={2.5} />
              </div>
            </div>

            {/* App WhatsApp */}
            <div className="absolute inset-0 top-[36px] flex flex-col bg-[#eef4f8]">
              {/* Header chat */}
              <div className="flex items-center gap-2 px-3 py-3 bg-white border-b border-slate-200 shrink-0 shadow-sm">
                <ChevronLeft size={20} className="text-slate-700 shrink-0" />
                <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 border border-emerald-200">
                  <Zap size={16} className="text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-slate-900 truncate leading-tight">
                    {nombreGym}
                  </p>
                  <p className="text-[10px] text-slate-500">en línea</p>
                </div>
                <div className="flex items-center gap-3 text-slate-600 pr-1 shrink-0">
                  <Video size={18} />
                  <Phone size={17} />
                </div>
              </div>

              {/* Fondo chat */}
              <div
                className="flex-1 overflow-y-auto px-3 py-4 flex flex-col"
                style={{
                  backgroundColor: '#f3f8fb',
                }}
              >
                <div className="self-center mb-3 px-2 py-0.5 rounded-full bg-white text-[9px] text-slate-500 uppercase tracking-wide shadow-sm">
                  Hoy
                </div>
                <div className="self-end max-w-[88%] relative">
                  <div
                    className="px-3 py-2 rounded-lg rounded-tr-none shadow-sm"
                    style={{
                      background: '#daf8d9',
                    }}
                  >
                    <p className="text-[13px] text-slate-900 whitespace-pre-wrap leading-snug break-words">
                      {mensaje || 'Tu mensaje aparecerá aquí...'}
                    </p>
                    <div className="flex items-center justify-end gap-1 mt-1">
                      <span className="text-[9px] text-slate-500">{hora}</span>
                      <span className="text-emerald-600 text-[10px] leading-none">✓✓</span>
                    </div>
                  </div>
                  <div
                    className="absolute -right-1 top-0 w-2 h-2 overflow-hidden"
                    aria-hidden
                  >
                    <div
                      className="w-2 h-2 rotate-45 translate-x-[-50%]"
                      style={{ background: '#daf8d9' }}
                    />
                  </div>
                </div>
              </div>

              {/* Barra inferior */}
              <div className="h-9 bg-white flex items-center justify-center shrink-0 shadow-inner">
                <div className="w-[100px] h-1 rounded-full bg-slate-300" />
              </div>
            </div>

            {/* Home indicator */}
            <div className="absolute bottom-[6px] left-1/2 -translate-x-1/2 z-30 w-[110px] h-[4px] rounded-full bg-white/90" />
          </div>
        </div>

        <p className="text-center text-[8px] font-black uppercase tracking-[0.35em] text-slate-500 mt-4">
          iPhone 14 Pro Max · Vista previa
        </p>
      </div>
    </div>
  );
}
