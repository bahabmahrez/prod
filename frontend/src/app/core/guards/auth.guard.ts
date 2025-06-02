// src/app/core/guards/auth.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { map, take } from 'rxjs/operators';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.isAuthenticated$.pipe(
    take(1), // Take the first emission to prevent ongoing subscriptions
    map(isAuthenticated => {
      if (isAuthenticated) {
        return true; // User is authenticated, allow access
      } else {
        // User is not authenticated, redirect to login page
        // Pass the attempted URL as a query parameter for redirect after login
        router.navigate(['/auth/login'], { queryParams: { returnUrl: state.url } });
        return false;
      }
    })
  );
};