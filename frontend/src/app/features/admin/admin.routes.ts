// src/app/features/admin/admin.routes.ts
import { Routes } from '@angular/router';
import { AdminLayoutComponent } from '../../layouts/admin-layout/admin-layout.component';
import { authGuard } from '../../core/guards/auth.guard'; // Not strictly needed here if on parent
import { roleGuard } from '../../core/guards/role.guard';   // Not strictly needed here if on parent

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./dashboard/dashboard.component').then(c => c.AdminDashboardComponent),
        title: 'Admin Dashboard - ProductWise'
      },
      {
        path: 'manufacturer-verification',
        loadComponent: () => import('./manufacturer-verification/manufacturer-verification-list/manufacturer-verification-list.component').then(c => c.ManufacturerVerificationListComponent),
        title: 'Verify Manufacturers - ProductWise'
      },
      {
        path: 'manufacturer-verification/:id',
        loadComponent: () => import('./manufacturer-verification/manufacturer-verification-detail/manufacturer-verification-detail.component').then(c => c.ManufacturerVerificationDetailComponent),
        title: 'Review Manufacturer Application - ProductWise'
      },
      {
        path: 'notifications',
        loadComponent: () => import('./notification-center/notification-list/notification-list.component').then(c => c.NotificationListComponent),
        title: 'Admin Notifications - ProductWise'
      },
      {
        path: 'categories',
        loadComponent: () => import('./category-management/category-list/category-list.component').then(c => c.CategoryListComponent),
        title: 'Manage Categories - ProductWise'
      },
      {
        path: 'categories/new', // Route for creating a new category
        loadComponent: () => import('./category-management/category-form/category-form.component').then(c => c.CategoryFormComponent),
        data: { mode: 'create' },
        title: 'Add New Category - ProductWise'
      },
      {
        path: 'categories/edit/:id', // Route for editing an existing category
        loadComponent: () => import('./category-management/category-form/category-form.component').then(c => c.CategoryFormComponent),
        data: { mode: 'edit' },
        title: 'Edit Category - ProductWise'
      },
       {
        path: 'users',
        loadComponent: () => import('./user-management/user-list/user-list.component').then(c => c.UserListComponent),
        title: 'Manage Users - ProductWise'
      },
      {
        path: 'users/edit/:id', // Route for editing an existing user
        loadComponent: () => import('./user-management/user-form/user-form.component').then(c => c.UserFormComponent), // Assuming UserFormComponent
        data: { mode: 'edit' }, // No 'create' mode for admin creating users, they self-register
        title: 'Edit User - ProductWise'
      },
      {
        path: 'products',
        loadComponent: () => import('./product-management/admin-product-list/admin-product-list.component').then(c => c.AdminProductListComponent),
        title: 'Manage All Products - ProductWise'
      },
      {
        path: 'products/edit/:id', // Route for editing an existing product by admin
        loadComponent: () => import('./product-management/admin-product-form/admin-product-form.component').then(c => c.AdminProductFormComponent),
        // No 'create' mode for admin here, data: { mode: 'edit' } is implicit by path
        title: 'Edit Product (Admin) - ProductWise'
      },
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      }
    ]
  }
];