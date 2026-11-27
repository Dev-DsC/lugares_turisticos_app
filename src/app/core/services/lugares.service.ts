import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ComentarioInput, FiltrosLugares, Lugar, LugarInput, LugarResumen } from '../models/lugar';
import { Paginado } from '../models/paginacion';

@Injectable({ providedIn: 'root' })
export class LugaresService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/lugares`;

  listar(filtros: FiltrosLugares = {}): Observable<Paginado<LugarResumen>> {
    let params = new HttpParams();
    const q = filtros.q?.trim();
    if (q) {
      params = params.set('q', q);
    }
    if (filtros.categoria) {
      params = params.set('categoria', filtros.categoria);
    }
    if (filtros.orden) {
      params = params.set('orden', filtros.orden);
    }
    if (filtros.page) {
      params = params.set('page', filtros.page);
    }
    if (filtros.limit) {
      params = params.set('limit', filtros.limit);
    }
    return this.http.get<Paginado<LugarResumen>>(this.api, { params });
  }

  mapa(): Observable<LugarResumen[]> {
    return this.http.get<LugarResumen[]>(`${this.api}/mapa`);
  }

  obtener(id: string): Observable<Lugar> {
    return this.http.get<Lugar>(`${this.api}/${id}`);
  }

  crear(datos: LugarInput): Observable<Lugar> {
    return this.http.post<Lugar>(this.api, datos);
  }

  actualizar(id: string, datos: LugarInput): Observable<Lugar> {
    return this.http.put<Lugar>(`${this.api}/${id}`, datos);
  }

  eliminar(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }

  crearComentario(lugarId: string, datos: ComentarioInput): Observable<Lugar> {
    return this.http.post<Lugar>(`${this.api}/${lugarId}/comentarios`, datos);
  }

  actualizarComentario(lugarId: string, comentarioId: string, datos: ComentarioInput): Observable<Lugar> {
    return this.http.put<Lugar>(`${this.api}/${lugarId}/comentarios/${comentarioId}`, datos);
  }

  eliminarComentario(lugarId: string, comentarioId: string): Observable<Lugar> {
    return this.http.delete<Lugar>(`${this.api}/${lugarId}/comentarios/${comentarioId}`);
  }
}
