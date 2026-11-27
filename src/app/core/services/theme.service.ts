import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';

const CLAVE_TEMA = 'lt_tema';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  private readonly storage = inject(StorageService);

  private readonly _oscuro = signal(false);
  readonly oscuro = this._oscuro.asReadonly();

  /** Aplica el tema guardado o, en su defecto, la preferencia del sistema. */
  init(): void {
    const guardado = this.storage.get(CLAVE_TEMA);
    const oscuro =
      guardado !== null
        ? guardado === 'oscuro'
        : (this.doc.defaultView?.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
    this.aplicar(oscuro);
  }

  set(oscuro: boolean): void {
    this.storage.set(CLAVE_TEMA, oscuro ? 'oscuro' : 'claro');
    this.aplicar(oscuro);
  }

  toggle(): void {
    this.set(!this._oscuro());
  }

  private aplicar(oscuro: boolean): void {
    this._oscuro.set(oscuro);
    this.doc.documentElement.classList.toggle('ion-palette-dark', oscuro);
  }
}
