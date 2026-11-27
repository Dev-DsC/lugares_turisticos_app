import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { LugarInput } from '../models/lugar';
import { LugaresService } from './lugares.service';

describe('LugaresService', () => {
  let service: LugaresService;
  let http: HttpTestingController;
  const base = `${environment.apiUrl}/lugares`;
  const vacio = { data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 0 } };

  const input: LugarInput = {
    nombre: 'Machu Picchu',
    descripcion: 'Ciudadela inca en los Andes peruanos',
    ciudad: 'Cusco',
    pais: 'Perú',
    categoria: 'historico',
    imagen: 'https://example.com/mp.jpg',
    ubicacion: { lat: -13.16, lng: -72.54 },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(LugaresService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('listar sin filtros no envía parámetros', () => {
    service.listar().subscribe();
    const req = http.expectOne(base);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys().length).toBe(0);
    req.flush(vacio);
  });

  it('listar envía q (recortada), categoria, orden, page y limit', () => {
    service.listar({ q: '  paris ', categoria: 'ciudad', orden: 'valoracion', page: 2, limit: 10 }).subscribe();
    const req = http.expectOne((r) => r.url === base);
    expect(req.request.params.get('q')).toBe('paris');
    expect(req.request.params.get('categoria')).toBe('ciudad');
    expect(req.request.params.get('orden')).toBe('valoracion');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('limit')).toBe('10');
    req.flush(vacio);
  });

  it('listar omite q y categoria vacíos', () => {
    service.listar({ q: '   ', categoria: '' }).subscribe();
    const req = http.expectOne(base);
    expect(req.request.params.has('q')).toBeFalse();
    expect(req.request.params.has('categoria')).toBeFalse();
    req.flush(vacio);
  });

  it('mapa hace GET a /lugares/mapa', () => {
    service.mapa().subscribe();
    const req = http.expectOne(`${base}/mapa`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('obtener hace GET a /lugares/:id', () => {
    service.obtener('abc').subscribe();
    const req = http.expectOne(`${base}/abc`);
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('crear hace POST con el cuerpo', () => {
    service.crear(input).subscribe();
    const req = http.expectOne(base);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(input);
    req.flush({});
  });

  it('actualizar hace PUT a /lugares/:id', () => {
    service.actualizar('abc', input).subscribe();
    const req = http.expectOne(`${base}/abc`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(input);
    req.flush({});
  });

  it('eliminar hace DELETE a /lugares/:id', () => {
    service.eliminar('abc').subscribe();
    const req = http.expectOne(`${base}/abc`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('crearComentario hace POST a /lugares/:id/comentarios', () => {
    service.crearComentario('abc', { texto: 'Genial', puntuacion: 5 }).subscribe();
    const req = http.expectOne(`${base}/abc/comentarios`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ texto: 'Genial', puntuacion: 5 });
    req.flush({});
  });

  it('actualizarComentario hace PUT a /lugares/:id/comentarios/:cid', () => {
    service.actualizarComentario('abc', 'c1', { texto: 'Ok', puntuacion: 4 }).subscribe();
    const req = http.expectOne(`${base}/abc/comentarios/c1`);
    expect(req.request.method).toBe('PUT');
    req.flush({});
  });

  it('eliminarComentario hace DELETE a /lugares/:id/comentarios/:cid', () => {
    service.eliminarComentario('abc', 'c1').subscribe();
    const req = http.expectOne(`${base}/abc/comentarios/c1`);
    expect(req.request.method).toBe('DELETE');
    req.flush({});
  });
});
