import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatearMoneda(valor: number | string | null | undefined) {
  // Supabase returns numeric types as strings; safely coerce to number
  const num = typeof valor === 'string' ? parseFloat(valor) : (valor ?? 0)
  if (isNaN(num)) return '$ 0'
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
  }).format(num)
}
