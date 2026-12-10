# Estado del proyecto

_Última actualización: 2026-12-09 · versión 1.0.0_

## Resumen

App funcional de punta a punta (invitado, usuario y admin), verificada manualmente en navegador móvil (dev y build de producción en Docker) y con tests automáticos en verde. Repositorio **público** desde el 2026-12-09 (PR #1 y #2 fusionados en `main`, CI en verde).

| Verificación | Resultado |
|---|---|
| `backend`: `npm run typecheck` · `npm test` · `npm run build` | ✅ · 42/42 · ✅ |
| raíz: `npm run lint` · `npm run test:ci` · `npm run build` | ✅ · 61/61 · ✅ sin avisos |
| `docker compose up -d --build` → `http://localhost:8080` | ✅ SPA, deep links, proxy `/api`, seed en contenedor |

## Requisitos de la práctica original

| Req. | Descripción | Estado |
|---|---|---|
| REQ01-05 | Lista, detalle, crear, editar, eliminar lugares y comentar | ✅ Contra la API (formularios validados en vez de `alert`) |
| REQ06 | Base de datos | ✅ MongoDB 8 en Docker (`localhost:27018`) |
| REQ07 | API REST | ✅ Express 5 con contrato en `docs/API.md` |
| REQ08 | Usuarios y roles; editar/eliminar comentario solo el propietario | ✅ JWT + roles `user`/`admin`; dueño o admin |

## Portafolio (2026-12-09)

- README traducido al inglés (la UI y `docs/` siguen en español) y `LICENSE` MIT (PR #2).
- Escaneo de todo el historial con gitleaks antes de publicar: solo los placeholders de `.env.example`; nunca se commiteó un `.env`.
- Repo pasado a público con descripción y topics. Es uno de los 6 repos fijados del perfil.

## Hecho en la iteración v1.0

- Auditoría completa (23 hallazgos) → `docs/AUDITORIA.md`, todos corregidos.
- API reescrita por capas (config/zod, middleware, controllers, schemas), seguridad endurecida, seed con 11 lugares reales y cuentas demo, 42 tests de integración, Dockerfile.
- App reescrita: `core/ shared/ features/`, signals, interceptor funcional, guards, tabs (Explorar · Mapa · Favoritos · Perfil), reseñas con estrellas, favoritos, búsqueda/filtros/paginación, mapa Leaflet, formulario admin, modo oscuro, 61 tests, Dockerfile + nginx.
- Infra: `docker-compose.yml`, `.env.example` (raíz y backend), CI en GitHub Actions.
- README con capturas (`docs/screenshots/`) y banner.
- `CONTEXTO_PROYECTO.md` eliminado (su información vigente está aquí y en `ARQUITECTURA.md`).

## Decisiones tomadas

- **Explorar sin cuenta**: lectura pública; login solo para reseñar, favoritos y perfil.
- **Reseñas embebidas** en `Lugar`, **una por usuario y lugar**; promedio recalculado al escribir.
- **Identificador**: se usa `_id` de Mongo en rutas (`/lugar/:id`).
- **Mongo en el puerto 27018** del host para no chocar con un MongoDB local de Windows en 27017.
- **Tests de API contra Mongo real** (`lugares_test`), no mocks.
- **Imágenes por URL https** (Wikimedia Commons en el seed); subida de archivos queda en el roadmap.

## Problemas conocidos / pendientes

- No hay test automático del 429 (el rate limit se desactiva con `NODE_ENV=test`).
- `X-Content-Type-Options` sale duplicada en `/api` (helmet + nginx): inocuo.
- Las fotos de Wikimedia tardan ~10 s la primera vez; para producción conviene CDN propio.
- Las teselas de OpenStreetMap no son aptas para tráfico alto (política de uso): usar un proveedor propio en producción.
- Token JWT en `localStorage`; en nativo debería ir a almacenamiento seguro (roadmap).
- Si `ADMIN_PASSWORD` no se define, el seed usa la contraseña demo: cambiarla fuera de local.
- No hay carpetas nativas (`android/`, `ios/`).
- `backend/.env` se regeneró con un `JWT_SECRET` nuevo (el anterior tenía 31 caracteres); copia del original en `backend/.env.bak` (ignorado por git).
