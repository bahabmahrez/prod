// src/app/core/services/product.service.ts
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs'; // map is not directly used here from 'rxjs' but from 'rxjs/operators' if needed
import { HttpParams } from '@angular/common/http';
import { ApiService } from './api.service';
import { Product, ProductFormData, ProductPrice } from '../models/product.model'; // Added ProductPrice
import { AuthService } from './auth.service';

export interface ProductListResponse {
  products: Product[];
  page: number;
  pages: number; // This is 'pages' from backend
  count: number;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private apiService = inject(ApiService);
  private authService = inject(AuthService);

  constructor() { }

  // Get products for the current logged-in manufacturer
  getManufacturerProducts(
    page: number = 1,
    pageSize: number = 10, // Changed from limit to pageSize
    sortBy: string = 'createdAt_desc', // Expect combined sort string e.g. 'name_asc'
    filters: { keyword?: string; isActive?: boolean } = {}
  ): Observable<ProductListResponse> {
    const currentUser = this.authService.getCurrentUserValue();
    if (!currentUser || !currentUser.manufacturerDetails) {
      // Consider returning an empty observable or a specific error observable
      // throw new Error('Manufacturer details not available for fetching products.'); // Can break subscribers
      return new Observable(observer => observer.error('Manufacturer details not available.'));
    }
    const manufacturerId = currentUser.manufacturerDetails._id;

    let params = new HttpParams()
      .set('manufacturer', manufacturerId)
      .set('page', page.toString())
      .set('pageSize', pageSize.toString()); // Changed from limit to pageSize

    if (sortBy) {
      params = params.set('sortBy', sortBy);
    }
    if (filters.keyword) {
      params = params.set('keyword', filters.keyword);
    }
    if (typeof filters.isActive === 'boolean') {
      params = params.set('isActive', filters.isActive.toString());
    }

    return this.apiService.get<ProductListResponse>('/products', params);
  }

  // Get all products (e.g., for an Admin view)
  getAllProducts(
    page: number = 1,
    pageSize: number = 10, // Changed from limit to pageSize
    sortBy: string = 'createdAt_desc', // Expect combined sort string
    filters: { keyword?: string; category?: string; manufacturer?: string; isActive?: boolean; minPrice?: number; maxPrice?: number } = {}
  ): Observable<ProductListResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString()); // Changed from limit to pageSize

    if (sortBy) {
      params = params.set('sortBy', sortBy);
    }
    if (filters.keyword) params = params.set('keyword', filters.keyword);
    if (filters.category) params = params.set('category', filters.category);
    if (filters.manufacturer) params = params.set('manufacturer', filters.manufacturer);
    if (typeof filters.isActive === 'boolean') params = params.set('isActive', filters.isActive.toString());
    if (typeof filters.minPrice === 'number') params = params.set('minPrice', filters.minPrice.toString());
    if (typeof filters.maxPrice === 'number') params = params.set('maxPrice', filters.maxPrice.toString());
    // Add minRating if your backend supports it

    return this.apiService.get<ProductListResponse>('/products', params);
  }


  getProductById(productId: string): Observable<Product> {
    return this.apiService.get<Product>(`/products/${productId}`);
  }

  createProduct(productData: ProductFormData): Observable<Product> {
    // Ensure productData includes price: { amount, currency } if applicable
    return this.apiService.post<Product>('/products', productData);
  }

  updateProduct(productId: string, productData: Partial<ProductFormData>): Observable<Product> {
    // Ensure productData structure for price is { amount, currency } if being updated
    return this.apiService.put<Product>(`/products/${productId}`, productData);
  }

  deleteProduct(productId: string): Observable<{ message: string }> {
    return this.apiService.delete<{ message: string }>(`/products/${productId}`);
  }
}