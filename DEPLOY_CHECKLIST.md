# GymCRM — Checklist de despliegue a producción

Proyecto Supabase: `qvokalqntezwnmtbiygn`  
URL API: `https://qvokalqntezwnmtbiygn.supabase.co`

---

## 1. Seguridad (hacer ANTES del deploy)

- [ ] **Rotar** `SUPABASE_SERVICE_ROLE_KEY` en [Supabase → Settings → API](https://supabase.com/dashboard/project/qvokalqntezwnmtbiygn/settings/api) si `.env` o `credentials.json` estuvieron en Git/remoto.
- [ ] **Regenerar keystore Android** si `gymcrm.keystore` estuvo en Git/remoto (nuevo keystore = nueva app en Play Store o misma si guardaste el alias).
- [ ] Confirmar que `.env`, `credentials.json` y `*.keystore` **no** están en el historial remoto (`git log --all -- .env`).

---

## 2. Supabase Auth → URL Configuration

Dashboard: **Authentication → URL Configuration**

| Campo | Valor (reemplaza `TU_DOMINIO`) |
|-------|--------------------------------|
| **Site URL** | `https://TU_DOMINIO` (ej. `https://gymcrm.vercel.app`) |
| **Redirect URLs** | Ver lista abajo |

**Redirect URLs** (añadir todas):

```
https://TU_DOMINIO/auth/callback
https://TU_DOMINIO/actualizar-contrasena
https://TU_DOMINIO/recuperar-contrasena
https://TU_DOMINIO/cambiar-password
http://localhost:3000/auth/callback
http://localhost:3000/actualizar-contrasena
```

Para desarrollo móvil (Expo):

```
exp://127.0.0.1:8081
exp://localhost:8081
gymcrmmobile://
```

---

## 3. Web — Vercel (`gymcrm-pro`)

### Conectar repositorio

1. Importar repo en [vercel.com](https://vercel.com).
2. **Root Directory:** `gymcrm-pro` (si monorepo) o raíz si repo solo web.
3. Framework: **Next.js** (detectado automáticamente).

### Variables de entorno (Production)

| Variable | Dónde obtenerla |
|----------|-----------------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://qvokalqntezwnmtbiygn.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API → `anon` `public` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → `service_role` (**solo servidor**) |
| `NEXT_PUBLIC_APP_URL` | URL final de Vercel, ej. `https://gymcrm.vercel.app` |

### Deploy

```bash
cd gymcrm-pro
npm run build   # verificar localmente antes
# Vercel: git push o vercel --prod
```

### Verificación post-deploy

- [ ] Login con usuario existente
- [ ] Recuperar contraseña (email llega y redirige a `/actualizar-contrasena`)
- [ ] Usuario con `requiere_cambio_password` → redirige a `/cambiar-password`
- [ ] Crear miembro/entrenador (API usa `service_role`)
- [ ] Habilitar acceso desde recepcionista

---

## 4. Móvil — EAS (`gymcrm-mobile`)

| Dato | Valor |
|------|-------|
| EAS Project ID | `f84cb814-bfcd-4c8b-8138-a7e2b01f64dd` |
| Android package | `com.zenithexcellence.crm` |
| Scheme | `gymcrmmobile` |
| Remote actual | `https://github.com/chara2000/gym-zenith.git` |

### Secrets (EAS)

```bash
cd gymcrm-mobile
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value "https://qvokalqntezwnmtbiygn.supabase.co"
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "TU_ANON_KEY"
```

### Build producción

```bash
eas build --platform android --profile production
# iOS cuando tengas cuenta Apple Developer:
# eas build --platform ios --profile production
```

### Submit (Play Store)

```bash
eas submit --platform android --profile production
```

Requisitos Android: cuenta Google Play, keystore (local seguro o EAS credentials).

### Verificación post-build

- [ ] Login por rol (miembro, entrenador, recepcionista, admin)
- [ ] Cambio obligatorio de contraseña en primer acceso
- [ ] Crear/editar clase (DateTimePicker sin `NaN:NaN`)
- [ ] Reservas y notificaciones
- [ ] Cola offline (medidas corporales)

---

## 5. Base de datos — migraciones

Confirmar en Supabase → **Database → Migrations** que están aplicadas (o ejecutar SQL del repo):

- `20260607_notificaciones_rls_secure.sql`
- `20260608_production_hardening.sql`
- Resto de `gymcrm-pro/supabase/migrations/` en orden cronológico

---

## 6. CI (opcional — monorepo)

El workflow está en `.github/workflows/ci.yml` (raíz `CRM GYM`).  
Requiere un repositorio Git en la carpeta padre con `gymcrm-pro/` y `gymcrm-mobile/` como subcarpetas.

---

## 7. Orden recomendado de despliegue

1. Rotar secretos si aplica  
2. Aplicar/verificar migraciones Supabase  
3. Configurar Auth URLs  
4. Deploy web (Vercel) + probar auth  
5. Configurar EAS Secrets  
6. `eas build` → QA en dispositivo  
7. `eas submit` a tiendas  

---

## Contacto de emergencia post-lanzamiento

- Logs web: Vercel → Functions / Runtime Logs  
- Logs Supabase: Dashboard → Logs (Auth, API, Postgres)  
- Auditoría: tabla `logs_auditoria` en Supabase
