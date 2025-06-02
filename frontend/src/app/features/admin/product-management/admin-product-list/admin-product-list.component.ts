// src/app/features/admin/product-management/admin-product-list/admin-product-list.component.ts
import { Component, OnInit, ViewChild, AfterViewInit, inject } from '@angular/core';
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common'; // Added CurrencyPipe
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';

import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, Sort, MatSort } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
// import { ToastrService } from 'ngx-toastr';

import { ProductService, ProductListResponse } from '../../../../core/services/product.service';
import { Product } from '../../../../core/models/product.model';
import { Manufacturer } from '../../../../core/models/manufacturer.model'; // For Manufacturer column
import { Category } from '../../../../core/services/category.service';   // For Category column
import { finalize, tap, catchError, of, debounceTime, distinctUntilChanged, switchMap, startWith } from 'rxjs';

interface AdminProductForList extends Product {
  categoryName?: string;
  manufacturerName?: string;
}

@Component({
  selector: 'app-admin-product-list',
  standalone: true,
  imports: [
    CommonModule, RouterLink, ReactiveFormsModule, MatTableModule, MatPaginatorModule,
    MatSortModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule,
    MatIconModule, MatSlideToggleModule, MatProgressSpinnerModule, MatProgressBarModule,
    MatTooltipModule, DatePipe, CurrencyPipe
  ],
  templateUrl: './admin-product-list.component.html',
  styleUrls: ['./admin-product-list.component.scss']
})
export class AdminProductListComponent implements OnInit, AfterViewInit {
  private productService = inject(ProductService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  // private toastr = inject(ToastrService);

  displayedColumns: string[] = ['name', 'manufacturerName', 'categoryName', 'sku', 'price', 'isActive', 'createdAt', 'actions'];
  dataSource = new MatTableDataSource<AdminProductForList>([]);
  isLoading = true;
  totalProducts = 0;

  filterForm: FormGroup;
  activeStatuses = [
    { value: 'all', viewValue: 'All Statuses' }, // Added 'all'
    { value: 'true', viewValue: 'Active' },
    { value: 'false', viewValue: 'Inactive' }
  ];

  // Initial pagination and sort settings
  currentPage = 0;
  pageSize = 10;
  currentSortColumn: string = 'createdAt';
  currentSortDirection: 'asc' | 'desc' = 'desc';

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor() {
    this.filterForm = this.fb.group({
      keyword: [''],
      manufacturer: [''], // Add filter for manufacturer ID
      category: [''],    // Add filter for category ID
      isActive: ['all']    // Default to all statuses
    });
  }

  ngOnInit(): void {
    // No initial load here, ngAfterViewInit will handle combined with filter changes
  }

  ngAfterViewInit(): void {
    if (this.sort && this.paginator) {
      this.dataSource.sort = this.sort;
      this.dataSource.paginator = this.paginator; // Link paginator for client-side ops if chosen

      // Combine filter, sort, and pagination changes into one stream to trigger loadProducts
      this.sort.sortChange.pipe(startWith({active: this.currentSortColumn, direction: this.currentSortDirection} as Sort)) // Initial sort
        .pipe(
          switchMap((sortEvent: Sort) => {
            this.currentSortColumn = sortEvent.active;
            this.currentSortDirection = sortEvent.direction as 'asc' | 'desc';
            if (this.paginator) this.paginator.pageIndex = 0; // Reset page on sort
            this.currentPage = 0;
            return this.filterForm.valueChanges.pipe(startWith(this.filterForm.value));
          }),
          // debounceTime(300), // Add debounce if needed
          // distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr))
        ).subscribe(() => {
          this.loadProducts();
        });

      this.paginator.page.subscribe((pageEvent: PageEvent) => {
        this.currentPage = pageEvent.pageIndex;
        this.pageSize = pageEvent.pageSize;
        this.loadProducts(); // Filters and sort are already set
      });

      // Trigger initial load via filterForm observable
      this.filterForm.updateValueAndValidity({ emitEvent: true });

    } else {
      this.loadProducts(); // Fallback
    }
  }

  loadProducts(): void {
    this.isLoading = true;
    const sortBy = `${this.currentSortColumn}_${this.currentSortDirection}`;
    const filters = this.filterForm.value;

    const apiFilters: { keyword?: string; category?: string; manufacturer?: string; isActive?: boolean } = {};
    if (filters.keyword) apiFilters.keyword = filters.keyword;
    if (filters.category) apiFilters.category = filters.category;
    if (filters.manufacturer) apiFilters.manufacturer = filters.manufacturer;
    if (filters.isActive !== 'all') {
      apiFilters.isActive = filters.isActive === 'true';
    }


    this.productService.getAllProducts(
      this.currentPage + 1,
      this.pageSize,
      sortBy,
      apiFilters
    ).pipe(
      tap(response => {
        this.dataSource.data = response.products.map(p => ({
          ...p,
          categoryName: typeof p.category === 'object' ? p.category.name : 'N/A',
          manufacturerName: typeof p.manufacturer === 'object' ? p.manufacturer.companyName : 'N/A'
        }));
        this.totalProducts = response.count;
      }),
      catchError(err => {
        console.error('Error loading products for admin', err);
        // this.toastr.error('Failed to load products.', 'Error');
        this.dataSource.data = [];
        this.totalProducts = 0;
        return of(null);
      }),
      finalize(() => this.isLoading = false)
    ).subscribe();
  }


  editProduct(productId: string): void {
    this.router.navigate(['/admin/products/edit', productId]);
  }

  toggleProductStatus(product: AdminProductForList): void {
    const action = product.isActive ? 'deactivate' : 'reactivate';
    if (!confirm(`Are you sure you want to ${action} product "${product.name}"?`)) {
      return;
    }

    this.productService.updateProduct(product._id, { isActive: !product.isActive })
      .subscribe({
        next: (updatedProduct) => {
          // this.toastr.success(`Product "${updatedProduct.name}" ${action}d.`, 'Success');
          const index = this.dataSource.data.findIndex(p => p._id === updatedProduct._id);
          if (index > -1) {
            const updatedData = [...this.dataSource.data];
            updatedData[index].isActive = updatedProduct.isActive;
            this.dataSource.data = updatedData; // Trigger table update
          }
        },
        error: (err) => {
          console.error(`Error ${action}ing product`, err);
          // this.toastr.error(err.error?.message || `Failed to ${action} product.`, 'Error');
        }
      });
  }
}