'use client'

import { cn } from '@/lib/utils'

type InputMontoProps = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  accent?: 'primario' | 'terciario' | 'peligro'
  className?: string
  id?: string
  min?: number
  disabled?: boolean
}

const accentStyles = {
  primario: {
    prefix: 'text-brand-primario border-white/10',
    focus: 'focus-within:border-brand-primario/50 focus-within:shadow-[0_0_0_4px_rgba(193,244,41,0.06)]',
  },
  terciario: {
    prefix: 'text-brand-terciario border-white/10',
    focus: 'focus-within:border-brand-terciario/50 focus-within:shadow-[0_0_0_4px_rgba(45,212,191,0.08)]',
  },
  peligro: {
    prefix: 'text-peligro border-white/10',
    focus: 'focus-within:border-peligro/40 focus-within:shadow-[0_0_0_4px_rgba(255,23,68,0.08)]',
  },
}

export function InputMonto({
  value,
  onChange,
  placeholder = '0',
  accent = 'primario',
  className,
  id,
  min = 0,
  disabled,
}: InputMontoProps) {
  const styles = accentStyles[accent]

  return (
    <div
      className={cn(
        'flex h-16 w-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] transition-all',
        styles.focus,
        disabled && 'opacity-50 pointer-events-none',
        className
      )}
    >
      <span
        className={cn(
          'flex shrink-0 items-center justify-center w-[3.25rem] border-r text-base font-black tabular-nums select-none',
          styles.prefix
        )}
        aria-hidden
      >
        $
      </span>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        step="any"
        disabled={disabled}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 bg-transparent px-4 text-lg font-black text-white outline-none placeholder:text-white/25 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
    </div>
  )
}
