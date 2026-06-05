import { z } from 'zod';

/**
 * Esquemas de Validación con Zod
 */
export const schemas = {
  miembro: z.object({
    nombre_completo: z.string().min(3).max(100).trim(),
    email: z.string().email(),
    telefono: z.string().min(7).max(15).regex(/^[0-9+ ]+$/),
    rol: z.enum(['administrador', 'recepcionista', 'entrenador', 'cliente']).default('cliente'),
  }),
  pago: z.object({
    monto: z.number().positive(),
    metodo_pago: z.string(),
    miembro_id: z.string().uuid(),
  }),
  inventario: z.object({
    nombre: z.string().min(2),
    precio: z.number().nonnegative(),
    stock: z.number().int(),
  })
};

/**
 * Utilidades de Sanitización
 */
export const securityUtils = {
  /**
   * Sanitiza strings para prevenir XSS básico
   */
  sanitizeString(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  /**
   * Limpia objetos de forma recursiva
   */
  sanitizeObject(obj: any): any {
    if (typeof obj !== 'object' || obj === null) {
      return typeof obj === 'string' ? this.sanitizeString(obj) : obj;
    }
    
    const sanitized: any = Array.isArray(obj) ? [] : {};
    for (const key in obj) {
      sanitized[key] = this.sanitizeObject(obj[key]);
    }
    return sanitized;
  }
};
