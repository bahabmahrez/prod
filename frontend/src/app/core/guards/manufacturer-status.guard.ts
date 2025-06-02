// src/app/core/guards/manufacturer-status.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService, CurrentUser } from '../services/auth.service';
import { map, take } from 'rxjs/operators';

export const manufacturerStatusGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const expectedStatuses = route.data['statuses'] as Array<string>; // e.g., ['approved'] or ['pending', 'resubmit_required']

  if (!expectedStatuses || expectedStatuses.length === 0) {
    console.warn('ManufacturerStatusGuard used without expected statuses in route data.');
    return true; // Or false, depending on desired default behavior
  }

  return authService.currentUser$.pipe(
    take(1),
    map((user: CurrentUser | null) => {
      if (!user || user.role !== 'manufacturer' || !user.manufacturerDetails) {
        // Not a manufacturer or no details, redirect (AuthGuard/RoleGuard should handle most of this)
        router.navigate(['/auth/login']);
        return false;
      }

      const currentStatus = user.manufacturerDetails.verificationStatus;
      if (expectedStatuses.includes(currentStatus)) {
        return true;
      } else {
        console.warn(`Manufacturer with status '${currentStatus}' tried to access route requiring statuses: ${expectedStatuses.join(', ')}`);
        // Redirect to a relevant page based on their actual status or a general manufacturer page
        // For example, if trying to access dashboard but status is 'pending', redirect to 'pending' page.
        // This logic can be more sophisticated.
        if (currentStatus === 'pending') {
            router.navigate(['/manufacturer/pending']);
        } else if (currentStatus === 'resubmit_required') {
            router.navigate(['/manufacturer/resubmit']);
        } else {
            router.navigate(['/manufacturer/dashboard']); // Default or an error page
        }
        return false;
      }
    })
  );
};