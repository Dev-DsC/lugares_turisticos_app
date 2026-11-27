import { HttpErrorResponse } from '@angular/common/http';
import { mensajeDeError } from './http-error';

describe('mensajeDeError', () => {
  it('usa el mensaje del cuerpo de la API', () => {
    const err = new HttpErrorResponse({ status: 409, error: { mensaje: 'Ya existe un lugar con ese nombre' } });
    expect(mensajeDeError(err)).toBe('Ya existe un lugar con ese nombre');
  });

  it('informa de falta de conexión cuando status es 0', () => {
    expect(mensajeDeError(new HttpErrorResponse({ status: 0 }))).toBe('No hay conexión con el servidor');
  });

  it('informa del rate limit con 429', () => {
    const err = new HttpErrorResponse({ status: 429, error: { mensaje: 'otro' } });
    expect(mensajeDeError(err)).toBe('Demasiados intentos, espera unos minutos');
  });

  it('devuelve un mensaje genérico para errores 500 sin cuerpo', () => {
    expect(mensajeDeError(new HttpErrorResponse({ status: 500 }))).toBe('Error del servidor, inténtalo más tarde');
  });

  it('devuelve un mensaje genérico para errores desconocidos', () => {
    expect(mensajeDeError(new Error('boom'))).toBe('Ha ocurrido un error inesperado');
    expect(mensajeDeError(null)).toBe('Ha ocurrido un error inesperado');
  });
});
