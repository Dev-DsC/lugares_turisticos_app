import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { guardarSesion, jwtExpirado, jwtVigente, usuarioDePrueba } from '../../../testing/test-utils';
import { AuthRespuesta } from '../models/usuario';
import { AuthService, tokenExpirado } from './auth.service';

describe('AuthService', () => {
  let http: HttpTestingController;
  const api = environment.apiUrl;

  function crear(): AuthService {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(AuthService);
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('login guarda token y usuario y actualiza los signals', () => {
    const service = crear();
    const respuesta: AuthRespuesta = { token: jwtVigente(), usuario: usuarioDePrueba() };

    service.login({ email: 'ana@test.com', password: 'secreto123' }).subscribe();
    const req = http.expectOne(`${api}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'ana@test.com', password: 'secreto123' });
    req.flush(respuesta);

    expect(service.token()).toBe(respuesta.token);
    expect(service.user()?.nombre).toBe('Ana Pérez');
    expect(service.isLoggedIn()).toBeTrue();
    expect(service.isAdmin()).toBeFalse();
    expect(localStorage.getItem('lt_token')).toBe(respuesta.token);
  });

  it('registro guarda la sesión', () => {
    const service = crear();
    service.registro({ nombre: 'Ana', email: 'ana@test.com', password: 'secreto123' }).subscribe();
    http.expectOne(`${api}/auth/registro`).flush({ token: jwtVigente(), usuario: usuarioDePrueba() });
    expect(service.isLoggedIn()).toBeTrue();
  });

  it('isAdmin es true para el rol admin', () => {
    guardarSesion('admin');
    const service = crear();
    expect(service.isAdmin()).toBeTrue();
  });

  it('logout limpia signals y almacenamiento', () => {
    guardarSesion();
    const service = crear();
    expect(service.isLoggedIn()).toBeTrue();

    service.logout();

    expect(service.token()).toBeNull();
    expect(service.user()).toBeNull();
    expect(service.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem('lt_token')).toBeNull();
    expect(localStorage.getItem('lt_usuario')).toBeNull();
  });

  it('ignora una sesión guardada con token expirado', () => {
    guardarSesion('user', jwtExpirado());
    const service = crear();
    expect(service.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem('lt_token')).toBeNull();
  });

  it('tokenExpirado detecta tokens vencidos y tolera tokens ilegibles', () => {
    crear();
    expect(tokenExpirado(jwtExpirado())).toBeTrue();
    expect(tokenExpirado(jwtVigente())).toBeFalse();
    expect(tokenExpirado('no-es-un-jwt')).toBeFalse();
  });

  it('propaga los errores HTTP del login sin iniciar sesión', () => {
    const service = crear();
    let error: HttpErrorResponse | undefined;
    service.login({ email: 'a@a.com', password: 'x' }).subscribe({ error: (e: HttpErrorResponse) => (error = e) });
    http.expectOne(`${api}/auth/login`).flush({ mensaje: 'Credenciales inválidas' }, { status: 401, statusText: 'Unauthorized' });
    expect(error?.status).toBe(401);
    expect(service.isLoggedIn()).toBeFalse();
  });

  describe('restoreSession', () => {
    it('no hace nada sin token', async () => {
      const service = crear();
      await service.restoreSession();
      http.expectNone(`${api}/auth/me`);
      expect(service.isLoggedIn()).toBeFalse();
    });

    it('actualiza el usuario con /auth/me', async () => {
      guardarSesion();
      const service = crear();
      const promesa = service.restoreSession();
      http.expectOne(`${api}/auth/me`).flush({ usuario: { ...usuarioDePrueba('admin'), favoritos: ['a'] } });
      await promesa;
      expect(service.isAdmin()).toBeTrue();
      expect(service.user()?.favoritos).toEqual(['a']);
    });

    it('hace logout si /auth/me responde 401', async () => {
      guardarSesion();
      const service = crear();
      const promesa = service.restoreSession();
      http.expectOne(`${api}/auth/me`).flush({ mensaje: 'Token inválido' }, { status: 401, statusText: 'Unauthorized' });
      await promesa;
      expect(service.isLoggedIn()).toBeFalse();
    });

    it('conserva el usuario cacheado ante un error de red', async () => {
      guardarSesion();
      const service = crear();
      const promesa = service.restoreSession();
      http.expectOne(`${api}/auth/me`).error(new ProgressEvent('error'), { status: 0 });
      await promesa;
      expect(service.isLoggedIn()).toBeTrue();
    });
  });
});
