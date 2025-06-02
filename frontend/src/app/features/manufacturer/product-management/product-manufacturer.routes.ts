// src/app/features/manufacturer/product-management/product-manufacturer.routes.ts
import { Routes } from '@angular/router';
//import { ProductListComponent } from './product-list/product-list.component';
import { ProductFormComponent } from './product-form/product-form.component';
import { ProductListComponent } from './product-list/product-list.component';

export const PRODUCT_MANUFACTURER_ROUTES: Routes = [
  {
    path: '', // Base for /manufacturer/products
    component: ProductListComponent,
    title: 'My Products - ProductWise'
  },
  {
    path: 'new', // For /manufacturer/products/new
    component: ProductFormComponent,
    title: 'Add New Product - ProductWise',
    data: { mode: 'create' } // Pass mode to differentiate create/edit
  },
  {
    path: 'edit/:productId', // For /manufacturer/products/edit/some-id
    component: ProductFormComponent,
    title: 'Edit Product - ProductWise',
    data: { mode: 'edit' }
  }
  // No direct route for delete; it's usually an action from the list.
];