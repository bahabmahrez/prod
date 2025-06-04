import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService, CurrentUser } from '../services/auth.service';
import { map, take } from 'rxjs/operators';

export const manufacturerStatusGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const expectedStatuses = route.data['statuses'] as Array<string>; 

  if (!expectedStatuses || expectedStatuses.length === 0) {
    console.warn('ManufacturerStatusGuard used without expected statuses in route data.');
    return true; 
  }

  return authService.currentUser$.pipe(
    take(1),
    map((user: CurrentUser | null) => {
      if (!user || user.role !== 'manufacturer' || !user.manufacturerDetails) {
        router.navigate(['/auth/login']);
        return false;
      }

      const currentStatus = user.manufacturerDetails.verificationStatus;
      if (expectedStatuses.includes(currentStatus)) {
        return true;
      } else {
        console.warn(`Manufacturer with status '${currentStatus}' tried to access route requiring statuses: ${expectedStatuses.join(', ')}`);
        if (currentStatus === 'pending') {
            router.navigate(['/manufacturer/pending']);
        } else if (currentStatus === 'resubmit_required') {
            router.navigate(['/manufacturer/resubmit']);
        } else {
            router.navigate(['/manufacturer/dashboard']); 
        }
        return false;
      }
    })
  );
};