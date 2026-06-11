'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import { useState } from 'react';

const ReactQueryDevtools = dynamic(
  () =>
    import('@tanstack/react-query-devtools').then((mod) => mod.ReactQueryDevtools),
  { ssr: false }
);

export default function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Datos se consideran frescos por 5 minutos → 0 viajes innecesarios a la DB
            staleTime: 1000 * 60 * 5,
            // Cache permanece en memoria 30 minutos tras quedar sin suscriptores
            gcTime: 1000 * 60 * 30,
            // No re-pedir al enfocar la ventana (evita spam en cambios de pestaña)
            refetchOnWindowFocus: false,
            // Sí refrescar cuando el usuario vuelve a conectarse a internet
            refetchOnReconnect: true,
            // Reintentar 2 veces en caso de error de red
            retry: 2,
            retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10000),
          },
        },
      })
  );

  const isDev = process.env.NODE_ENV === 'development';

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {isDev ? <ReactQueryDevtools initialIsOpen={false} /> : null}
    </QueryClientProvider>
  );
}
