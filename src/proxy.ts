import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  let response = NextResponse.next()

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
          Object.entries(headers).forEach(([name, value]) => {
            response.headers.set(name, value)
          })
        },
      },
    }
  )

  // Security Headers - Set them AFTER creating supabase client to avoid overwriting them during cookie setting
  response.headers.set('X-DNS-Prefetch-Control', 'on')
  response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('X-Frame-Options', 'SAMEORIGIN')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'origin-when-cross-origin')

  // Refrescar la sesión de manera segura para evitar caídas del servidor (fetch failed)
  let user = null
  try {
    const { data, error } = await supabase.auth.getUser()
    if (error) {
      console.warn('Advertencia al obtener usuario en proxy principal:', error.message)
    } else {
      user = data.user
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error)
    console.error('Error de red/conexión al verificar sesión en proxy principal:', errorMsg)
  }

  const path = request.nextUrl.pathname;

  const rutasPublicas = [
    '/',
    '/login',
    '/register',
    '/recuperar-contrasena',
    '/actualizar-contrasena',
    '/cambiar-password',
  ];
  const esRutaPublica =
    rutasPublicas.includes(path) || path.startsWith('/auth/');

  const esRutaProtegida = !esRutaPublica;

  if (!user && esRutaProtegida) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (user && esRutaProtegida && path !== '/cambiar-password') {
    try {
      const { data: perfilAuth } = await supabase
        .from('perfiles')
        .select('requiere_cambio_password')
        .eq('id', user.id)
        .maybeSingle();

      if (perfilAuth?.requiere_cambio_password) {
        return NextResponse.redirect(new URL('/cambiar-password', request.url))
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error)
      console.warn('No se pudo validar requiere_cambio_password:', errorMsg)
    }
  }

  // 2. RBAC dinámico
  if (user && esRutaProtegida) {
    const routePermissions: Record<string, string[]> = {
      '/configuracion': ['admin', 'super_admin'],
      '/comunicaciones': ['admin', 'super_admin', 'recepcionista'],
      '/reportes': ['admin', 'super_admin', 'recepcionista'],
      '/pagos/caja': ['admin', 'super_admin', 'recepcionista'],
      '/inventario': ['admin', 'super_admin', 'recepcionista'],
      '/entrenadores': ['admin', 'super_admin'],
      '/perfiles': ['admin', 'super_admin'],
    };

    const requiredRoles = Object.entries(routePermissions).find(([route]) => path.startsWith(route))?.[1];

    if (requiredRoles) {
      try {
        const { data: perfil, error: perfilError } = await supabase
          .from('perfiles')
          .select('rol')
          .eq('id', user.id)
          .single();

        if (perfilError || !perfil || !requiredRoles.includes(perfil.rol)) {
          const redirectUrl = new URL('/dashboard', request.url);
          redirectUrl.searchParams.set('error', 'unauthorized');
          return NextResponse.redirect(redirectUrl);
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error)
        console.error('Error de red al consultar el perfil del usuario en proxy:', errorMsg);
        // Si hay un error de conexión, redirigimos al dashboard indicando el problema
        const redirectUrl = new URL('/dashboard', request.url);
        redirectUrl.searchParams.set('error', 'connection_error');
        return NextResponse.redirect(redirectUrl);
      }
    }
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/|favicon.ico|manifest.json|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
