/**
 * Genera una contraseña temporal segura para altas con service_role.
 * Nunca mostrar el valor devuelto en toasts ni logs de cliente.
 */
export function generarPasswordTemporal(length = 16): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%'
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}
