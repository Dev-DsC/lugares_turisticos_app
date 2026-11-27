import { model, Schema, type HydratedDocument, type Model, type Types } from 'mongoose';

export type Rol = 'user' | 'admin';

export interface IUsuario {
  nombre: string;
  email: string;
  passwordHash: string;
  role: Rol;
  favoritos: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export type UsuarioDoc = HydratedDocument<IUsuario>;

const usuarioSchema = new Schema<IUsuario>(
  {
    nombre: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user', required: true },
    favoritos: [{ type: Schema.Types.ObjectId, ref: 'Lugar' }],
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  },
);

export const Usuario: Model<IUsuario> = model<IUsuario>('Usuario', usuarioSchema);
