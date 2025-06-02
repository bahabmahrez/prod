// src/app/features/manufacturer/dashboard/dashboard.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';

import { AuthService, CurrentUser } from '../../../core/services/auth.service';
import { ProductService, ProductListResponse } from '../../../core/services/product.service';
import { Product } from '../../../core/models/product.model';
import { Observable, forkJoin, of } from 'rxjs';
import { map, catchError, finalize, tap } from 'rxjs/operators';

interface StatCard {
  title: string;
  value: string | number;
  icon: string;
  colorClass: string; // e.g., 'bg-blue', 'bg-green'
  routerLink?: string;
}

@Component({
  selector: 'app-manufacturer-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatGridListModule,
    MatIconModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class ManufacturerDashboardComponent implements OnInit {
  public authService = inject(AuthService);
  private productService = inject(ProductService);

  currentUser$: Observable<CurrentUser | null> = this.authService.currentUser$;
  isLoading = true;
  stats: StatCard[] = [];

  constructor() { }

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading = true;
    const currentUser = this.authService.getCurrentUserValue();

    if (!currentUser || !currentUser.manufacturerDetails?._id) {
      console.error("Manufacturer details not available for dashboard.");
      this.isLoading = false;
      // Potentially show an error message to the user
      return;
    }

    // We need to fetch all products (not just one page) to get accurate local counts
    // OR create specific backend endpoints for these stats.
    // For now, let's fetch all (or a large number) of their products.
    // This is not ideal for very large product counts.
    const allProductsObservable = this.productService.getManufacturerProducts(1, 9999, 'createdAt_desc', { isActive: undefined });
    // If you had a specific stats endpoint:
    // const statsObservable = this.apiService.get<any>('/manufacturers/me/dashboard-stats');

    allProductsObservable.pipe(
      map((response: ProductListResponse) => {
        const products = response.products;
        const totalProducts = response.count; // Use count from API response for total
        const activeProducts = products.filter(p => p.isActive).length;
        const inactiveProducts = totalProducts - activeProducts;

        const uniqueCategoryIds = new Set(products.map(p => {
          if (typeof p.category === 'object' && p.category !== null) {
            return p.category._id;
          } else if (typeof p.category === 'string') {
            return p.category;
          }
          return null;
        }).filter(id => id !== null));

        this.stats = [
          { title: 'Total Products', value: totalProducts, icon: 'inventory_2', colorClass: 'bg-blue', routerLink: '/manufacturer/products' },
          { title: 'Active Products', value: activeProducts, icon: 'check_circle_outline', colorClass: 'bg-green', routerLink: '/manufacturer/products' /*queryParams:{isActive:true}*/ },
          { title: 'Inactive Products', value: inactiveProducts, icon: 'remove_circle_outline', colorClass: 'bg-gray', routerLink: '/manufacturer/products' /*queryParams:{isActive:false}*/ },
          { title: 'Product Categories Used', value: uniqueCategoryIds.size, icon: 'category', colorClass: 'bg-purple' },
          { title: 'Total Product Scans', value: 'N/A (Future)', icon: 'qr_code_scanner', colorClass: 'bg-teal' },
          { title: 'Avg. Product Rating', value: 'N/A (Future)', icon: 'star_rate', colorClass: 'bg-yellow' },
        ];
      }),
      catchError(err => {
        console.error('Error loading dashboard data', err);
        // this.toastr.error('Could not load dashboard statistics.', 'Error');
        this.stats = [ // Show placeholders or error states for stats
            { title: 'Total Products', value: 'Error', icon: 'inventory_2', colorClass: 'bg-red' },
            { title: 'Product Scans', value: 'Error', icon: 'qr_code_scanner', colorClass: 'bg-red' },
        ];
        return of(null);
      }),
      finalize(() => this.isLoading = false)
    ).subscribe();
  }
}