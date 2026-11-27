<div align="center">

<img src="docs/screenshots/banner.png" alt="Lugares Turísticos: app móvil para descubrir, reseñar y guardar destinos" width="100%" />

# Lugares Turísticos

**App móvil full-stack para descubrir destinos, reseñarlos con estrellas, guardarlos en favoritos y verlos en un mapa.**
Ionic 8 + Angular 18 en el cliente, API REST con Express 5 + MongoDB, todo tipado con TypeScript y empaquetado con Docker.

[![CI](https://github.com/Dev-DsC/lugares_turisticos_app/actions/workflows/ci.yml/badge.svg)](https://github.com/Dev-DsC/lugares_turisticos_app/actions/workflows/ci.yml)
![Ionic](https://img.shields.io/badge/Ionic-8-3880FF?logo=ionic&logoColor=white)
![Angular](https://img.shields.io/badge/Angular-18-DD0031?logo=angular&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-6-119EFF?logo=capacitor&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-8-47A248?logo=mongodb&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-compose-2496ED?logo=docker&logoColor=white)

</div>

---

## Índice

- [Capturas](#capturas)
- [Funcionalidades](#funcionalidades)
- [Stack](#stack)
- [Arquitectura](#arquitectura)
- [Seguridad](#seguridad)
- [Puesta en marcha](#puesta-en-marcha)
- [Tests y calidad](#tests-y-calidad)
- [API](#api)
- [Decisiones técnicas](#decisiones-técnicas)
- [Roadmap](#roadmap)
- [Autor](#autor)

## Capturas

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/01-explorar.png" width="240" alt="Explorar lugares" /><br /><sub><b>Explorar</b>: búsqueda, categorías y orden</sub></td>
    <td align="center"><img src="docs/screenshots/04-detalle.png" width="240" alt="Detalle de un lugar" /><br /><sub><b>Detalle</b>: valoración, descripción y mapa</sub></td>
    <td align="center"><img src="docs/screenshots/05-resenas.png" width="240" alt="Reseñas del lugar" /><br /><sub><b>Reseñas</b>: edición/borrado del propio autor</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/02-mapa.png" width="240" alt="Mapa de lugares" /><br /><sub><b>Mapa</b> con Leaflet + OpenStreetMap</sub></td>
    <td align="center"><img src="docs/screenshots/03-mapa-popup.png" width="240" alt="Popup del mapa" /><br /><sub>Popup con valoración y acceso al detalle</sub></td>
    <td align="center"><img src="docs/screenshots/06-resena-modal.png" width="240" alt="Escribir reseña" /><br /><sub>Reseña con estrellas accesibles</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/07-login.png" width="240" alt="Inicio de sesión" /><br /><sub><b>Login</b> con validación inline</sub></td>
    <td align="center"><img src="docs/screenshots/08-favoritos.png" width="240" alt="Favoritos" /><br /><sub><b>Favoritos</b> sincronizados con la API</sub></td>
    <td align="center"><img src="docs/screenshots/09-perfil.png" width="240" alt="Perfil" /><br /><sub><b>Perfil</b>, rol y modo oscuro</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/10-admin-form.png" width="240" alt="Formulario de administración" /><br /><sub><b>Admin</b>: alta/edición con previsualización</sub></td>
    <td align="center"><img src="docs/screenshots/11-dark-explorar.png" width="240" alt="Modo oscuro" /><br /><sub><b>Modo oscuro</b> persistente</sub></td>
    <td align="center"><img src="docs/screenshots/12-dark-resenas.png" width="240" alt="Reseñas en modo oscuro" /><br /><sub>Detalle en modo oscuro</sub></td>
  </tr>
</table>

## Funcionalidades

| Invitado | Usuario registrado | Administrador |
|---|---|---|
| Explorar el catálogo con **búsqueda con debounce**, **filtro por categoría**, **orden** (nombre, valoración, recientes), **scroll infinito** y **pull-to-refresh** | Todo lo del invitado | Todo lo del usuario |
| Ver el **detalle** con valoración media, descripción y mini-mapa | Escribir **una reseña por lugar** (1-5 ★ + texto) y editarla o borrarla | **Crear, editar y eliminar** lugares con formulario validado y previsualización de imagen |
| **Mapa** con todos los lugares geolocalizados | Guardar **favoritos** (actualización optimista con rollback) | Moderar (editar/borrar) cualquier reseña |
| **Compartir** (Web Share API / portapapeles) y **“Cómo llegar”** (Google Maps) | **Perfil** con rol, nº de favoritos y cierre de sesión | “Usar mi ubicación” para rellenar coordenadas |

Además: **modo oscuro** persistente, skeletons de carga, estados vacíos y de error con reintento, fallback de imágenes, accesibilidad (roles ARIA, `alt`, navegación por teclado en las estrellas, zoom permitido) y sesión restaurada al abrir la app (`GET /auth/me`).

## Stack

| Capa | Tecnologías |
|---|---|
| **App** | Ionic 8 (componentes standalone), Angular 18 (signals, control flow `@if/@for`, interceptores funcionales, lazy loading), Capacitor 6, RxJS, Leaflet, Plus Jakarta Sans |
| **API** | Node.js, Express 5, TypeScript (strict), Mongoose 9, zod, JWT (HS256), bcrypt, helmet, express-rate-limit, morgan |
| **Datos** | MongoDB 8 (reseñas embebidas, índice único con *collation*) |
| **Calidad** | Vitest + Supertest (API contra Mongo real), Karma + Jasmine (app), ESLint, GitHub Actions |
| **Infra** | Docker multi-stage, docker compose (Mongo + API + nginx), nginx como proxy inverso y servidor de la SPA |

## Arquitectura

```mermaid
flowchart LR
  subgraph APP["📱 App Ionic + Angular (web / Capacitor)"]
    P[Páginas standalone] --> S[Servicios con signals]
    S --> I[Interceptor JWT<br/>solo hacia la API]
  end

  I -- "HTTP + JSON" --> N[nginx<br/>SPA + proxy /api]
  N --> M

  subgraph API["🛡️ API Express 5"]
    M[helmet · CORS · rate limit] --> R[Rutas]
    R --> V[Validación zod]
    V --> A[Auth JWT + roles]
    A --> C[Controladores]
    C --> E[Manejador de errores]
  end

  C --> DB[(MongoDB 8)]
  P -. teselas .-> OSM[(OpenStreetMap)]
```

```text
.
├── src/app
│   ├── core/          # modelos, servicios (auth, lugares, favoritos, tema…), interceptor, guards, utilidades
│   ├── shared/        # componentes reutilizables: lugar-card, rating-stars, mapa, skeleton, empty-state
│   └── features/      # explorar, mapa, favoritos, perfil, lugar-detalle, lugar-form, auth (login/registro)
├── backend/src
│   ├── config/        # validación del entorno con zod (falla al arrancar si algo falta)
│   ├── middleware/    # auth (JWT + roles), validate (zod), error (respuestas JSON uniformes)
│   ├── controllers/   # lógica de cada recurso
│   ├── routes/        # auth, lugares, usuarios
│   ├── models/        # Usuario y Lugar (reseñas embebidas)
│   ├── schemas/       # contratos de entrada
│   └── scripts/seed.ts
├── backend/tests/     # 42 tests de integración
├── docs/              # API, auditoría, estado, arquitectura y capturas
├── docker-compose.yml
└── .github/workflows/ci.yml
```

Más detalle en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

## Seguridad

El proyecto partió de una versión funcional que **auditó a fondo**: 23 hallazgos (2 críticos, 6 altos) documentados con su impacto y su corrección en [`docs/AUDITORIA.md`](docs/AUDITORIA.md). Lo más relevante:

- 🔑 **Sin secretos por defecto**: la API no arranca si `JWT_SECRET` falta o tiene menos de 32 caracteres; algoritmo fijado a HS256.
- 🙈 **Sin fuga de datos personales**: los endpoints públicos solo exponen el `nombre` de los autores, nunca su email (cubierto por test).
- 🚦 **Rate limiting**: 10 intentos / 15 min en login y registro; 300 / 15 min global.
- ⏱️ **Sin enumeración de usuarios**: el login compara contra un hash señuelo aunque el email no exista.
- 🧱 **Defensa en profundidad**: helmet, CORS con lista blanca, JSON ≤ 10 KB, validación zod con longitudes máximas, URLs de imagen solo `https`, regex de búsqueda escapada, ObjectId validados, errores sin stack.
- 👮 **Autorización en el servidor**: el rol se recarga de la BD en cada petición; la UI solo oculta lo que el backend ya prohíbe (403).
- 📲 **Token acotado**: el interceptor solo envía el JWT a la URL de la API y no confunde una contraseña errónea con una sesión expirada.

## Puesta en marcha

### Opción A: todo con Docker (recomendada)

Requisitos: Docker Desktop.

```bash
git clone https://github.com/Dev-DsC/lugares_turisticos_app.git
cd lugares_turisticos_app
cp .env.example .env        # define un JWT_SECRET propio (mín. 32 caracteres)
docker compose up -d --build
docker compose exec api node dist/scripts/seed.js   # datos de ejemplo
```

Abre **http://localhost:8080** (la API queda detrás de nginx en `/api`).

### Opción B: desarrollo local

Requisitos: Node.js ≥ 20 y Docker (solo para MongoDB).

```bash
# 1. Base de datos (MongoDB en localhost:27018)
docker compose up -d mongo

# 2. API → http://localhost:3000/api
cd backend
cp .env.example .env        # ajusta JWT_SECRET
npm install
npm run seed
npm run dev

# 3. App → http://localhost:4200 (en otra terminal, desde la raíz)
npm install
npm start
```

### Cuentas de demostración

Las crea `npm run seed` (solo para entornos locales; cámbialas en `.env`):

| Rol | Email | Contraseña |
|---|---|---|
| Administrador | `admin@lugares.test` | `Admin12345!` |
| Usuario | `demo@lugares.test` | `Demo12345!` |

### Compilar para Android / iOS

```bash
npm run build
npx cap add android         # o ios
npx cap sync
npx cap open android
```

En un build nativo la app se sirve desde `capacitor://localhost`, así que `apiUrl` en `src/environments/environment.prod.ts` debe ser una URL absoluta de la API (y ese origen debe estar en `CORS_ORIGINS`).

## Tests y calidad

| Suite | Herramientas | Qué cubre | Comando |
|---|---|---|---|
| **API (42 tests)** | Vitest + Supertest + MongoDB real | registro/login/me, tokens falsificados, validaciones, permisos 403, CRUD, búsqueda con caracteres especiales, reseña única y promedio, favoritos, que ningún detalle exponga emails, cabeceras de seguridad, JSON malformado | `cd backend && npm test` |
| **App (61 tests)** | Karma + Jasmine (Chrome headless) | AuthService, interceptor (token solo a la API, 401 de login), guards, servicios HTTP, favoritos optimistas, estrellas, utilidades | `npm run test:ci` |
| **Estático** | TypeScript strict + ESLint | sin `any`, plantillas estrictas | `npm run lint` · `cd backend && npm run typecheck` |

La [pipeline de CI](.github/workflows/ci.yml) ejecuta en cada push: typecheck, tests y build de la API (con un servicio MongoDB), lint, tests y build de la app, y la construcción de las imágenes Docker.

## API

Contrato completo con tipos y códigos de error en [`docs/API.md`](docs/API.md).

| Método | Ruta | Acceso |
|---|---|---|
| `POST` | `/api/auth/registro` · `/api/auth/login` | público (rate limit) |
| `GET` | `/api/auth/me` | usuario |
| `GET` | `/api/lugares?q=&categoria=&orden=&page=&limit=` | público |
| `GET` | `/api/lugares/mapa` · `/api/lugares/:id` | público |
| `POST` `PUT` `DELETE` | `/api/lugares[/:id]` | admin |
| `POST` | `/api/lugares/:id/comentarios` | usuario (1 por lugar) |
| `PUT` `DELETE` | `/api/lugares/:id/comentarios/:comentarioId` | autor o admin |
| `GET` · `PUT` `DELETE` | `/api/usuarios/me/favoritos[/:lugarId]` | usuario |
| `GET` | `/api/salud` | público |

## Decisiones técnicas

- **Reseñas embebidas en el lugar**: siempre se leen con él y son pocas; con una reseña por usuario el documento queda acotado. El promedio se recalcula al escribir, no al leer.
- **Explorar sin cuenta**: lectura pública y escritura autenticada, como cualquier app de viajes; se pide login justo cuando hace falta, conservando la ruta de vuelta.
- **Signals para el estado de sesión y favoritos**: evita leer `localStorage` en cada ciclo de detección de cambios y permite derivar `isAdmin`/`isLoggedIn` con `computed`.
- **Contrato primero**: `docs/API.md` es la fuente de verdad compartida por la API y la app, que se desarrollaron en paralelo contra él.
- **Tests de API contra MongoDB real** en lugar de mocks: los índices únicos con *collation* y el comportamiento de Mongoose se prueban de verdad.
- **Leaflet cargado con `import()` dinámico**: el mapa no pesa en el bundle inicial.

## Roadmap

- [ ] Subida de imágenes (S3 / Cloudinary) en lugar de URLs.
- [ ] Refresh tokens y almacenamiento seguro del token en nativo (Keychain / Keystore).
- [ ] Tests E2E con Playwright en la CI.
- [ ] Notificaciones push cuando respondan a una reseña.
- [ ] Internacionalización (es / en).

## Autor

Desarrollado por **Dalton Cornejo** ([@Dev-DsC](https://github.com/Dev-DsC)) como proyecto de portafolio full-stack móvil: diseño de API REST segura, app híbrida con Ionic/Angular, testing y despliegue con contenedores.

<sub>Fotografías de los lugares: [Wikimedia Commons](https://commons.wikimedia.org), bajo las licencias indicadas en la página de cada archivo. Mapas © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright).</sub>
