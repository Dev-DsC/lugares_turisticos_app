export type Categoria = 'playa' | 'montana' | 'ciudad' | 'naturaleza' | 'historico' | 'cultural';

export interface CategoriaInfo {
  slug: Categoria;
  label: string;
  icono: string;
}

export const CATEGORIAS: readonly CategoriaInfo[] = [
  { slug: 'playa', label: 'Playa', icono: 'sunny-outline' },
  { slug: 'montana', label: 'Montaña', icono: 'trail-sign-outline' },
  { slug: 'ciudad', label: 'Ciudad', icono: 'business-outline' },
  { slug: 'naturaleza', label: 'Naturaleza', icono: 'leaf-outline' },
  { slug: 'historico', label: 'Histórico', icono: 'library-outline' },
  { slug: 'cultural', label: 'Cultural', icono: 'color-palette-outline' },
];

export function infoCategoria(slug: string): CategoriaInfo {
  return CATEGORIAS.find((c) => c.slug === slug) ?? { slug: 'ciudad', label: slug, icono: 'location-outline' };
}
