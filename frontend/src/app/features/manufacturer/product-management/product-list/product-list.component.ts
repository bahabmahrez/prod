// src/app/features/manufacturer/product-management/product-list/product-list.component.ts
import { Component, OnInit, ViewChild, inject, AfterViewInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, Sort, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar'; // Added
import { finalize, tap, catchError, of } from 'rxjs';

// import { ToastrService } from 'ngx-toastr';

import { ProductService, ProductListResponse } from '../../../../core/services/product.service';
import { AuthService } from '../../../../core/services/auth.service';
import { Product } from '../../../../core/models/product.model';
// import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';

interface ProductForList extends Product {
  categoryName?: string;
}

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatDialogModule,
    MatProgressBarModule, // Make sure this is imported
    DatePipe
  ],
  templateUrl: './product-list.component.html',
  styleUrls: ['./product-list.component.scss']
})
export class ProductListComponent implements OnInit, AfterViewInit {
  private productService = inject(ProductService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private dialog = inject(MatDialog);
  private cdRef = inject(ChangeDetectorRef);
  // private toastr = inject(ToastrService);

  displayedColumns: string[] = ['name', 'categoryName', 'sku', 'price', 'isActive', 'createdAt', 'actions'];
  dataSource = new MatTableDataSource<ProductForList>([]);
  isLoading = true;
  totalProducts = 0;

  currentPage = 0;
  pageSize = 10;
  currentSortColumn: string = 'createdAt';
  currentSortDirection: 'asc' | 'desc' = 'desc';

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor() { }
  

  ngOnInit(): void {
    const currentUser = this.authService.getCurrentUserValue();
    if (!currentUser || !currentUser.manufacturerDetails?._id) {
      console.error('Manufacturer details not found. Cannot load products.');
      this.isLoading = false;
      // this.toastr.error('Could not identify your manufacturer profile.', 'Error');
      return;
    }
  }

  ngAfterViewInit(): void {
    if (this.sort && this.paginator) {
      // Delay these assignments to the next JavaScript microtask queue
      // This allows the current change detection cycle to complete fully.
      Promise.resolve().then(() => { // Or setTimeout(() => { ... }, 0);
        this.sort.active = this.currentSortColumn;
        this.sort.direction = this.currentSortDirection;
        this.dataSource.sort = this.sort; // Important to link after setting active/direction

        // It's generally better to trigger an explicit sort event if MatSort supports it,
        // or let MatTableDataSource handle the initial sort when dataSource.sort is set.
        // However, if the above still gives issues, you might need to manually
        // tell Angular that changes have occurred after this asynchronous operation.
        // this.cdRef.detectChanges(); // Use with caution, only if necessary
      });


      // Subscriptions can usually stay outside the timeout
      this.sort.sortChange.subscribe((sort: Sort) => {
        this.currentSortColumn = sort.active;
        this.currentSortDirection = sort.direction as 'asc' | 'desc';
        if (this.paginator) this.paginator.pageIndex = 0; // Check if paginator exists
        this.loadProducts();
      });

      this.paginator.page.subscribe((pageEvent: PageEvent) => {
        this.currentPage = pageEvent.pageIndex;
        this.pageSize = pageEvent.pageSize;
        this.loadProducts();
      });

      // Initial load - this should now happen after sort is properly initialized
      this.loadProducts();
    } else {
      this.loadProducts(); // Fallback if ViewChild isn't ready
    }
  }
  // ...


  loadProducts(): void {
    this.isLoading = true;
    const sortBy = `${this.currentSortColumn}_${this.currentSortDirection}`;

    this.productService.getManufacturerProducts(
      this.currentPage + 1,
      this.pageSize,
      sortBy
      // To show ALL products (active and inactive) for the manufacturer,
      // ensure getManufacturerProducts in ProductService sends { isActive: 'all' } or no isActive filter.
      // Example: { isActive: 'all' } // If your service supports it
    ).pipe(
      tap(response => {
        this.dataSource.data = response.products.map(p => ({
          ...p,
          categoryName: typeof p.category === 'object' ? p.category.name : 'N/A'
        }));
        this.totalProducts = response.count;
      }),
      catchError(err => {
        console.error('Error loading products', err);
        // this.toastr.error('Failed to load products.', 'Error');
        return of(null);
      }),
      finalize(() => this.isLoading = false)
    ).subscribe();
  }

  editProduct(productId: string): void {
    this.router.navigate(['/manufacturer/products/edit', productId]);
  }

  // Renamed from deleteProduct to toggleProductStatus
  toggleProductStatus(product: ProductForList): void {
    const action = product.isActive ? 'deactivate' : 'reactivate';
    const confirmationMessage = `Are you sure you want to ${action} product "${product.name}"?`;

    // TODO: Replace with MatDialog and ConfirmationDialogComponent
    if (!confirm(confirmationMessage)) {
      return;
    }

    this.isLoading = true; // Or a specific loading state for the row/action

    // We call updateProduct and send the new desired state for isActive
    this.productService.updateProduct(product._id, { isActive: !product.isActive })
      .pipe(
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (updatedProduct) => {
          // this.toastr.success(`Product "${product.name}" ${action}d.`, 'Success');
          console.log(`Product "${product.name}" ${action}d.`);
          // Refresh the list to show the updated status
          this.loadProducts();
          // OR, for a more responsive UI, update the item in the dataSource directly:
          // const index = this.dataSource.data.findIndex(p => p._id === updatedProduct._id);
          // if (index > -1) {
          //   const newData = [...this.dataSource.data];
          //   newData[index] = {
          //     ...newData[index], // Keep other potentially populated fields like categoryName
          //     isActive: updatedProduct.isActive // Update isActive from the response
          //   };
          //   this.dataSource.data = newData;
          // }
        },
        error: (err) => {
          console.error(`Error ${action}ing product`, err);
          // this.toastr.error(err.error?.message || `Failed to ${action} product.`, 'Error');
        }
      });
  }
}