import { fechaRelativa, iniciales } from './fecha';
import { returnUrlSegura } from './return-url';

describe('returnUrlSegura', () => {
  it('acepta rutas internas', () => {
    expect(returnUrlSegura('/lugar/1')).toBe('/lugar/1');
  });

  it('rechaza URLs externas, protocol-relative y vacías', () => {
    expect(returnUrlSegura('//evil.com')).toBeNull();
    expect(returnUrlSegura('https://evil.com')).toBeNull();
    expect(returnUrlSegura('')).toBeNull();
    expect(returnUrlSegura(undefined)).toBeNull();
  });
});

describe('fecha utils', () => {
  it('calcula iniciales', () => {
    expect(iniciales('Ana Pérez')).toBe('AP');
    expect(iniciales('maría')).toBe('M');
    expect(iniciales(null)).toBe('?');
  });

  it('formatea fechas relativas en español', () => {
    const ahora = new Date('2026-01-10T12:00:00Z').getTime();
    expect(fechaRelativa('2026-01-07T12:00:00Z', ahora)).toBe('hace 3 días');
    expect(fechaRelativa('2026-01-10T11:00:00Z', ahora)).toBe('hace 1 hora');
  });
});
