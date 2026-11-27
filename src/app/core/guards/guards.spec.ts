import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { guardarSesion } from '../../../testing/test-utils';
import { adminGuard } from './admin.guard';
import { authGuard } from './auth.guard';
import { guestGuard } from './guest.guard';

describe('guards', () => {
  let router: Router;

  function ejecutar(guard: CanActivateFn, url = '/lugar/1'): boolean | string {
    const estado = { url } as RouterStateSnapshot;
    const resultado = TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, estado));
    return resultado instanceof UrlTree ? router.serializeUrl(resultado) : (resultado as boolean);
  }

  function configurar(rol?: 'user' | 'admin'): void {
    localStorage.clear();
    if (rol) {
      guardarSesion(rol);
    }
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    router = TestBed.inject(Router);
  }

  afterEach(() => localStorage.clear());

  describe('authGuard', () => {
    it('permite el paso con sesión', () => {
      configurar('user');
      expect(ejecutar(authGuard)).toBeTrue();
    });

    it('redirige a /login con returnUrl sin sesión', () => {
      configurar();
      expect(ejecutar(authGuard, '/tabs/perfil')).toBe('/login?returnUrl=%2Ftabs%2Fperfil');
    });
  });

  describe('adminGuard', () => {
    it('permite a un admin', () => {
      configurar('admin');
      expect(ejecutar(adminGuard)).toBeTrue();
    });

    it('manda a un usuario normal a /tabs/explorar', () => {
      configurar('user');
      expect(ejecutar(adminGuard)).toBe('/tabs/explorar');
    });

    it('manda a un invitado a /login con returnUrl', () => {
      configurar();
      expect(ejecutar(adminGuard, '/admin/lugares/nuevo')).toBe('/login?returnUrl=%2Fadmin%2Flugares%2Fnuevo');
    });
  });

  describe('guestGuard', () => {
    it('permite a un invitado', () => {
      configurar();
      expect(ejecutar(guestGuard)).toBeTrue();
    });

    it('redirige a /tabs/explorar a quien ya tiene sesión', () => {
      configurar('user');
      expect(ejecutar(guestGuard)).toBe('/tabs/explorar');
    });
  });
});
