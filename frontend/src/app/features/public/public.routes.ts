// src/app/features/public/public.routes.ts
import { Routes } from '@angular/router';
import { PublicLayoutComponent } from '../../layouts/public-layout/public-layout.component';

export const PUBLIC_ROUTES: Routes = [
  {
    path: '', // This is the base path for this lazy-loaded module.
              // When app.routes.ts matches '', this module is loaded, and then this '' path is matched.
    component: PublicLayoutComponent,
    children: [
      {
        path: '', // This is the default child route for the PublicLayoutComponent.
                  // It effectively means when the path is exactly what loaded PublicLayoutComponent,
                  // load LandingPageComponent.
        loadComponent: () => import('./landing-page/landing-page.component').then(c => c.LandingPageComponent),
        title: 'Welcome to ProductWise'
      },
      // Example: if you had an /about page
      // {
      //   path: 'about',
      //   loadComponent: () => import('./about-page/about-page.component').then(c => c.AboutPageComponent),
      //   title: 'About ProductWise'
      // }
    ]
  }
];