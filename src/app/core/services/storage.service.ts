import { Injectable } from '@angular/core';

/** Wrapper seguro de localStorage (modo privado, cuota llena, etc.). */
@Injectable({ providedIn: 'root' })
export class StorageService {
  get(clave: string): string | null {
    try {
      return localStorage.getItem(clave);
    } catch {
      return null;
    }
  }

  set(clave: string, valor: string): void {
    try {
      localStorage.setItem(clave, valor);
    } catch {
      /* almacenamiento no disponible: se ignora */
    }
  }

  remove(clave: string): void {
    try {
      localStorage.removeItem(clave);
    } catch {
      /* almacenamiento no disponible: se ignora */
    }
  }

  getJson<T>(clave: string): T | null {
    const crudo = this.get(clave);
    if (!crudo) {
      return null;
    }
    try {
      return JSON.parse(crudo) as T;
    } catch {
      return null;
    }
  }

  setJson(clave: string, valor: unknown): void {
    this.set(clave, JSON.stringify(valor));
  }
}
