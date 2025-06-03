import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatGridListModule } from '@angular/material/grid-list'; // Not used in template, can remove if not needed elsewhere
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';

import { AuthService, CurrentUser } from '../../../core/services/auth.service';
import { ProductService, ProductListResponse } from '../../../core/services/product.service';
import { ApiService } from '../../../core/services/api.service'; // Inject ApiService to fetch reviews
import { Product } from '../../../core/models/product.model';
import { Review } from '../../../core/models/review.model';
import { Observable, forkJoin, of, EMPTY } from 'rxjs';
import { map, catchError, finalize, switchMap, tap, filter, toArray } from 'rxjs/operators';

interface StatCard {
  title: string;
  value: string | number;
  icon: string;
  colorClass: string;
  routerLink?: string;
}

@Component({
  selector: 'app-manufacturer-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    // MatGridListModule, // Remove if not used
    MatIconModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class ManufacturerDashboardComponent implements OnInit {
  public authService = inject(AuthService);
  private productService = inject(ProductService);
  private apiService = inject(ApiService); // Inject ApiService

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
      this.stats = this.getErrorStats('Manufacturer details missing.');
      return;
    }

    this.productService.getManufacturerProducts(1, 9999, 'createdAt_desc', { isActive: undefined }).pipe(
      switchMap((response: ProductListResponse) => {
        const products = response.products;
        if (!products || products.length === 0) {
          return of({ // Return an observable with processed stats for no products
            productsResponse: response,
            overallAverageRating: 'N/A',
            totalReviewsCount: 0
          });
        }

        // Create an array of Observables, each fetching reviews for a product
        const reviewRequests: Observable<{ productId: string, averageRating: number, reviewCount: number }>[] = products.map(product =>
          this.apiService.get<{ reviews: Review[], count: number }>(`/products/${product._id}/reviews`).pipe(
            map(reviewData => {
              if (reviewData.reviews && reviewData.reviews.length > 0) {
                const sumOfRatings = reviewData.reviews.reduce((acc, rev) => acc + rev.rating, 0);
                return {
                  productId: product._id,
                  averageRating: sumOfRatings / reviewData.reviews.length,
                  reviewCount: reviewData.reviews.length
                };
              }
              return { productId: product._id, averageRating: 0, reviewCount: 0 }; // No reviews, avg is 0
            }),
            catchError(err => {
              console.warn(`Failed to fetch reviews for product ${product._id}`, err);
              return of({ productId: product._id, averageRating: 0, reviewCount: 0 }); // Treat error as no reviews for this product
            })
          )
        );

        return forkJoin(reviewRequests).pipe(
          map(productReviewStats => {
            const validProductRatings = productReviewStats.filter(stat => stat.reviewCount > 0);
            let overallAverageRating: string | number = 'N/A';
            let totalReviewsCount = 0;

            if (validProductRatings.length > 0) {
              const sumOfAllAverageRatings = validProductRatings.reduce((acc, stat) => acc + stat.averageRating, 0);
              overallAverageRating = parseFloat((sumOfAllAverageRatings / validProductRatings.length).toFixed(1));
              totalReviewsCount = productReviewStats.reduce((acc, stat) => acc + stat.reviewCount, 0);
            }
            
            return {
              productsResponse: response,
              overallAverageRating,
              totalReviewsCount // Though not directly displayed as a stat card, it's calculated
            };
          })
        );
      }),
      tap(processedData => { // Use tap for side effects like updating stats
        if (!processedData) return; // Should not happen if catchError returns a value

        const { productsResponse, overallAverageRating } = processedData;
        const products = productsResponse.products;
        const totalProducts = productsResponse.count;
        const activeProducts = products.filter(p => p.isActive).length; // This count is from the potentially limited products list
        const inactiveProducts = totalProducts - products.filter(p => p.isActive && products.find(pr => pr._id === p._id)).length; // More accurate inactive count based on total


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
          { title: 'Active Products', value: activeProducts, icon: 'check_circle_outline', colorClass: 'bg-green' /* ... */ },
          { title: 'Inactive Products', value: inactiveProducts < 0 ? 0 : inactiveProducts, icon: 'remove_circle_outline', colorClass: 'bg-gray' /* ... */ },
          { title: 'Product Categories Used', value: uniqueCategoryIds.size, icon: 'category', colorClass: 'bg-purple' },
          { title: 'Avg. Product Rating', value: overallAverageRating, icon: 'star_rate', colorClass: 'bg-yellow' },
          //{ title: 'Total Product Scans', value: 'N/A', icon: 'qr_code_scanner', colorClass: 'bg-teal' },
        ];
      }),
      catchError(err => {
        console.error('Error loading dashboard data or processing reviews', err);
        this.stats = this.getErrorStats('Could not load dashboard data.');
        return EMPTY; // Return EMPTY or of(null) so subscribe completes
      }),
      finalize(() => this.isLoading = false)
    ).subscribe();
  }

  private getErrorStats(errorMessage: string): StatCard[] {
    // You can customize this based on how you want to display errors in cards
    return [
      { title: 'Total Products', value: 'Error', icon: 'inventory_2', colorClass: 'bg-red' },
      { title: 'Avg. Product Rating', value: 'Error', icon: 'star_rate', colorClass: 'bg-red' },
      { title: 'Total Product Scans', value: 'Error', icon: 'qr_code_scanner', colorClass: 'bg-red' },
      // Add other stat cards with 'Error' state if desired
    ];
  }
}