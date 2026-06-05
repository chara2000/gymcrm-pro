'use client';

import { useEffect, useId, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PremiumModalProps {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  subtitulo?: string;
  children: React.ReactNode;
  ancho?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
}

const anchos = {
  sm: 'max-w-md',
  md: 'max-w-2xl',
  lg: 'max-w-4xl',
  xl: 'max-w-5xl',
  '2xl': 'max-w-7xl',
  full: 'max-w-[95vw]',
};

export function PremiumModal({ abierto, onCerrar, titulo, subtitulo, children, ancho = 'md' }: PremiumModalProps) {
  const tituloId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const cerrarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!abierto) return;

    const prev = document.activeElement as HTMLElement | null;
    cerrarRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCerrar();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;

      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      prev?.focus();
    };
  }, [abierto, onCerrar]);

  return (
    <AnimatePresence>
      {abierto && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCerrar}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            aria-hidden="true"
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={tituloId}
            aria-describedby={subtitulo ? `${tituloId}-desc` : undefined}
            initial={{ opacity: 0, scale: 0.9, y: 20, rotateX: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20, rotateX: 10 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={cn(
              "relative w-full overflow-hidden rounded-[40px] border border-white/10 bg-zinc-900/50 backdrop-blur-3xl shadow-[0_0_100px_rgba(0,0,0,0.5)]",
              anchos[ancho]
            )}
            style={{ perspective: '1000px' }}
          >
            <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-brand-primario/5 to-transparent pointer-events-none" />

            <div className="relative z-10 p-6 sm:p-10 lg:p-14">
              <div className="flex items-start justify-between mb-8 sm:mb-10">
                <div>
                  <h2 id={tituloId} className="text-3xl lg:text-4xl font-black italic uppercase tracking-tighter text-white mb-2">
                    {titulo}
                  </h2>
                  {subtitulo && (
                    <p id={`${tituloId}-desc`} className="text-white/40 text-sm font-bold uppercase tracking-widest">{subtitulo}</p>
                  )}
                </div>
                <button
                  ref={cerrarRef}
                  type="button"
                  onClick={onCerrar}
                  aria-label="Cerrar modal"
                  className="p-3 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all group"
                >
                  <X size={20} className="text-white/40 group-hover:text-white transition-colors" />
                </button>
              </div>

              <div className="relative">
                {children}
              </div>
            </div>

            <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-brand-primario/20 to-transparent" />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
