import { Rol, Usuario } from '../app/core/models/usuario';

/** Crea un JWT de pruebas (sin firma válida) con la expiración indicada (segundos desde epoch). */
export function fakeJwt(expSegundos: number): string {
  const base64Url = (obj: unknown): string =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${base64Url({ alg: 'HS256', typ: 'JWT' })}.${base64Url({ exp: expSegundos })}.firma`;
}

export function usuarioDePrueba(role: Rol = 'user'): Usuario {
  return { _id: 'u1', nombre: 'Ana Pérez', email: 'ana@test.com', role };
}

export function jwtVigente(): string {
  return fakeJwt(Math.floor(Date.now() / 1000) + 3600);
}

export function jwtExpirado(): string {
  return fakeJwt(Math.floor(Date.now() / 1000) - 60);
}

/** Deja una sesión guardada en localStorage antes de instanciar AuthService. */
export function guardarSesion(role: Rol = 'user', token: string = jwtVigente()): void {
  localStorage.setItem('lt_token', token);
  localStorage.setItem('lt_usuario', JSON.stringify(usuarioDePrueba(role)));
}
