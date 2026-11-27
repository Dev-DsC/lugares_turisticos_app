# API REST — Lugares Turísticos

Base URL: `http://localhost:3000/api` (desarrollo) · `/api` detrás de nginx (Docker).
Autenticación: cabecera `Authorization: Bearer <token>` (JWT HS256).
Todas las respuestas son JSON.

## Errores

```json
{ "mensaje": "Texto legible", "detalles": [{ "campo": "email", "mensaje": "Email no válido" }] }
```

`detalles` solo aparece en errores de validación.

| Código | Cuándo |
|---|---|
| 400 | Validación fallida, id inválido o JSON malformado |
| 401 | Sin token, token inválido/expirado, credenciales inválidas |
| 403 | Autenticado pero sin permiso (rol o propiedad) |
| 404 | Recurso no encontrado |
| 409 | Duplicado (email, nombre de lugar, segunda reseña del mismo usuario) |
| 429 | Demasiadas peticiones (rate limit) |
| 500 | Error interno (nunca expone el stack) |

## Tipos

```ts
type Rol = 'user' | 'admin';
type Categoria = 'playa' | 'montana' | 'ciudad' | 'naturaleza' | 'historico' | 'cultural';

interface Usuario {
  _id: string;
  nombre: string;
  email: string;          // solo se devuelve al propio usuario (login/registro/me)
  role: Rol;
  favoritos?: string[];   // ids de lugares (en /auth/me)
}

interface AuthRespuesta { token: string; usuario: Usuario; }

interface Ubicacion { lat: number; lng: number; }   // lat -90..90, lng -180..180

interface LugarInput {
  nombre: string;         // 2-80, único (sin distinguir mayúsculas/acentos de caja)
  descripcion: string;    // 10-2000
  ciudad: string;         // 2-80
  pais: string;           // 2-80
  categoria: Categoria;
  imagen: string;         // URL https, máx. 500
  ubicacion?: Ubicacion;  // opcional
}

interface LugarResumen extends LugarInput {
  _id: string;
  valoracionPromedio: number;   // 0 si no hay reseñas, 1 decimal
  totalValoraciones: number;
  createdAt: string;
  updatedAt: string;
}

interface AutorPublico { _id: string; nombre: string; }   // nunca email

interface Comentario {
  _id: string;
  texto: string;          // 1-500
  puntuacion: number;     // entero 1-5
  fechaCreacion: string;
  fechaEdicion?: string;
  autor: AutorPublico | null;
}

interface Lugar extends LugarResumen {
  comentarios: Comentario[];    // ordenados del más reciente al más antiguo
  autor?: AutorPublico | null;  // admin que lo creó
}

interface Paginado<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}
```

## Endpoints

### Salud
| Método | Ruta | Acceso | Respuesta |
|---|---|---|---|
| GET | `/salud` | público | `{ estado: 'ok', db: 'conectada' \| 'desconectada' }` |

### Autenticación
| Método | Ruta | Acceso | Body | Respuesta |
|---|---|---|---|---|
| POST | `/auth/registro` | público · rate limit | `{ nombre, email, password }` (nombre 2-50, password 8-72) | 201 `AuthRespuesta` · 409 email registrado |
| POST | `/auth/login` | público · rate limit | `{ email, password }` | 200 `AuthRespuesta` · 401 `Credenciales inválidas` |
| GET | `/auth/me` | auth | — | `{ usuario: Usuario }` (con `favoritos`) |

### Lugares
| Método | Ruta | Acceso | Entrada | Respuesta |
|---|---|---|---|---|
| GET | `/lugares` | público | query `q`, `categoria`, `orden=nombre\|valoracion\|recientes` (def. `nombre`), `page` (def. 1), `limit` (def. 10, máx. 50) | `Paginado<LugarResumen>` |
| GET | `/lugares/mapa` | público | — | `LugarResumen[]` (solo los que tienen `ubicacion`) |
| GET | `/lugares/:id` | público | — | `Lugar` |
| POST | `/lugares` | admin | `LugarInput` | 201 `Lugar` · 409 nombre duplicado |
| PUT | `/lugares/:id` | admin | `LugarInput` | `Lugar` |
| DELETE | `/lugares/:id` | admin | — | 204 (también se quita de los favoritos de los usuarios) |

`q` busca (sin distinguir mayúsculas, coincidencia parcial) en nombre, ciudad y país. La entrada se escapa antes de usarse como expresión regular.

### Reseñas (comentarios con puntuación)
| Método | Ruta | Acceso | Body | Respuesta |
|---|---|---|---|---|
| POST | `/lugares/:id/comentarios` | auth | `{ texto, puntuacion }` | 201 `Lugar` · 409 si el usuario ya reseñó este lugar |
| PUT | `/lugares/:id/comentarios/:comentarioId` | dueño o admin | `{ texto, puntuacion }` | `Lugar` |
| DELETE | `/lugares/:id/comentarios/:comentarioId` | dueño o admin | — | `Lugar` |

Cada alta/edición/baja recalcula `valoracionPromedio` y `totalValoraciones`.

### Favoritos
| Método | Ruta | Acceso | Respuesta |
|---|---|---|---|
| GET | `/usuarios/me/favoritos` | auth | `LugarResumen[]` |
| PUT | `/usuarios/me/favoritos/:lugarId` | auth | `{ favoritos: string[] }` (idempotente; 404 si el lugar no existe) |
| DELETE | `/usuarios/me/favoritos/:lugarId` | auth | `{ favoritos: string[] }` (idempotente) |

## Límites
- Cuerpo JSON máx. 10 KB.
- `/auth/login` y `/auth/registro`: 10 peticiones / 15 min por IP.
- Global: 300 peticiones / 15 min por IP.
