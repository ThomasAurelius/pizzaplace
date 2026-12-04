import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Sign in · Pizza',
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: 'order',
    canActivate: [authGuard],
    title: 'Order · Pizza',
    loadComponent: () => import('./features/orders/orders').then((m) => m.Orders),
  },
  { path: '', pathMatch: 'full', redirectTo: 'order' },
  { path: '**', redirectTo: 'order' },
];
