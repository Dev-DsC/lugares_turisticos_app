import { HttpClient } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LugarResumen } from '../models/lugar';
import { mensajeDeError } from '../utils/http-error';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

interface FavoritosRespuesta {
  favoritos: string[];
}

@Injectable({ providedIn: 'root' })
export class FavoritosService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly api = `${environment.apiUrl}/usuarios/me/favoritos`;

  private readonly _ids = signal<ReadonlySet<string>>(new Set());
  readonly ids = this._ids.asReadonly();
  readonly total = computed(() => this._ids().size);

  constructor() {
    // Sincroniza los favoritos al iniciar o cerrar sesión.
    effect(
      () => {
        if (this.auth.isLoggedIn()) {
          void this.cargar();
        } else {
          this._ids.set(new Set());
        }
      },
      { allowSignalWrites: true },
    );
  }

  esFavorito(lugarId: string): boolean {
    return this._ids().has(lugarId);
  }

  listar(): Observable<LugarResumen[]> {
    return this.http.get<LugarResumen[]>(this.api);
  }

  async cargar(): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      this._ids.set(new Set());
      return;
    }
    try {
      const lista = await firstValueFrom(this.listar());
      this._ids.set(new Set(lista.map((l) => l._id)));
    } catch {
      /* se conserva el estado previo */
    }
  }

  /** Alterna el favorito de forma optimista; revierte si el servidor falla. Devuelve true si tuvo éxito. */
  async toggle(lugarId: string): Promise<boolean> {
    if (!this.auth.isLoggedIn()) {
      return false;
    }
    const previo = this._ids();
    const eraFavorito = previo.has(lugarId);
    const siguiente = new Set(previo);
    if (eraFavorito) {
      siguiente.delete(lugarId);
    } else {
      siguiente.add(lugarId);
    }
    this._ids.set(siguiente);

    const url = `${this.api}/${lugarId}`;
    try {
      const resp = await firstValueFrom(
        eraFavorito ? this.http.delete<FavoritosRespuesta>(url) : this.http.put<FavoritosRespuesta>(url, {}),
      );
      if (Array.isArray(resp?.favoritos)) {
        this._ids.set(new Set(resp.favoritos));
      }
      return true;
    } catch (err) {
      this._ids.set(previo);
      void this.toast.error(mensajeDeError(err));
      return false;
    }
  }
}
