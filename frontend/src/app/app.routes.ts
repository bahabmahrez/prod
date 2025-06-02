// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  // >>> THIS MUST BE THE ROUTE FOR THE LANDING PAGE (PUBLIC AREA) <<<
  {
    path: '', // This is the root path of your application
    loadChildren: () => import('./features/public/public.routes').then(m => m.PUBLIC_ROUTES),
    // If you had pathMatch: 'full' here, remove it for loadChildren.
    // It's generally not needed or problematic with loadChildren.
  },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then(m => m.AUTH_ROUTES)
  },
  {
    path: 'manufacturer',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['manufacturer'] },
    loadChildren: () => import('./features/manufacturer/manufacturer.routes').then(m => m.MANUFACTURER_ROUTES)
  },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['admin'] },
    loadChildren: () => import('./features/admin/admin.routes').then(m => m.ADMIN_ROUTES)
  },
  {
    path: 'not-found',
    loadComponent: () => import('./shared/components/not-found/not-found.component').then(c => c.NotFoundComponent)
  },
  {
    path: '**', // Wildcard must be last
    redirectTo: '/not-found'
  }
];