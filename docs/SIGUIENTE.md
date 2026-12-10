# Prompt de continuación

Copia y pega esto en una sesión nueva:

---

**1. Objetivo general**: perfil de GitHub de Dev-DsC listo para reclutadores, con 6 repos fijados, README en inglés y sin proyectos públicos que resten (código flojo o con fallos de seguridad de novato).

**2. Completado (sesión del 2026-12-09)**:
- **Fijados elegidos**: `case-study-proserpoc`, `case-study-faynit`, `case-study-auto-repair-shop`, `case-study-upslope`, `lugares_turisticos_app`, `conversor`.
- **case-study-upslope** (nuevo, público): `PROGRAMACION/case-study-upslope/README.md`. Enlaza a useupslope.com.
- **lugares_turisticos_app**: README en inglés + `LICENSE` MIT (PR #2 fusionado), gitleaks limpio, repo **público**.
- **conversor** (nuevo, público): `PROGRAMACION/conversor`. Servidor local blindado (`server/security.js`: Host permitidos, Origin, token por arranque, Content-Type, límites de body, estáticos en lista blanca, CSP), 41 tests con `node:test`, CI, README en inglés.
- **TaskCampus** (`gestion-de-tareas-app`): reescrito en v2, PR #2 fusionado. Flask + PostgreSQL, Argon2, CSRF, aislamiento por usuario, SPA en TS sin `innerHTML`, 70 + 43 tests, Docker, CI.
- **LogStream** (`Sistema-Centralizado-de-Logs-y-Alertas`): reescrito en v2, PR #1 fusionado. FastAPI + RabbitMQ + PostgreSQL, publisher confirms, DLQ, alertas por webhook, métricas, 82 tests, Docker, CI.
- **Archivados**: `2024-1-proyectos`, `Proyectos-en-java`, `employee-app`, `gestion-inventario`, `360-si`, `web-2`.
- **README del perfil** (`Dev-DsC/Dev-DsC`) reescrito en inglés con los 6 destacados.

**3. Falta, en orden**:
1. Fijar los 6 repos a mano en github.com/Dev-DsC → *Customize your pins* (no hay API para esto).
2. (Hecho) PR #1 de LogStream fusionado con la CI en verde.
3. TaskCampus local: sustituir el `.env` viejo (tiene `MONGO_URI`) por uno basado en `.env.example` (`POSTGRES_PASSWORD`, `SECRET_KEY`).
4. Opcional: capturas para LogStream; CI de tests para Upslope (solo hay un workflow que compila el `.ipa` de iOS).
5. Pendientes técnicos conocidos:
   - Conversor: modo carpeta, cancelar y `file://` sin probar en navegador.
   - TaskCampus: el rate limit es en memoria (un solo worker).
   - LogStream: sin filtro SSRF en las URLs de webhook; una alerta queda `pending` si el worker muere a mitad del envío.

**4. Próximo paso exacto**: fijar los 6 repos en github.com/Dev-DsC → *Customize your pins*, y revisar cómo se ve el perfil.

**5. Riesgos / no romper**:
- Upslope (`PROGRAMACION/app-de-productividad`) tiene trabajo sin commit en su rama: no tocar su árbol de trabajo.
- El caso de estudio de Upslope no debe incluir URLs del bucket R2, nombres de Railway ni contenido personal.
- Nunca commitear `.env`, `backend/.env`, `backend/.env.bak` (Lugares) ni `TaskCampus/.env`.
- En Windows, renombrar solo mayúsculas/minúsculas (p. ej. `Readme.md` → `README.md`) con dos `git mv`; si no, Linux/CI no ve el cambio.
