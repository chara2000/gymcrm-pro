import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  inventoryService,
  type Producto,
  type ProductoInput,
} from '@/modules/inventory/services/inventoryService';
import type { FiltrosInventario } from '@/modules/inventory/constants';
import { toast } from 'sonner';

export function useProductos(gimnasioId: string, filtros?: FiltrosInventario) {
  return useQuery({
    queryKey: ['productos', gimnasioId, filtros],
    queryFn: () => inventoryService.getProductos(gimnasioId, false, filtros),
    enabled: !!gimnasioId,
  });
}

export function useMetricasInventario(gimnasioId: string) {
  return useQuery({
    queryKey: ['inventario-metricas', gimnasioId],
    queryFn: () => inventoryService.getMetricas(gimnasioId),
    enabled: !!gimnasioId,
  });
}

export function useCategoriasInventario(gimnasioId: string) {
  return useQuery({
    queryKey: ['inventario-categorias', gimnasioId],
    queryFn: () => inventoryService.getResumenCategorias(gimnasioId),
    enabled: !!gimnasioId,
  });
}

export function useHistorialMovimientos(gimnasioId: string) {
  return useQuery({
    queryKey: ['inventario-movimientos', gimnasioId],
    queryFn: () => inventoryService.getHistorialMovimientos(gimnasioId),
    enabled: !!gimnasioId,
  });
}

function invalidarInventario(qc: ReturnType<typeof useQueryClient>, gimnasioId: string) {
  qc.invalidateQueries({ queryKey: ['productos', gimnasioId] });
  qc.invalidateQueries({ queryKey: ['inventario-metricas', gimnasioId] });
  qc.invalidateQueries({ queryKey: ['inventario-categorias', gimnasioId] });
  qc.invalidateQueries({ queryKey: ['inventario-movimientos', gimnasioId] });
}

export function useCrearProducto(gimnasioId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<ProductoInput, 'gimnasio_id'>) =>
      inventoryService.crearProducto({ ...input, gimnasio_id: gimnasioId }),
    onSuccess: () => {
      invalidarInventario(qc, gimnasioId);
      toast.success('Producto creado correctamente');
    },
    onError: (err: Error) => toast.error(err.message || 'Error al crear producto'),
  });
}

export function useActualizarProducto(gimnasioId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: { id: string } & Partial<ProductoInput>) =>
      inventoryService.actualizarProducto(id, gimnasioId, input),
    onSuccess: () => {
      invalidarInventario(qc, gimnasioId);
      toast.success('Producto actualizado');
    },
    onError: (err: Error) => toast.error(err.message || 'Error al actualizar'),
  });
}

export function useDesactivarProducto(gimnasioId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => inventoryService.desactivarProducto(id, gimnasioId),
    onSuccess: () => {
      invalidarInventario(qc, gimnasioId);
      toast.success('Producto eliminado del catálogo');
    },
    onError: (err: Error) => toast.error(err.message || 'Error al eliminar'),
  });
}

export function useAjustarStock(gimnasioId: string, usuarioId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      producto_id: string;
      tipo: 'entrada' | 'salida';
      cantidad: number;
      motivo: string;
    }) =>
      inventoryService.ajustarStock({
        gimnasio_id: gimnasioId,
        usuario_id: usuarioId,
        ...payload,
      }),
    onSuccess: () => {
      invalidarInventario(qc, gimnasioId);
      toast.success('Stock actualizado');
    },
    onError: (err: Error) => toast.error(err.message || 'Error al ajustar stock'),
  });
}

export function useRegistrarVenta() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: inventoryService.registrarVenta,
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['productos', vars.gimnasio_id] });
      qc.invalidateQueries({ queryKey: ['inventario-metricas', vars.gimnasio_id] });
      qc.invalidateQueries({ queryKey: ['inventario-movimientos', vars.gimnasio_id] });
      qc.invalidateQueries({ queryKey: ['caja-activa'] });
      qc.invalidateQueries({ queryKey: ['resumen-financiero'] });
      toast.success('Venta registrada correctamente', {
        description: 'Stock actualizado y movimiento de caja si hay sesión abierta.',
      });
    },
    onError: (err: Error) => toast.error(err.message || 'Error al procesar la venta'),
  });
}

export type { Producto };
