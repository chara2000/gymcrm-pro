'use client'

/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect */

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Users, Zap, FileText, LayoutDashboard, Calendar, CreditCard, Package, BarChart3, User } from 'lucide-react'
import { crearClienteSupabase } from '@/lib/supabase/cliente'

const ACCIONES_RAPIDAS = [
  { id: 'nuevo-miembro', label: 'Nuevo miembro', href: '/miembros/nuevo', icono: Users, grupo: 'Acciones' },
  { id: 'nuevo-pago', label: 'Registrar pago', href: '/pagos/nuevo', icono: CreditCard, grupo: 'Acciones' },
]

const PAGINAS = [
  { id: 'dashboard', label: 'Dashboard', href: '/dashboard', icono: LayoutDashboard, grupo: 'Páginas' },
  { id: 'miembros', label: 'Miembros', href: '/miembros', icono: Users, grupo: 'Páginas' },
  { id: 'clases', label: 'Clases', href: '/clases', icono: Calendar, grupo: 'Páginas' },
  { id: 'pagos', label: 'Pagos', href: '/pagos', icono: CreditCard, grupo: 'Páginas' },
  { id: 'inventario', label: 'Inventario', href: '/inventario', icono: Package, grupo: 'Páginas' },
  { id: 'reportes', label: 'Reportes', href: '/reportes', icono: BarChart3, grupo: 'Páginas' },
]

interface ResultadoBusqueda {
  id: string
  label: string
  href: string
  icono: React.ElementType
  grupo: string
  subtitulo?: string
}

interface CommandPaletteProps {
  abierto: boolean
  onCerrar: () => void
}

export default function CommandPalette({ abierto, onCerrar }: CommandPaletteProps) {
  const router = useRouter()
  const [consulta, setConsulta] = useState('')
  const [indiceActivo, setIndiceActivo] = useState(0)
  const [resultadosMiembros, setResultadosMiembros] = useState<ResultadoBusqueda[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const supabase = crearClienteSupabase()

  const todosPaticos = [...ACCIONES_RAPIDAS, ...PAGINAS]
  
  const resultadosEstaticos = consulta.trim()
    ? todosPaticos.filter(r => r.label.toLowerCase().includes(consulta.toLowerCase()))
    : todosPaticos

  const resultados: ResultadoBusqueda[] = [...resultadosEstaticos, ...resultadosMiembros]

  // Buscar miembros en Supabase
  useEffect(() => {
    if (consulta.length < 2) {
      setResultadosMiembros([])
      return
    }

    const buscarMiembros = async () => {
      try {
        const { data, error } = await supabase
          .from('miembros')
          .select('id, perfiles:perfiles!miembros_perfil_id_fkey(nombre_completo, email)')
          .limit(20)
        
        if (error) throw error;
        
        if (data) {
          const termino = consulta.trim().toLowerCase()
          setResultadosMiembros(
            data
              .filter((m: any) => {
                const perfil = Array.isArray(m.perfiles) ? m.perfiles[0] : m.perfiles
                return perfil?.nombre_completo?.toLowerCase().includes(termino)
              })
              .slice(0, 5)
              .map((m: any) => {
                const perfil = Array.isArray(m.perfiles) ? m.perfiles[0] : m.perfiles
                return {
                  id: m.id,
                  label: perfil?.nombre_completo || 'Desconocido',
                  subtitulo: perfil?.email || '',
                  href: `/miembros/${m.id}`,
                  icono: User,
                  grupo: 'Miembros'
                }
              })
          )
        }
      } catch {
        setResultadosMiembros([])
      }
    }

    const timeout = setTimeout(buscarMiembros, 300)
    return () => clearTimeout(timeout)
  }, [consulta, supabase])

  const grupos = [...new Set(resultados.map(r => r.grupo))]

  useEffect(() => {
    if (abierto) {
      setTimeout(() => inputRef.current?.focus(), 50)
      setConsulta('')
      setIndiceActivo(0)
    }
  }, [abierto])

  const navegar = useCallback((href: string) => {
    router.push(href)
    onCerrar()
  }, [router, onCerrar])

  useEffect(() => {
    function manejarTecla(e: KeyboardEvent) {
      if (!abierto) return
      if (e.key === 'Escape') { onCerrar(); return }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setIndiceActivo(i => Math.min(i + 1, resultados.length - 1))
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setIndiceActivo(i => Math.max(i - 1, 0))
      }
      if (e.key === 'Enter' && resultados[indiceActivo]) {
        navegar(resultados[indiceActivo].href)
      }
    }
    window.addEventListener('keydown', manejarTecla)
    return () => window.removeEventListener('keydown', manejarTecla)
  }, [abierto, resultados, indiceActivo, navegar, onCerrar])

  // Índice global para el ítem activo
  let contadorGlobal = 0

  return (
    <AnimatePresence>
      {abierto && (
        <>
          {/* Overlay */}
          <motion.div
            className="fixed inset-0 z-50"
            style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCerrar}
          />

          {/* Panel */}
          <motion.div
            className="fixed top-24 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg mx-4 rounded-2xl overflow-hidden shadow-2xl"
            style={{
              background: 'var(--bg-overlay)',
              border: '1px solid var(--borde-fuerte)',
            }}
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Input */}
            <div className="flex items-center gap-3 px-4 py-3.5"
              style={{ borderBottom: '1px solid var(--borde-default)' }}>
              <Search size={18} style={{ color: 'var(--texto-terciario)' }} />
              <input
                ref={inputRef}
                type="text"
                value={consulta}
                onChange={e => { setConsulta(e.target.value); setIndiceActivo(0) }}
                placeholder="Buscar miembros, páginas, acciones..."
                className="flex-1 bg-transparent text-sm outline-none"
                style={{
                  color: 'var(--texto-primario)',
                  fontFamily: 'var(--fuente-cuerpo)',
                }}
              />
              <kbd className="text-xs px-1.5 py-0.5 rounded shrink-0"
                style={{
                  background: 'var(--bg-sutil)',
                  border: '1px solid var(--borde-fuerte)',
                  color: 'var(--texto-terciario)',
                  fontFamily: 'var(--fuente-mono)',
                }}>
                ESC
              </kbd>
            </div>

            {/* Resultados */}
            <div className="max-h-80 overflow-y-auto py-2">
              {resultados.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <FileText size={32} className="mx-auto mb-2" style={{ color: 'var(--texto-terciario)' }} />
                  <p className="text-sm" style={{ color: 'var(--texto-terciario)' }}>
                    Sin resultados para &ldquo;{consulta}&rdquo;
                  </p>
                </div>
              ) : (
                grupos.map(grupo => {
                  const itemsGrupo = resultados.filter(r => r.grupo === grupo)
                  return (
                    <div key={grupo}>
                      <p className="px-4 py-1 text-xs font-semibold uppercase tracking-widest"
                        style={{ color: 'var(--texto-terciario)' }}>
                        {grupo}
                      </p>
                      {itemsGrupo.map(item => {
                        const Icono = item.icono
                        const estaActivo = indiceActivo === contadorGlobal
                        contadorGlobal++
                        return (
                          <button
                            key={item.id}
                            onClick={() => navegar(item.href)}
                            className="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors"
                            style={{
                              background: estaActivo ? 'rgba(232,255,0,0.08)' : 'transparent',
                              color: estaActivo ? 'var(--brand-primario)' : 'var(--texto-primario)',
                            }}
                          >
                            <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                              style={{
                                background: estaActivo ? 'rgba(232,255,0,0.15)' : 'var(--bg-sutil)',
                                color: estaActivo ? 'var(--brand-primario)' : 'var(--texto-secundario)',
                              }}>
                              <Icono size={14} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{item.label}</p>
                              {item.subtitulo && (
                                <p className="text-xs truncate" style={{ color: 'var(--texto-terciario)' }}>
                                  {item.subtitulo}
                                </p>
                              )}
                            </div>
                            {estaActivo && (
                              <div className="flex items-center gap-1">
                                <Zap size={12} style={{ color: 'var(--brand-primario)' }} />
                              </div>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )
                })
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-4 py-2 text-xs"
              style={{
                borderTop: '1px solid var(--borde-default)',
                color: 'var(--texto-terciario)',
                fontFamily: 'var(--fuente-mono)',
              }}>
              <span>↑↓ navegar</span>
              <span>↵ abrir</span>
              <span>ESC cerrar</span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
