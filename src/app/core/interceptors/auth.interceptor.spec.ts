import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { guardarSesion } from '../../../testing/test-utils';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let auth: AuthService;
  let router: Router;
  let toast: jasmine.SpyObj<ToastService>;
  const api = environment.apiUrl;

  function configurar(conSesion: boolean): void {
    localStorage.clear();
    if (conSesion) {
      guardarSesion();
    }
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['error', 'exito', 'info']);
    toast.error.and.resolveTo();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ToastService, useValue: toast },
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
  }

  afterEach(() => {
    ctrl.verify();
    localStorage.clear();
  });

  it('añade el token Bearer a las peticiones a la API', () => {
    configurar(true);
    http.get(`${api}/lugares`).subscribe();
    const req = ctrl.expectOne(`${api}/lugares`);
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${auth.token()}`);
    req.flush([]);
  });

  it('no añade el token a URLs externas', () => {
    configurar(true);
    http.get('https://tile.openstreetmap.org/1/1/1.png').subscribe();
    const req = ctrl.expectOne('https://tile.openstreetmap.org/1/1/1.png');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush('');
  });

  it('no añade cabecera si no hay sesión', () => {
    configurar(false);
    http.get(`${api}/lugares`).subscribe();
    const req = ctrl.expectOne(`${api}/lugares`);
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush([]);
  });

  it('un 401 en /auth/login NO cierra la sesión ni navega', () => {
    configurar(true);
    http.post(`${api}/auth/login`, {}).subscribe({ error: () => undefined });
    ctrl.expectOne(`${api}/auth/login`).flush({ mensaje: 'Credenciales inválidas' }, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBeTrue();
    expect(toast.error).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('un 401 en /auth/registro NO cierra la sesión', () => {
    configurar(true);
    http.post(`${api}/auth/registro`, {}).subscribe({ error: () => undefined });
    ctrl.expectOne(`${api}/auth/registro`).flush({ mensaje: 'x' }, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBeTrue();
  });

  it('un 401 con sesión hace logout, avisa y navega a /login con returnUrl', () => {
    configurar(true);
    let fallo = false;
    http.get(`${api}/usuarios/me/favoritos`).subscribe({ error: () => (fallo = true) });
    ctrl.expectOne(`${api}/usuarios/me/favoritos`).flush({ mensaje: 'Token expirado' }, { status: 401, statusText: 'Unauthorized' });

    expect(fallo).toBeTrue();
    expect(auth.isLoggedIn()).toBeFalse();
    expect(toast.error).toHaveBeenCalledWith('Tu sesión expiró');
    expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { returnUrl: router.url } });
  });

  it('un 401 sin sesión solo propaga el error', () => {
    configurar(false);
    let fallo = false;
    http.get(`${api}/usuarios/me/favoritos`).subscribe({ error: () => (fallo = true) });
    ctrl.expectOne(`${api}/usuarios/me/favoritos`).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(fallo).toBeTrue();
    expect(toast.error).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('otros errores (500) no cierran la sesión', () => {
    configurar(true);
    http.get(`${api}/lugares`).subscribe({ error: () => undefined });
    ctrl.expectOne(`${api}/lugares`).flush({}, { status: 500, statusText: 'Server Error' });
    expect(auth.isLoggedIn()).toBeTrue();
  });
});
