import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, firstValueFrom, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthRespuesta, LoginInput, RegistroInput, Usuario } from '../models/usuario';
import { StorageService } from './storage.service';

const CLAVE_TOKEN = 'lt_token';
const CLAVE_USUARIO = 'lt_usuario';

/** Lee la fecha de expiración (ms epoch) de un JWT. null si no se puede leer. */
export function expiracionToken(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    const { exp } = JSON.parse(json) as { exp?: number };
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export function tokenExpirado(token: string, ahora: number = Date.now()): boolean {
  const exp = expiracionToken(token);
  return exp !== null && exp <= ahora;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);
  private readonly api = `${environment.apiUrl}/auth`;

  private readonly _token = signal<string | null>(null);
  private readonly _user = signal<Usuario | null>(null);

  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => !!this._token() && !!this._user());
  readonly isAdmin = computed(() => this._user()?.role === 'admin');

  constructor() {
    const token = this.storage.get(CLAVE_TOKEN);
    const usuario = this.storage.getJson<Usuario>(CLAVE_USUARIO);
    if (token && usuario && !tokenExpirado(token)) {
      this._token.set(token);
      this._user.set(usuario);
    } else {
      this.limpiarAlmacen();
    }
  }

  login(datos: LoginInput): Observable<AuthRespuesta> {
    return this.http.post<AuthRespuesta>(`${this.api}/login`, datos).pipe(tap((r) => this.guardarSesion(r)));
  }

  registro(datos: RegistroInput): Observable<AuthRespuesta> {
    return this.http.post<AuthRespuesta>(`${this.api}/registro`, datos).pipe(tap((r) => this.guardarSesion(r)));
  }

  logout(): void {
    this._token.set(null);
    this._user.set(null);
    this.limpiarAlmacen();
  }

  /**
   * Restaura la sesión al arrancar: si hay token vigente consulta /auth/me.
   * 401 -> logout; error de red u otro -> conserva el usuario cacheado.
   */
  async restoreSession(): Promise<void> {
    const token = this._token();
    if (!token) {
      return;
    }
    if (tokenExpirado(token)) {
      this.logout();
      return;
    }
    try {
      const { usuario } = await firstValueFrom(this.http.get<{ usuario: Usuario }>(`${this.api}/me`));
      this.actualizarUsuario(usuario);
    } catch (err) {
      if ((err as { status?: number }).status === 401) {
        this.logout();
      }
    }
  }

  actualizarUsuario(usuario: Usuario): void {
    this._user.set(usuario);
    this.storage.setJson(CLAVE_USUARIO, usuario);
  }

  private guardarSesion({ token, usuario }: AuthRespuesta): void {
    this._token.set(token);
    this._user.set(usuario);
    this.storage.set(CLAVE_TOKEN, token);
    this.storage.setJson(CLAVE_USUARIO, usuario);
  }

  private limpiarAlmacen(): void {
    this.storage.remove(CLAVE_TOKEN);
    this.storage.remove(CLAVE_USUARIO);
  }
}
