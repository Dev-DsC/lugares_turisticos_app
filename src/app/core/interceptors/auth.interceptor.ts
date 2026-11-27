import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/** Rutas donde un 401 no significa "sesión expirada" (credenciales erróneas o restauración de sesión). */
const RUTAS_SIN_LOGOUT = ['/auth/login', '/auth/registro', '/auth/me'];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  const esApi = req.url.startsWith(environment.apiUrl);
  const token = auth.token();
  const peticion = esApi && token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(peticion).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && esApi && token) {
        const excluida = RUTAS_SIN_LOGOUT.some((ruta) => req.url.startsWith(`${environment.apiUrl}${ruta}`));
        if (!excluida) {
          const returnUrl = router.url;
          auth.logout();
          void toast.error('Tu sesión expiró');
          void router.navigate(['/login'], { queryParams: { returnUrl } });
        }
      }
      return throwError(() => err);
    }),
  );
};
