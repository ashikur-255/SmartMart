import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // ── Public Route ──
  {
    path: 'login',
    loadComponent: () =>
      import('./components/auth/login/login.component').then(m => m.LoginComponent)
  },

  // ── Protected Routes (Lazy Load Layout) ──
  {
    path: '',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./components/layout/layout.routes').then(m => m.LAYOUT_ROUTES)
  },

  // ── Fallback ──
  { path: '**', redirectTo: 'login' }
];