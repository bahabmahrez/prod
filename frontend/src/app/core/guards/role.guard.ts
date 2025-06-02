// src/app/core/guards/role.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService, CurrentUser } from '../services/auth.service'; // Import CurrentUser
import { map, take } from 'rxjs/operators';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const expectedRoles = route.data['roles'] as Array<string>;

  return authService.currentUser$.pipe(
    take(1),
    map((user: CurrentUser | null) => {
      if (!user) {
        // Should be caught by AuthGuard first, but as a fallback
        router.navigate(['/auth/login']);
        return false;
      }

      if (expectedRoles && expectedRoles.some(role => user.role === role)) {
        return true; // User has one of the expected roles
      } else {
        // User does not have the required role, redirect
        // Redirect to a 'forbidden' page or home page
        console.warn(`User with role '${user.role}' tried to access a route requiring roles: ${expectedRoles.join(', ')}`);
        router.navigate(['/']); // Or a dedicated 'access-denied' page
        return false;
      }
    })
  );
};