export const environment = {
  production: true,
  // Detrás de nginx (Docker) la API se sirve en la misma origin bajo /api.
  // Para builds nativos (Capacitor: Android/iOS) debe ser una URL absoluta,
  // p. ej. 'https://api.midominio.com/api', porque no hay proxy local.
  apiUrl: '/api',
};
