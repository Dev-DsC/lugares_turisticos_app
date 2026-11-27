import { Categoria } from './categorias';

export interface Ubicacion {
  lat: number;
  lng: number;
}

export interface LugarInput {
  nombre: string;
  descripcion: string;
  ciudad: string;
  pais: string;
  categoria: Categoria;
  imagen: string;
  ubicacion?: Ubicacion;
}

export interface LugarResumen extends LugarInput {
  _id: string;
  valoracionPromedio: number;
  totalValoraciones: number;
  createdAt: string;
  updatedAt: string;
}

export interface AutorPublico {
  _id: string;
  nombre: string;
}

export interface Comentario {
  _id: string;
  texto: string;
  puntuacion: number;
  fechaCreacion: string;
  fechaEdicion?: string;
  autor: AutorPublico | null;
}

export interface Lugar extends LugarResumen {
  comentarios: Comentario[];
  autor?: AutorPublico | null;
}

export interface ComentarioInput {
  texto: string;
  puntuacion: number;
}

export type OrdenLugares = 'nombre' | 'valoracion' | 'recientes';

export interface FiltrosLugares {
  q?: string;
  categoria?: Categoria | '';
  orden?: OrdenLugares;
  page?: number;
  limit?: number;
}
