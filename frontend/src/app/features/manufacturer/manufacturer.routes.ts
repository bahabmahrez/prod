// src/app/features/manufacturer/manufacturer.routes.ts
import { Routes } from '@angular/router';
import { ManufacturerLayoutComponent } from '../../layouts/manufacturer-layout/manufacturer-layout.component';
import { ApplicationPendingPageComponent } from './application-pending-page/application-pending-page.component';
import { authGuard } from '../../core/guards/auth.guard'; // Assuming guards are in core
import { roleGuard } from '../../core/guards/role.guard';
import { manufacturerStatusGuard } from '../../core/guards/manufacturer-status.guard';
import { ApplicationResubmitPageComponent } from './application-resubmit-page/application-resubmit-page.component';
import { ManufacturerDashboardComponent } from './dashboard/dashboard.component';
import { ProfileComponent } from './profile-management/profile.component';

export const MANUFACTURER_ROUTES: Routes = [
  {
    path: '', // Base path for manufacturer feature
    component: ManufacturerLayoutComponent,
    canActivate: [authGuard, roleGuard], // Protect the whole layout
    data: { roles: ['manufacturer'] },
    children: [
      {
        path: 'pending',
        component: ApplicationPendingPageComponent,
        canActivate: [manufacturerStatusGuard],
        data: { statuses: ['pending'], pageTitle: 'Application Pending' },
        title: 'Application Pending - ProductWise'
      },
      {
        path: 'resubmit',
        component: ApplicationResubmitPageComponent,
        canActivate: [manufacturerStatusGuard], // Assuming authGuard & roleGuard are on parent
        data: { statuses: ['resubmit_required'], pageTitle: 'Update Your Application' },
        title: 'Update Application - ProductWise'
      },
      { // <--- ADD DASHBOARD ROUTE
        path: 'dashboard',
        component: ManufacturerDashboardComponent,
        canActivate: [manufacturerStatusGuard],
        data: { statuses: ['approved'], pageTitle: 'Dashboard' },
        title: 'Manufacturer Dashboard - ProductWise'
      },
      {
        path: 'profile',
        component: ProfileComponent, // Or loadComponent
        canActivate: [manufacturerStatusGuard], // Ensures only 'approved' (or other relevant statuses) can access
        data: { statuses: ['approved', 'pending', 'resubmit_required'], pageTitle: 'My Company Profile' }, // Allow access even if pending/resubmit to update info
        title: 'Company Profile - ProductWise'
      },
      {
        path: 'products',
        loadChildren: () => import('./product-management/product-manufacturer.routes').then(m => m.PRODUCT_MANUFACTURER_ROUTES),
        canActivate: [manufacturerStatusGuard], // Ensure only approved manufacturers
        data: { statuses: ['approved'] }
      },
      {
        path: '', // Default for /manufacturer if no other child matches
        redirectTo: 'dashboard', // Or 'pending' if that's more common initially
        pathMatch: 'full'
      }
    ]
  }
];