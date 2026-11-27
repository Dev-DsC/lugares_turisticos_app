const UNIDADES: { limite: number; divisor: number; unidad: Intl.RelativeTimeFormatUnit }[] = [
  { limite: 60, divisor: 1, unidad: 'second' },
  { limite: 3600, divisor: 60, unidad: 'minute' },
  { limite: 86400, divisor: 3600, unidad: 'hour' },
  { limite: 2592000, divisor: 86400, unidad: 'day' },
  { limite: 31536000, divisor: 2592000, unidad: 'month' },
];

const formato = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });

/** Fecha relativa en español ("hace 3 días"). */
export function fechaRelativa(iso: string, ahora: number = Date.now()): string {
  const segundos = Math.round((new Date(iso).getTime() - ahora) / 1000);
  const abs = Math.abs(segundos);
  for (const { limite, divisor, unidad } of UNIDADES) {
    if (abs < limite) {
      return formato.format(Math.round(segundos / divisor), unidad);
    }
  }
  return formato.format(Math.round(segundos / 31536000), 'year');
}

export function iniciales(nombre: string | null | undefined): string {
  if (!nombre) {
    return '?';
  }
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase() || '?';
}
