# Prompt de continuación

Copia y pega esto en una sesión nueva:

---

Proyecto: **Lugares Turísticos** (Ionic 8 + Angular 18 + Capacitor 6 en `src/`, API Express 5 + Mongoose 9 en `backend/`, MongoDB 8 en Docker en `localhost:27018`). Lee primero `docs/ESTADO.md`, `docs/ARQUITECTURA.md` y `docs/API.md` (contrato que comparten app y API).

**1. Objetivo general**: proyecto de portafolio en GitHub que demuestre nivel profesional en desarrollo móvil full-stack (seguridad, arquitectura, tests, CI, Docker y UI pulida).

**2. Completado en la sesión anterior**: auditoría (`docs/AUDITORIA.md`, 23 hallazgos corregidos); API reescrita por capas con zod, helmet, rate limit, CORS whitelist, JWT sin fallback, reseñas con puntuación, favoritos, búsqueda/paginación, seed y 42 tests (`backend/src/**`, `backend/tests/**`, `backend/Dockerfile`); app reescrita en `src/app/{core,shared,features}` con signals, interceptor funcional, guards, tabs, mapa Leaflet, formulario admin, modo oscuro y 61 tests; `docker-compose.yml`, `Dockerfile.web`, `nginx.conf`, `.github/workflows/ci.yml`; README con capturas en `docs/screenshots/`. Se eliminó `CONTEXTO_PROYECTO.md`.

**3. Falta, en orden**:
1. Revisar el diff y hacer commit en una rama (nada está commiteado); abrir PR y comprobar que la CI pasa en GitHub.
2. Elegir y añadir un `LICENSE` (p. ej. MIT).
3. Test automático del rate limit (429) habilitándolo con una variable solo para ese test.
4. Roadmap del README: subida de imágenes, refresh tokens + almacenamiento seguro en nativo, E2E con Playwright en CI, i18n.
5. Generar plataformas nativas (`npx cap add android`) y configurar `apiUrl` absoluta para el build nativo.

**4. Próximo paso exacto**: `git status` → crear rama `feat/v1-profesional` → commits separados (backend, frontend, infra/docs) → push → PR. Archivos clave: `README.md`, `docs/ESTADO.md`, `.github/workflows/ci.yml`.

**5. Riesgos / no romper**:
- No subir `.env`, `backend/.env` ni `backend/.env.bak` (ya están en `.gitignore`).
- `docs/API.md` es el contrato: si cambia, actualizar API, app y tests a la vez.
- Los endpoints públicos nunca deben devolver emails (hay test que lo comprueba).
- El interceptor solo debe adjuntar el token a `environment.apiUrl`.
- Mongo de desarrollo/tests en el puerto **27018** (27017 es otro MongoDB local).
- Arranque local: `docker compose up -d mongo` → `cd backend && npm run seed && npm run dev` → `npm start` en la raíz. Stack completo: `docker compose up -d --build` → `http://localhost:8080`.
