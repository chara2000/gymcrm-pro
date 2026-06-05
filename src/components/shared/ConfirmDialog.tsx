'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Trash2, ShieldAlert, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open, title, message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'danger',
  onConfirm, onCancel
}: ConfirmDialogProps) {
  const colors = {
    danger:  { border: 'border-red-500/20',  icon: 'bg-red-500/10 text-red-500',  btn: 'bg-red-500 hover:bg-red-400 text-white',  glow: 'shadow-[0_0_40px_rgba(239,68,68,0.15)]' },
    warning: { border: 'border-orange-500/20', icon: 'bg-orange-500/10 text-orange-400', btn: 'bg-orange-500 hover:bg-orange-400 text-white', glow: 'shadow-[0_0_40px_rgba(249,115,22,0.15)]' },
    info:    { border: 'border-brand-primario/20', icon: 'bg-brand-primario/10 text-brand-primario', btn: 'bg-brand-primario hover:bg-brand-primario/90 text-black', glow: 'shadow-[0_0_40px_rgba(212,255,0,0.12)]' },
  }[variant];

  const Icon = variant === 'danger' ? Trash2 : variant === 'warning' ? ShieldAlert : AlertTriangle;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
            className="absolute inset-0 bg-black/80 backdrop-blur-xl"
          />
          {/* Dialog */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className={`w-full max-w-sm relative z-10 rounded-[28px] bg-[#0d0d0d] border ${colors.border} p-8 ${colors.glow}`}
          >
            {/* Decorative top line */}
            <div className="absolute top-0 left-8 right-8 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-full" />

            {/* Close button */}
            <button
              onClick={onCancel}
              className="absolute top-4 right-4 w-8 h-8 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center text-white/30 hover:text-white hover:bg-white/10 transition-all"
            >
              <X size={14} />
            </button>

            <div className="flex flex-col items-center text-center gap-5">
              {/* Icon */}
              <motion.div
                initial={{ scale: 0, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.05 }}
                className={`w-16 h-16 rounded-[20px] border ${colors.border} ${colors.icon} flex items-center justify-center`}
              >
                <Icon size={28} />
              </motion.div>

              {/* Text */}
              <div>
                <p className="text-[8px] font-black uppercase tracking-[0.4em] text-white/25 mb-2">Confirmación requerida</p>
                <h3 className="text-xl font-black italic uppercase tracking-tighter text-white mb-2">{title}</h3>
                <p className="text-sm text-white/40 font-medium leading-relaxed">{message}</p>
              </div>

              {/* Actions */}
              <div className="flex gap-3 w-full mt-1">
                <button
                  onClick={onCancel}
                  className="flex-1 h-11 rounded-2xl bg-white/[0.04] border border-white/[0.08] text-white/50 text-[10px] font-black uppercase tracking-widest hover:bg-white/10 hover:text-white transition-all"
                >
                  {cancelLabel}
                </button>
                <button
                  onClick={onConfirm}
                  className={`flex-1 h-11 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all hover:scale-[1.02] active:scale-95 ${colors.btn}`}
                >
                  {confirmLabel}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// Hook to use the confirm dialog imperatively
export function useConfirm() {
  const [state, setState] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    variant?: 'danger' | 'warning' | 'info';
    resolve?: (val: boolean) => void;
  }>({ open: false, title: '', message: '' });

  const confirm = useCallback((opts: {
    title: string;
    message: string;
    confirmLabel?: string;
    variant?: 'danger' | 'warning' | 'info';
  }): Promise<boolean> => {
    return new Promise((resolve) => {
      setState({ open: true, ...opts, resolve });
    });
  }, []);

  const handleConfirm = useCallback(() => {
    state.resolve?.(true);
    setState(s => ({ ...s, open: false }));
  }, [state]);

  const handleCancel = useCallback(() => {
    state.resolve?.(false);
    setState(s => ({ ...s, open: false }));
  }, [state]);

  const dialog = (
    <ConfirmDialog
      open={state.open}
      title={state.title}
      message={state.message}
      confirmLabel={state.confirmLabel}
      variant={state.variant}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    />
  );

  return { confirm, dialog };
}
