import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tabs/explorar' },
  {
    path: 'tabs',
    loadComponent: () => import('./features/tabs/tabs.page').then((m) => m.TabsPage),
    children: [
      {
        path: 'explorar',
        loadComponent: () => import('./features/explorar/explorar.page').then((m) => m.ExplorarPage),
      },
      {
        path: 'mapa',
        loadComponent: () => import('./features/mapa/mapa.page').then((m) => m.MapaPage),
      },
      {
        path: 'favoritos',
        loadComponent: () => import('./features/favoritos/favoritos.page').then((m) => m.FavoritosPage),
      },
      {
        path: 'perfil',
        loadComponent: () => import('./features/perfil/perfil.page').then((m) => m.PerfilPage),
      },
      { path: '', pathMatch: 'full', redirectTo: 'explorar' },
    ],
  },
  {
    path: 'lugar/:id',
    loadComponent: () =>
      import('./features/lugar-detalle/lugar-detalle.page').then((m) => m.LugarDetallePage),
  },
  {
    path: 'admin/lugares/nuevo',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/lugar-form/lugar-form.page').then((m) => m.LugarFormPage),
  },
  {
    path: 'admin/lugares/:id/editar',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/lugar-form/lugar-form.page').then((m) => m.LugarFormPage),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'registro',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/registro/registro.page').then((m) => m.RegistroPage),
  },
  { path: '**', redirectTo: 'tabs/explorar' },
];
