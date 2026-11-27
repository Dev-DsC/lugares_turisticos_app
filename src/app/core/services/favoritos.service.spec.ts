import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { guardarSesion } from '../../../testing/test-utils';
import { FavoritosService } from './favoritos.service';
import { ToastService } from './toast.service';

describe('FavoritosService', () => {
  let service: FavoritosService;
  let http: HttpTestingController;
  let toast: jasmine.SpyObj<ToastService>;
  const url = `${environment.apiUrl}/usuarios/me/favoritos`;

  function configurar(conSesion: boolean): void {
    localStorage.clear();
    if (conSesion) {
      guardarSesion();
    }
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['error', 'exito', 'info']);
    toast.error.and.resolveTo();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: ToastService, useValue: toast }],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(FavoritosService);
  }

  /** El effect del servicio carga los favoritos al detectar la sesión. */
  async function cargaInicial(ids: string[]): Promise<void> {
    TestBed.flushEffects();
    http.expectOne(url).flush(ids.map((_id) => ({ _id })));
    await new Promise<void>((resolver) => setTimeout(resolver));
  }

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('carga los favoritos al haber sesión', async () => {
    configurar(true);
    await cargaInicial(['a', 'b']);
    expect(service.total()).toBe(2);
    expect(service.esFavorito('a')).toBeTrue();
  });

  it('sin sesión no pide nada y toggle devuelve false', async () => {
    configurar(false);
    TestBed.flushEffects();
    http.expectNone(url);
    expect(await service.toggle('a')).toBeFalse();
    expect(service.total()).toBe(0);
  });

  it('toggle añade de forma optimista y confirma con la respuesta', async () => {
    configurar(true);
    await cargaInicial([]);

    const promesa = service.toggle('a');
    expect(service.esFavorito('a')).toBeTrue(); // optimista, antes de la respuesta

    const req = http.expectOne(`${url}/a`);
    expect(req.request.method).toBe('PUT');
    req.flush({ favoritos: ['a'] });

    expect(await promesa).toBeTrue();
    expect(service.esFavorito('a')).toBeTrue();
  });

  it('toggle quita con DELETE cuando ya era favorito', async () => {
    configurar(true);
    await cargaInicial(['a']);

    const promesa = service.toggle('a');
    expect(service.esFavorito('a')).toBeFalse();
    const req = http.expectOne(`${url}/a`);
    expect(req.request.method).toBe('DELETE');
    req.flush({ favoritos: [] });

    expect(await promesa).toBeTrue();
    expect(service.esFavorito('a')).toBeFalse();
  });

  it('revierte el cambio y avisa si el servidor falla (añadir)', async () => {
    configurar(true);
    await cargaInicial([]);

    const promesa = service.toggle('a');
    expect(service.esFavorito('a')).toBeTrue();
    http.expectOne(`${url}/a`).flush({ mensaje: 'Lugar no encontrado' }, { status: 404, statusText: 'Not Found' });

    expect(await promesa).toBeFalse();
    expect(service.esFavorito('a')).toBeFalse();
    expect(toast.error).toHaveBeenCalledWith('Lugar no encontrado');
  });

  it('revierte el cambio si el servidor falla (quitar)', async () => {
    configurar(true);
    await cargaInicial(['a']);

    const promesa = service.toggle('a');
    expect(service.esFavorito('a')).toBeFalse();
    http.expectOne(`${url}/a`).error(new ProgressEvent('error'), { status: 0 });

    expect(await promesa).toBeFalse();
    expect(service.esFavorito('a')).toBeTrue();
    expect(toast.error).toHaveBeenCalledWith('No hay conexión con el servidor');
  });
});
