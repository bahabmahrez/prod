import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService, CurrentUser } from '../services/auth.service'; 
import { map, take } from 'rxjs/operators';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const expectedRoles = route.data['roles'] as Array<string>;

  return authService.currentUser$.pipe(
    take(1),
    map((user: CurrentUser | null) => {
      if (!user) {
        router.navigate(['/auth/login']);
        return false;
      }

      if (expectedRoles && expectedRoles.some(role => user.role === role)) {
        return true;
      } else {
        console.warn(`User with role '${user.role}' tried to access a route requiring roles: ${expectedRoles.join(', ')}`);
        router.navigate(['/']);
        return false;
      }
    })
  );
};