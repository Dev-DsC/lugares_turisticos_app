import { model, Schema, type HydratedDocument, type Model, type Types } from 'mongoose';

export const CATEGORIAS = ['playa', 'montana', 'ciudad', 'naturaleza', 'historico', 'cultural'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export interface IComentario {
  texto: string;
  puntuacion: number;
  autor: Types.ObjectId;
  fechaCreacion: Date;
  fechaEdicion?: Date;
}

export interface ILugar {
  nombre: string;
  descripcion: string;
  ciudad: string;
  pais: string;
  categoria: Categoria;
  imagen: string;
  ubicacion?: { lat: number; lng: number };
  valoracionPromedio: number;
  totalValoraciones: number;
  autor?: Types.ObjectId;
  comentarios: Types.DocumentArray<IComentario>;
  createdAt: Date;
  updatedAt: Date;
}

export type LugarDoc = HydratedDocument<ILugar>;

const comentarioSchema = new Schema<IComentario>({
  texto: { type: String, required: true, trim: true, minlength: 1, maxlength: 500 },
  puntuacion: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
    validate: { validator: Number.isInteger, message: 'La puntuación debe ser un entero' },
  },
  autor: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true },
  fechaCreacion: { type: Date, default: Date.now },
  fechaEdicion: { type: Date },
});

const ubicacionSchema = new Schema(
  {
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
  },
  { _id: false },
);

const lugarSchema = new Schema<ILugar>(
  {
    nombre: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    descripcion: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    ciudad: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    pais: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    categoria: { type: String, enum: CATEGORIAS, required: true },
    imagen: { type: String, required: true, trim: true, maxlength: 500 },
    ubicacion: { type: ubicacionSchema },
    valoracionPromedio: { type: Number, default: 0 },
    totalValoraciones: { type: Number, default: 0 },
    autor: { type: Schema.Types.ObjectId, ref: 'Usuario' },
    comentarios: [comentarioSchema],
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Nombre único sin distinguir mayúsculas/minúsculas
lugarSchema.index({ nombre: 1 }, { unique: true, collation: { locale: 'es', strength: 2 } });
lugarSchema.index({ valoracionPromedio: -1, totalValoraciones: -1 });
lugarSchema.index({ createdAt: -1 });

/** Recalcula promedio (1 decimal) y total a partir de los comentarios embebidos. */
export function recalcularValoracion(lugar: { comentarios: ArrayLike<{ puntuacion: number }> } & {
  valoracionPromedio: number;
  totalValoraciones: number;
}): void {
  const total = lugar.comentarios.length;
  let suma = 0;
  for (let i = 0; i < total; i++) suma += lugar.comentarios[i].puntuacion;
  lugar.totalValoraciones = total;
  lugar.valoracionPromedio = total === 0 ? 0 : Math.round((suma / total) * 10) / 10;
}

export const Lugar: Model<ILugar> = model<ILugar>('Lugar', lugarSchema);
