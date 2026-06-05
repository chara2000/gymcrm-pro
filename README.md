# 🏋️‍♂️ GymCRM Pro - Luxury Precision ERP/CRM

**GymCRM Pro** es una plataforma de gestión integral para gimnasios de alto rendimiento, diseñada con una estética de vanguardia ("Luxury Precision") y una arquitectura modular robusta. Combina las capacidades de un CRM avanzado con las funciones críticas de un ERP financiero y operativo.

## 🚀 Módulos Principales

El sistema está dividido en 12 módulos estratégicos integrados:

- **💳 Membresías & Planes**: Gestión de suscripciones, renovaciones automáticas y planes comerciales.
* **🏧 Finanzas & Caja**: Control total de ingresos, arqueo de caja diario y flujo de efectivo.
* **🧾 Gastos & Facturación**: Registro de egresos y emisión de comprobantes legales.
* **🎟️ Asistencia QR**: Validación de acceso mediante escaneo de códigos QR en tiempo real.
* **🏗️ Constructor de Rutinas**: Herramienta visual de arrastrar y soltar para planes de entrenamiento.
* **📋 Catálogo de Ejercicios**: Biblioteca multimedia de movimientos clasificados por grupo muscular.
* **📊 Business Intelligence**: Análisis de datos, reportes financieros y KPIs de retención.
* **📦 Inventario**: Control de stock de suplementos, suministros y activos fijos.
* **🔔 Smart Alerts**: Sistema de notificaciones prioritarias para el staff y administración.
* **👟 Gestión de Entrenadores**: Perfiles de staff, especialidades y asignación de clientes.

## 🛠️ Stack Tecnológico

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS.
- **Backend**: Supabase (PostgreSQL, Auth, Storage, Realtime).
- **Estado & Datos**: Zustand, TanStack Query (React Query).
- **Animaciones**: Framer Motion.
- **UI Components**: Shadcn UI, Lucide Icons.

## 📂 Arquitectura

El proyecto sigue un diseño modular bajo el directorio `src/modules/`, facilitando la escalabilidad y el mantenimiento independiente de cada área del negocio.

```text
src/
 ├── app/             # Rutas y layouts (Next.js)
 ├── modules/         # Lógica central por dominio (ERP Modules)
 │    ├── [modulo]/
 │    │    ├── components/
 │    │    ├── services/
 │    │    ├── hooks/
 │    │    └── types/
 ├── store/           # Estado global (Zustand)
 └── lib/             # Utilidades y configuración de terceros (Supabase)
```

## 🚦 Primeros Pasos

1. Clonar el repositorio.
2. Instalar dependencias: `npm install`.
3. Configurar variables de entorno en `.env.local` (Supabase URL & Anon Key).
4. Ejecutar en desarrollo: `npm run dev`.

---
*Desarrollado con precisión para el éxito fitness.*
