# Arquitectura

```
LugaresTuristicos/
├── src/                      App Ionic 8 + Angular 18 (standalone)
├── backend/                  API Express 5 + Mongoose 9
├── docs/                     API.md (contrato), AUDITORIA.md, ESTADO.md, SIGUIENTE.md, screenshots/
├── docker-compose.yml        mongo (27018) · api (interno :3000) · web (nginx :8080)
├── Dockerfile.web + nginx.conf   build de la app → nginx (SPA + proxy /api → api:3000)
└── .github/workflows/ci.yml  API (typecheck/test/build con Mongo) · App (lint/test/build) · Docker
```

## App (`src/app`)

| Carpeta | Contenido |
|---|---|
| `core/models` | Tipos del contrato: `usuario`, `lugar` (LugarInput/Resumen/Lugar/Comentario), `paginacion`, `categorias` (slug → etiqueta + icono) |
| `core/services` | `auth` (signals `user`, `isLoggedIn`, `isAdmin`; `restoreSession()` → `/auth/me`), `lugares` (HTTP), `favoritos` (Set en signal, toggle optimista), `storage`, `toast`, `theme` (clase `ion-palette-dark`), `confirmar`, `login-prompt` |
| `core/interceptors` | `authInterceptor` funcional: Bearer solo hacia `environment.apiUrl`; 401 con sesión → logout + `/login?returnUrl=` (ignora `/auth/login`, `/auth/registro`, `/auth/me`) |
| `core/guards` | `authGuard`, `adminGuard`, `guestGuard` (returnUrl validado) |
| `core/utils` | `mensajeDeError`, fechas relativas, `return-url` |
| `shared/components` | `lugar-card`, `rating-stars` (lectura/entrada), `mapa` (Leaflet con `import()` dinámico), `skeleton-card`, `empty-state`; directiva `img-fallback` |
| `features` | `tabs` (Explorar · Mapa · Favoritos · Perfil), `explorar`, `mapa`, `favoritos`, `perfil`, `lugar-detalle` (+ `resena-modal`), `lugar-form` (admin), `auth/login`, `auth/registro` |

Arranque (`main.ts`): `provideHttpClient(withInterceptors([authInterceptor]))`, `provideIonicAngular({ useSetInputAPI: true })`, router con `withComponentInputBinding()` y `APP_INITIALIZER` que restaura la sesión y carga favoritos.

Rutas: `/tabs/{explorar|mapa|favoritos|perfil}` (públicas), `/lugar/:id`, `/admin/lugares/nuevo` y `/admin/lugares/:id/editar` (adminGuard), `/login` y `/registro` (guestGuard).

## API (`backend/src`)

```
request → helmet → CORS (whitelist) → morgan → rate limit → express.json(10kb)
        → router → validate(zod) → requireAuth / requireRole('admin') → controller → modelo
        → errorHandler (AppError, ZodError→400, E11000→409, CastError→400, JSON→400, 500 sin stack)
```

| Carpeta | Responsabilidad |
|---|---|
| `config/env.ts` | Carga `.env` (`dotenv/config`) y valida con zod; sale con error si falta algo (`JWT_SECRET` ≥ 32) |
| `app.ts` / `server.ts` / `db.ts` | `createApp()` (usada por los tests), arranque y apagado ordenado, conexión Mongo |
| `middleware/` | `auth` (JWT HS256 + rol recargado de BD), `validate`, `error` |
| `routes/` → `controllers/` | `auth` (registro, login con hash señuelo, me), `lugares` (CRUD, mapa, reseñas), `usuarios` (favoritos) |
| `models/` | `Usuario` (nombre, email, `passwordHash` oculto, role, favoritos) y `Lugar` (reseñas embebidas, promedio, índice único con collation es) |
| `schemas/` | Entradas zod (límites del contrato) |
| `scripts/seed.ts` | Admin + demo + reseñadores + 11 lugares con reseñas (idempotente) |
| `tests/` | Vitest + Supertest contra `MONGODB_URI_TEST` |

## Conexiones

- App ⇄ API: JSON sobre HTTP; contrato único en `docs/API.md`.
- En Docker la app llama a `/api` (mismo origen) y nginx la reenvía a `api:3000`; en desarrollo usa `http://localhost:3000/api` con CORS.
- La API es la única que habla con MongoDB.
