# Auditoría técnica — Lugares Turísticos

Revisión completa del código previo a la versión 1.0 (commit `df165bc`): seguridad, control de acceso, lógica, frontend móvil e ingeniería. Cada hallazgo indica dónde estaba, por qué importa y cómo quedó resuelto.

**Escala de severidad:** 🔴 Crítica · 🟠 Alta · 🟡 Media · 🔵 Baja

## Resumen

| Severidad | Nº | Estado |
|---|---|---|
| 🔴 Crítica | 2 | Corregidos |
| 🟠 Alta | 6 | Corregidos |
| 🟡 Media | 9 | Corregidos |
| 🔵 Baja | 6 | Corregidos |

---

## 1. Seguridad y control de acceso

| ID | Sev. | Dónde | Problema | Impacto | Corrección |
|---|---|---|---|---|---|
| S-01 | 🔴 | `auth.middleware.ts`, `auth.routes.ts` | `JWT_SECRET \|\| 'changeme'`: si falta la variable, el servidor arranca con un secreto público. | Cualquiera puede firmar un JWT con el `userId` de un administrador (los `_id` de autores son públicos en la API) y obtener control total. | `config/env.ts` valida el entorno con zod al arrancar y **falla** si `JWT_SECRET` falta o tiene < 32 caracteres. `jwt.verify` fija `algorithms: ['HS256']`. |
| S-02 | 🔴 | `GET /api/lugares/:id` | `populate('comentarios.autor', 'email')` en un endpoint **público**. | Fuga de datos personales: cualquiera obtiene el email de todos los usuarios que han comentado (spam, phishing, credential stuffing). | Los usuarios tienen un `nombre` público; las respuestas solo exponen `{ _id, nombre }`. El email solo se devuelve al propio usuario. Test automatizado que verifica que el detalle no contiene emails. |
| S-03 | 🟠 | `/api/auth/login`, `/api/auth/registro` | Sin límite de peticiones. | Fuerza bruta de contraseñas y creación masiva de cuentas. | `express-rate-limit`: 10 intentos / 15 min por IP en auth y 300 / 15 min global. |
| S-04 | 🟠 | `auth.interceptor.ts` | El token Bearer se adjuntaba a **cualquier** petición HTTP. | Si la app llama a un dominio de terceros (mapas, imágenes, analítica), el token se filtra. | Interceptor funcional que solo añade la cabecera a URLs que empiezan por `environment.apiUrl`. Cubierto con tests. |
| S-05 | 🟠 | `POST /api/auth/login` | Si el email no existía se respondía sin ejecutar bcrypt. | La diferencia de tiempo permite enumerar qué emails están registrados. | Comparación contra un hash señuelo cuando el usuario no existe; mismo mensaje y tiempo similar. |
| S-06 | 🟠 | `server.ts` | `cors()` abierto, sin `helmet`, `x-powered-by` visible, sin manejador de errores. | Cualquier origen puede consumir la API desde el navegador; huella del framework; un JSON malformado devolvía la página de error HTML de Express. | Whitelist de orígenes (`CORS_ORIGINS`), `helmet`, `x-powered-by` desactivado, manejador global que siempre responde JSON sin stack. |
| S-07 | 🟠 | Rutas de lugares y comentarios | Sin límites de longitud ni validación de URL; comentarios ilimitados embebidos. | Documentos de hasta 100 KB por campo, URLs arbitrarias (`http:`, `data:`) y riesgo de alcanzar el límite de 16 MB de un documento. | Esquemas zod con longitudes máximas, imagen obligatoriamente `https://`, cuerpo JSON limitado a 10 KB y una reseña por usuario y lugar. |
| S-08 | 🟡 | Búsqueda (nueva) | — | Construir `RegExp` con texto del usuario permite ReDoS o patrones inesperados. | La entrada se escapa antes de construir la expresión; test con `(.*`. |
| S-09 | 🟡 | Modelo `Usuario` | No había forma de crear un administrador salvo editar la BD a mano; el hash podía viajar en consultas. | Operación manual propensa a errores; riesgo de exponer `passwordHash`. | Script `seed` que crea el admin desde variables de entorno; `passwordHash` con `select: false` y `toJSON` que lo elimina. bcrypt con coste 12 y contraseñas 8-72 caracteres (límite real de bcrypt). |
| S-10 | 🔵 | `auth.service.ts` | El rol se leía de `localStorage`, editable por el usuario. | Solo afectaba a la UI (el backend sí validaba), pero mostraba acciones de admin a quien editara el valor. | El usuario se refresca desde `GET /api/auth/me` al iniciar; el backend sigue recargando el rol desde la BD en cada petición. |

## 2. Lógica y bugs

| ID | Sev. | Dónde | Problema | Corrección |
|---|---|---|---|---|
| L-01 | 🟠 | `auth.interceptor.ts` | Una contraseña incorrecta (401) se trataba como “Sesión expirada”: logout, toast engañoso y redirección con `returnUrl: '/'`. | El interceptor ignora los 401 de `/auth/login` y `/auth/registro` y solo cierra sesión si había una activa, conservando la URL actual como `returnUrl`. |
| L-02 | 🟡 | `POST/PUT /api/lugares` | Un nombre duplicado provocaba un error E11000 → 500 genérico; “Kioto” y “kioto” se consideraban distintos. | Índice único con collation (`strength: 2`) y el manejador de errores traduce E11000 a **409**. |
| L-03 | 🟡 | `main.ts` | `provideHttpClient()` y `HttpClientModule` registrados a la vez; interceptor de clase dependiente del módulo legado. | `provideHttpClient(withInterceptors([authInterceptor]))`. |
| L-04 | 🟡 | `lugares.page.ts` | La lista se pedía 2-3 veces al entrar (`ngOnInit`, `queryParams`, `ionViewWillEnter`) y la suscripción a `queryParams` nunca se cerraba. | Una única carga controlada, paginación y `takeUntilDestroyed`. |
| L-05 | 🟡 | Plantillas | `auth.isAdmin()` leía y parseaba `localStorage` en cada ciclo de detección de cambios. | Estado de sesión con **signals** (`user`, `isLoggedIn`, `isAdmin`). |
| L-06 | 🟡 | `detalle.page.*` | Errores solo en `console.error`; edición mediante `alert` sin validación; `ion-back-button defaultHref="/"` rebotaba por el login. | Formularios reactivos con validación y mensajes, toasts de error con el mensaje de la API y navegación correcta. |
| L-07 | 🔵 | `lugares.routes.ts` | Código muerto (`lugarActualizado` siempre definido), `any` en middleware y rutas. | Capa de controladores tipada y `Request` aumentado con `req.user`. |
| L-08 | 🔵 | `server.ts` | `dotenv.config()` entre `import`s: funciona por el orden de evaluación de CommonJS, pero se rompe con ESM o al reordenar imports. | `import 'dotenv/config'` dentro de `config/env.ts`, primer módulo que se evalúa. |

## 3. Frontend móvil

| ID | Sev. | Problema | Corrección |
|---|---|---|---|
| F-01 | 🟡 | Mezcla de `IonicModule`/`@ionic/angular` con componentes standalone. | Solo `@ionic/angular/standalone` (menos bundle, sin providers duplicados). |
| F-02 | 🟡 | `environment.prod.apiUrl = '/api'` no funciona dentro de una app nativa (Capacitor sirve desde `capacitor://localhost`). | Documentado; en web se sirve detrás de nginx con proxy `/api`. Para builds nativos se configura una URL absoluta. |
| F-03 | 🔵 | `appId: io.ionic.starter`, título “Ionic App”, `lang="en"`. | Identidad propia (`com.devdsc.lugaresturisticos`, “Lugares Turísticos”, `lang="es"`). |
| F-04 | 🔵 | `user-scalable=no` impedía hacer zoom (WCAG 1.4.4). | Eliminado; `alt` en imágenes y `aria-label` en botones de icono. |
| F-05 | 🔵 | Modelos duplicados (`lugar.ts` legado y `lugar-api.ts`) y estilos inline. | Un único modelo alineado con el contrato y estilos en SCSS. |

## 4. Ingeniería

| Antes | Después |
|---|---|
| Sin tests (los specs generados ni siquiera compilaban) | Tests de API con Vitest + Supertest contra MongoDB real y tests unitarios de Angular con Karma |
| Sin CI | GitHub Actions: typecheck, tests y build de API y app, y build de imágenes Docker |
| Sin forma reproducible de levantar la BD | `docker-compose.yml` con MongoDB, API y web (nginx) |
| Sin datos de ejemplo | `npm run seed` idempotente con lugares reales, reseñas y cuentas demo |
| Sin `.env.example` | `.env.example` en la raíz y en `backend/` |
| Toda la lógica dentro de las rutas | Capas `routes → middleware (auth, validate) → controllers → models`, validación con zod y errores centralizados |
| Sin paginación | Paginación, búsqueda, filtro por categoría y orden en `GET /api/lugares` |
