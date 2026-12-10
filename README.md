<div align="center">

<img src="docs/screenshots/banner.png" alt="Lugares Turísticos: mobile app to discover, review and save travel destinations" width="100%" />

# Lugares Turísticos

**Full-stack mobile app to discover destinations, rate them with stars, save favorites and see them on a map.**
Ionic 8 + Angular 18 on the client, REST API with Express 5 + MongoDB, fully typed with TypeScript and packaged with Docker.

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

> The app UI is in Spanish. Internal docs in [`docs/`](docs/) are also in Spanish (marked "Internal docs (Spanish)" below).

## Table of contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Stack](#stack)
- [Architecture](#architecture)
- [Security](#security)
- [Getting started](#getting-started)
- [Tests and quality](#tests-and-quality)
- [API](#api)
- [Technical decisions](#technical-decisions)
- [Roadmap](#roadmap)
- [License](#license)
- [Author](#author)

## Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/01-explorar.png" width="240" alt="Explore places" /><br /><sub><b>Explore</b>: search, categories and sorting</sub></td>
    <td align="center"><img src="docs/screenshots/04-detalle.png" width="240" alt="Place detail" /><br /><sub><b>Detail</b>: rating, description and map</sub></td>
    <td align="center"><img src="docs/screenshots/05-resenas.png" width="240" alt="Place reviews" /><br /><sub><b>Reviews</b>: authors can edit or delete their own</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/02-mapa.png" width="240" alt="Places map" /><br /><sub><b>Map</b> with Leaflet + OpenStreetMap</sub></td>
    <td align="center"><img src="docs/screenshots/03-mapa-popup.png" width="240" alt="Map popup" /><br /><sub>Popup with rating and link to the detail page</sub></td>
    <td align="center"><img src="docs/screenshots/06-resena-modal.png" width="240" alt="Write a review" /><br /><sub>Review form with accessible star rating</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/07-login.png" width="240" alt="Sign in" /><br /><sub><b>Login</b> with inline validation</sub></td>
    <td align="center"><img src="docs/screenshots/08-favoritos.png" width="240" alt="Favorites" /><br /><sub><b>Favorites</b> synced with the API</sub></td>
    <td align="center"><img src="docs/screenshots/09-perfil.png" width="240" alt="Profile" /><br /><sub><b>Profile</b>, role and dark mode</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/10-admin-form.png" width="240" alt="Admin form" /><br /><sub><b>Admin</b>: create/edit with preview</sub></td>
    <td align="center"><img src="docs/screenshots/11-dark-explorar.png" width="240" alt="Dark mode" /><br /><sub><b>Dark mode</b>, persisted</sub></td>
    <td align="center"><img src="docs/screenshots/12-dark-resenas.png" width="240" alt="Reviews in dark mode" /><br /><sub>Detail page in dark mode</sub></td>
  </tr>
</table>

## Features

| Guest | Registered user | Administrator |
|---|---|---|
| Browse the catalog with **debounced search**, **category filter**, **sorting** (name, rating, newest), **infinite scroll** and **pull-to-refresh** | Everything a guest can do | Everything a user can do |
| View the **detail page** with average rating, description and mini-map | Write **one review per place** (1-5 stars + text), then edit or delete it | **Create, edit and delete** places with a validated form and image preview |
| **Map** with every geolocated place | Save **favorites** (optimistic update with rollback) | Moderate (edit/delete) any review |
| **Share** (Web Share API / clipboard) and **directions** (Google Maps) | **Profile** with role, favorites count and sign out | "Use my location" to fill in coordinates |

Also: persistent **dark mode**, loading skeletons, empty and error states with retry, image fallbacks, accessibility (ARIA roles, `alt` text, keyboard navigation on the star rating, zoom allowed) and session restore on app start (`GET /auth/me`).

## Stack

| Layer | Technologies |
|---|---|
| **App** | Ionic 8 (standalone components), Angular 18 (signals, `@if/@for` control flow, functional interceptors, lazy loading), Capacitor 6, RxJS, Leaflet, Plus Jakarta Sans |
| **API** | Node.js, Express 5, TypeScript (strict), Mongoose 9, zod, JWT (HS256), bcrypt, helmet, express-rate-limit, morgan |
| **Data** | MongoDB 8 (embedded reviews, unique index with *collation*) |
| **Quality** | Vitest + Supertest (API against a real Mongo), Karma + Jasmine (app), ESLint, GitHub Actions |
| **Infra** | Multi-stage Docker, docker compose (Mongo + API + nginx), nginx as reverse proxy and SPA server |

## Architecture

```mermaid
flowchart LR
  subgraph APP["📱 Ionic + Angular app (web / Capacitor)"]
    P[Standalone pages] --> S[Services with signals]
    S --> I[JWT interceptor<br/>API requests only]
  end

  I -- "HTTP + JSON" --> N[nginx<br/>SPA + /api proxy]
  N --> M

  subgraph API["🛡️ Express 5 API"]
    M[helmet · CORS · rate limit] --> R[Routes]
    R --> V[zod validation]
    V --> A[JWT auth + roles]
    A --> C[Controllers]
    C --> E[Error handler]
  end

  C --> DB[(MongoDB 8)]
  P -. tiles .-> OSM[(OpenStreetMap)]
```

```text
.
├── src/app
│   ├── core/          # models, services (auth, lugares, favoritos, theme...), interceptor, guards, utilities
│   ├── shared/        # reusable components: lugar-card, rating-stars, mapa, skeleton, empty-state
│   └── features/      # explorar, mapa, favoritos, perfil, lugar-detalle, lugar-form, auth (login/register)
├── backend/src
│   ├── config/        # environment validation with zod (fails at startup if anything is missing)
│   ├── middleware/    # auth (JWT + roles), validate (zod), error (uniform JSON responses)
│   ├── controllers/   # logic for each resource
│   ├── routes/        # auth, lugares, usuarios
│   ├── models/        # Usuario and Lugar (embedded reviews)
│   ├── schemas/       # input contracts
│   └── scripts/seed.ts
├── backend/tests/     # 42 integration tests
├── docs/              # API, audit, status, architecture and screenshots (Spanish)
├── docker-compose.yml
└── .github/workflows/ci.yml
```

More detail in [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) (Internal docs, Spanish).

## Security

The project started from a working version that was **audited in depth**: 23 findings (2 critical, 6 high), each documented with its impact and fix in [`docs/AUDITORIA.md`](docs/AUDITORIA.md) (Internal docs, Spanish). Highlights:

- 🔑 **No default secrets**: the API refuses to start if `JWT_SECRET` is missing or shorter than 32 characters; algorithm pinned to HS256.
- 🙈 **No personal data leaks**: public endpoints expose only the author's `nombre`, never their email (covered by a test).
- 🚦 **Rate limiting**: 10 attempts / 15 min on login and registration; 300 / 15 min globally.
- ⏱️ **No user enumeration**: login compares against a decoy hash even when the email does not exist.
- 🧱 **Defense in depth**: helmet, CORS allowlist, JSON body ≤ 10 KB, zod validation with maximum lengths, `https`-only image URLs, escaped search regex, validated ObjectIds, errors without stack traces.
- 👮 **Server-side authorization**: the role is reloaded from the database on every request; the UI only hides what the backend already forbids (403).
- 📲 **Scoped token**: the interceptor sends the JWT only to the API URL and does not mistake a wrong password for an expired session.

## Getting started

### Option A: everything with Docker (recommended)

Requirements: Docker Desktop.

```bash
git clone https://github.com/Dev-DsC/lugares_turisticos_app.git
cd lugares_turisticos_app
cp .env.example .env        # set your own JWT_SECRET (min. 32 characters)
docker compose up -d --build
docker compose exec api node dist/scripts/seed.js   # sample data
```

Open **http://localhost:8080** (the API sits behind nginx at `/api`).

### Option B: local development

Requirements: Node.js >= 20 and Docker (only for MongoDB).

```bash
# 1. Database (MongoDB on localhost:27018)
docker compose up -d mongo

# 2. API -> http://localhost:3000/api
cd backend
cp .env.example .env        # adjust JWT_SECRET
npm install
npm run seed
npm run dev

# 3. App -> http://localhost:4200 (in another terminal, from the repo root)
npm install
npm start
```

### Demo accounts

Created by `npm run seed` (local environments only; change them in `.env`):

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@lugares.test` | `Admin12345!` |
| User | `demo@lugares.test` | `Demo12345!` |

### Build for Android / iOS

```bash
npm run build
npx cap add android         # or ios
npx cap sync
npx cap open android
```

In a native build the app is served from `capacitor://localhost`, so `apiUrl` in `src/environments/environment.prod.ts` must be an absolute API URL (and that origin must be listed in `CORS_ORIGINS`).

## Tests and quality

| Suite | Tools | Coverage | Command |
|---|---|---|---|
| **API (42 tests)** | Vitest + Supertest + real MongoDB | register/login/me, forged tokens, validation, 403 permissions, CRUD, search with special characters, one review per user and average rating, favorites, no detail endpoint exposing emails, security headers, malformed JSON | `cd backend && npm test` |
| **App (61 tests)** | Karma + Jasmine (headless Chrome) | AuthService, interceptor (token only to the API, login 401), guards, HTTP services, optimistic favorites, stars, utilities | `npm run test:ci` |
| **Static** | TypeScript strict + ESLint | no `any`, strict templates | `npm run lint` · `cd backend && npm run typecheck` |

The [CI pipeline](.github/workflows/ci.yml) runs on every push: API typecheck, tests and build (with a MongoDB service), app lint, tests and build, and the Docker image builds.

## API

Full contract with types and error codes in [`docs/API.md`](docs/API.md) (Internal docs, Spanish).

| Method | Route | Access |
|---|---|---|
| `POST` | `/api/auth/registro` · `/api/auth/login` | public (rate limited) |
| `GET` | `/api/auth/me` | user |
| `GET` | `/api/lugares?q=&categoria=&orden=&page=&limit=` | public |
| `GET` | `/api/lugares/mapa` · `/api/lugares/:id` | public |
| `POST` `PUT` `DELETE` | `/api/lugares[/:id]` | admin |
| `POST` | `/api/lugares/:id/comentarios` | user (1 per place) |
| `PUT` `DELETE` | `/api/lugares/:id/comentarios/:comentarioId` | author or admin |
| `GET` · `PUT` `DELETE` | `/api/usuarios/me/favoritos[/:lugarId]` | user |
| `GET` | `/api/salud` | public |

## Technical decisions

- **Reviews embedded in the place**: they are always read together with it and there are few of them; with one review per user the document stays bounded. The average is recalculated on write, not on read.
- **Browse without an account**: public reads and authenticated writes, like any travel app; login is requested only when needed, keeping the return route.
- **Signals for session and favorites state**: avoids reading `localStorage` on every change detection cycle and lets `isAdmin`/`isLoggedIn` be derived with `computed`.
- **Contract first**: `docs/API.md` is the source of truth shared by the API and the app, which were developed in parallel against it.
- **API tests against a real MongoDB** instead of mocks: unique indexes with *collation* and Mongoose behavior are tested for real.
- **Leaflet loaded with dynamic `import()`**: the map stays out of the initial bundle.

## Roadmap

- [ ] Image uploads (S3 / Cloudinary) instead of URLs.
- [ ] Refresh tokens and secure token storage on native (Keychain / Keystore).
- [ ] E2E tests with Playwright in CI.
- [ ] Push notifications when someone replies to a review.
- [ ] Internationalization (es / en).

## License

Released under the [MIT License](LICENSE).

## Author

Built by **Dalton Cornejo** ([@Dev-DsC](https://github.com/Dev-DsC) · [LinkedIn](https://www.linkedin.com/in/dalton-cornejo/)) as a full-stack mobile portfolio project: secure REST API design, a hybrid app with Ionic/Angular, testing and container-based deployment.

<sub>Place photos: [Wikimedia Commons](https://commons.wikimedia.org), under the licenses listed on each file's page. Maps © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.</sub>
