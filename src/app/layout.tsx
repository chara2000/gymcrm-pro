import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "GymCRM Pro — CRM de Gimnasios de Clase Mundial",
  description: "La plataforma más poderosa para la administración de gimnasios. Gestiona miembros, pagos, clases y más desde un solo lugar.",
  manifest: "/manifest.json",
  keywords: ["CRM gimnasio", "gestión gym", "administración fitness", "software gimnasio Colombia"],
  openGraph: {
    title: "GymCRM Pro",
    description: "CRM de Gimnasios de Clase Mundial",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

import QueryProvider from "@/providers/QueryProvider";
import { AuthProvider } from "@/providers/AuthProvider";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;500;700;900&family=JetBrains+Mono:wght@400;600&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
      </head>
      <body suppressHydrationWarning>
        <QueryProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </QueryProvider>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: 'var(--bg-overlay)',
              border: '1px solid var(--borde-fuerte)',
              color: 'var(--texto-primario)',
              fontFamily: 'var(--fuente-cuerpo)',
            },
          }}
        />
      </body>
    </html>
  );
}
