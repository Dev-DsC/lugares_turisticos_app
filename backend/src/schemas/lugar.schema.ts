import { z } from 'zod';
import { CATEGORIAS } from '../models/lugar.model';

const texto = (campo: string, min: number, max: number) =>
  z
    .string({ error: `${campo} es obligatorio` })
    .trim()
    .min(min, `${campo} debe tener al menos ${min} caracteres`)
    .max(max, `${campo} no puede superar los ${max} caracteres`);

export const lugarInputSchema = z.object({
  nombre: texto('El nombre', 2, 80),
  descripcion: texto('La descripción', 10, 2000),
  ciudad: texto('La ciudad', 2, 80),
  pais: texto('El país', 2, 80),
  categoria: z.enum(CATEGORIAS, { error: `La categoría debe ser una de: ${CATEGORIAS.join(', ')}` }),
  imagen: z
    .string({ error: 'La imagen es obligatoria' })
    .trim()
    .max(500, 'La URL de la imagen no puede superar los 500 caracteres')
    .refine((v) => v.startsWith('https://'), 'La imagen debe ser una URL https')
    .refine((v) => URL.canParse(v), 'La URL de la imagen no es válida'),
  ubicacion: z
    .object({
      lat: z.number({ error: 'Latitud no válida' }).min(-90, 'Latitud fuera de rango').max(90, 'Latitud fuera de rango'),
      lng: z
        .number({ error: 'Longitud no válida' })
        .min(-180, 'Longitud fuera de rango')
        .max(180, 'Longitud fuera de rango'),
    })
    .optional(),
});

export const listadoQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  categoria: z.enum(CATEGORIAS).optional(),
  orden: z.enum(['nombre', 'valoracion', 'recientes']).default('nombre'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const comentarioInputSchema = z.object({
  texto: texto('El texto', 1, 500),
  puntuacion: z
    .number({ error: 'La puntuación debe ser un número' })
    .int('La puntuación debe ser un entero')
    .min(1, 'La puntuación mínima es 1')
    .max(5, 'La puntuación máxima es 5'),
});

export type LugarInput = z.infer<typeof lugarInputSchema>;
export type ListadoQuery = z.infer<typeof listadoQuerySchema>;
export type ComentarioInput = z.infer<typeof comentarioInputSchema>;
