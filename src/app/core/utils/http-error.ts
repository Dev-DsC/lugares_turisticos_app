import { HttpErrorResponse } from '@angular/common/http';

interface CuerpoError {
  mensaje?: string;
}

/** Convierte cualquier error en un mensaje legible para el usuario. */
export function mensajeDeError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'No hay conexión con el servidor';
    }
    if (err.status === 429) {
      return 'Demasiados intentos, espera unos minutos';
    }
    const cuerpo = err.error as CuerpoError | null;
    if (cuerpo && typeof cuerpo.mensaje === 'string' && cuerpo.mensaje) {
      return cuerpo.mensaje;
    }
    if (err.status >= 500) {
      return 'Error del servidor, inténtalo más tarde';
    }
  }
  return 'Ha ocurrido un error inesperado';
}
