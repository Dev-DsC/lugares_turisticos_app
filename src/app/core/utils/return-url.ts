/** Devuelve la URL solo si es una ruta interna segura (empieza por "/" y no por "//"). */
export function returnUrlSegura(url: string | null | undefined): string | null {
  if (url && url.startsWith('/') && !url.startsWith('//')) {
    return url;
  }
  return null;
}
