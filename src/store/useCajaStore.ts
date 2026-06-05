import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface CajaState {
  cajaActivaId: string | null
  estaAbierta: boolean
  montoApertura: number
  abiertaPor: string | null
  
  // Acciones
  setCajaActiva: (id: string | null, monto: number, usuarioId: string | null) => void
  cerrarCaja: () => void
}

export const useCajaStore = create<CajaState>()(
  persist(
    (set) => ({
      cajaActivaId: null,
      estaAbierta: false,
      montoApertura: 0,
      abiertaPor: null,

      setCajaActiva: (id, monto, usuarioId) => set({ 
        cajaActivaId: id, 
        estaAbierta: !!id, 
        montoApertura: monto,
        abiertaPor: usuarioId
      }),
      
      cerrarCaja: () => set({ 
        cajaActivaId: null, 
        estaAbierta: false, 
        montoApertura: 0,
        abiertaPor: null
      }),
    }),
    {
      name: 'gymcrm-caja-storage',
    }
  )
)
