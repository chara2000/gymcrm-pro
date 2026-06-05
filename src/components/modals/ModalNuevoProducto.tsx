'use client'

import { ModalProductoForm } from '@/components/inventory/ModalProductoForm'
import { useAuthStore } from '@/store/useAuthStore'

interface ModalNuevoProductoProps {
  abierto: boolean
  onCerrar: () => void
  onExito?: () => void
}

/** @deprecated Usar ModalProductoForm — wrapper de compatibilidad */
export function ModalNuevoProducto({ abierto, onCerrar, onExito }: ModalNuevoProductoProps) {
  const { perfil } = useAuthStore()
  return (
    <ModalProductoForm
      abierto={abierto}
      onCerrar={onCerrar}
      onExito={onExito}
      gimnasioId={perfil?.gimnasio_id || ''}
    />
  )
}
