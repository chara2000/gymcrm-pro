import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function actualizarSesion(solicitud: NextRequest) {
  let respuesta = NextResponse.next({
    request: solicitud,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return solicitud.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value, options }) =>
            respuesta.cookies.set(name, value, options)
          )
          Object.entries(headers).forEach(([name, value]) => {
            respuesta.headers.set(name, value)
          })
        },
      },
    }
  )

  // Refrescar la sesión de manera segura para evitar caídas del servidor (fetch failed)
  let user = null
  try {
    const { data, error } = await supabase.auth.getUser()
    if (error) {
      console.warn('Advertencia al refrescar sesión en proxy (actualizarSesion):', error.message)
    } else {
      user = data.user
    }
  } catch (error: any) {
    console.error('Error de red/conexión al verificar sesión en proxy (actualizarSesion):', error?.message || error)
  }

  // Rutas protegidas — redirigir a login si no hay sesión
  const rutasProtegidas = ['/dashboard', '/miembros', '/clases', '/pagos', '/entrenamiento', '/inventario', '/comunicaciones', '/reportes', '/configuracion']
  const { pathname } = solicitud.nextUrl

  const esRutaProtegida = rutasProtegidas.some(ruta => pathname.startsWith(ruta))

  if (esRutaProtegida && !user) {
    const urlLogin = solicitud.nextUrl.clone()
    urlLogin.pathname = '/login'
    return NextResponse.redirect(urlLogin)
  }

  // Redirigir al dashboard si ya está autenticado y visita /login
  if ((pathname === '/login' || pathname === '/register') && user) {
    const urlDashboard = solicitud.nextUrl.clone()
    urlDashboard.pathname = '/dashboard'
    return NextResponse.redirect(urlDashboard)
  }

  // Redirigir / al dashboard o login
  if (pathname === '/') {
    const urlDestino = solicitud.nextUrl.clone()
    urlDestino.pathname = user ? '/dashboard' : '/login'
    return NextResponse.redirect(urlDestino)
  }

  return respuesta
}
