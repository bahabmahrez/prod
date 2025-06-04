import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, tap, shareReplay } from 'rxjs/operators';
import { ApiService } from './api.service';
import { HttpParams } from '@angular/common/http'; 

export interface Category {
  _id: string;
  name: string;
  description?: string;
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CategoryListResponse {
  categories: Category[];
  totalCount: number; 
}


@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private apiService = inject(ApiService);
  private categoriesCache$: Observable<Category[]> | null = null;

  constructor() { }

  getActiveCategories(): Observable<Category[]> {
    if (this.categoriesCache$) {
     return this.categoriesCache$;
   }
   this.categoriesCache$ = this.apiService.get<Category[]>('/categories', new HttpParams().set('isActive', 'true')) 
     .pipe(
       tap(() => console.log('Fetched active categories for dropdown.')),
       shareReplay(1),
       catchError(err => {
         console.error('Error fetching active categories', err);
         this.categoriesCache$ = null;
         return of([]);
       })
     );
   return this.categoriesCache$;
  }

  getAllCategoriesForAdminList(): Observable<Category[]> {
  return this.apiService.get<Category[]>('/categories', new HttpParams().set('forAdminList', 'true'));
}

  getCategoryById(id: string): Observable<Category> {
    return this.apiService.get<Category>(`/categories/${id}`);
  }

  createCategory(categoryData: { name: string; description?: string; isActive?: boolean }): Observable<Category> {
    this.clearCache(); 
    return this.apiService.post<Category>('/categories', categoryData);
  }

  updateCategory(id: string, categoryData: Partial<Category>): Observable<Category> {
    this.clearCache();
    return this.apiService.put<Category>(`/categories/${id}`, categoryData);
  }

  toggleCategoryStatus(id: string, currentStatus: boolean): Observable<Category> {
    this.clearCache();
    return this.apiService.put<Category>(`/categories/${id}`, { isActive: !currentStatus });
  }

  clearCache(): void {
    this.categoriesCache$ = null;
    console.log('Active categories cache cleared.');
  }
}