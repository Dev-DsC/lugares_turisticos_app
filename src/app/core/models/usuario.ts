export type Rol = 'user' | 'admin';

export interface Usuario {
  _id: string;
  nombre: string;
  email: string;
  role: Rol;
  favoritos?: string[];
}

export interface AuthRespuesta {
  token: string;
  usuario: Usuario;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegistroInput extends LoginInput {
  nombre: string;
}
