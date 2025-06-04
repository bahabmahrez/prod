// src/app/features/admin/category-management/category-list/category-list.component.ts
import { Component, OnInit, ViewChild, AfterViewInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms'; // For filter form

import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, Sort, MatSort } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input'; // For text filter
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle'; // For isActive toggle
import { MatTooltipModule } from '@angular/material/tooltip';
// import { ToastrService } from 'ngx-toastr';

import { CategoryService, Category } from '../../../../core/services/category.service';
import { finalize, tap, catchError, of } from 'rxjs';
import { MatProgressBarModule } from '@angular/material/progress-bar';

@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatProgressBarModule,
    MatSlideToggleModule,
    MatTooltipModule,
    DatePipe
  ],
  templateUrl: './category-list.component.html',
  styleUrls: ['./category-list.component.scss']
})
export class CategoryListComponent implements OnInit, AfterViewInit {
  private categoryService = inject(CategoryService);
  private router = inject(Router);

  displayedColumns: string[] = ['name', 'description', 'isActive', 'createdAt', 'actions'];
  dataSource = new MatTableDataSource<Category>([]);
  isLoading = true;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor() {}

  ngOnInit(): void {
    this.loadCategories();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    this.dataSource.filterPredicate = (data: Category, filter: string) => {
      const searchTerms = filter.trim().toLowerCase().split(' ');
      const dataStr = (data.name + (data.description || '')).toLowerCase();
      return searchTerms.every(term => dataStr.includes(term));
    };
  }

  loadCategories(): void {
    this.isLoading = true;
    this.categoryService.getAllCategoriesForAdminList() 
      .pipe(
        tap(categories => {
          this.dataSource.data = categories;
        }),
        catchError(err => {
          console.error('Error loading categories', err);
          this.dataSource.data = []; 
          return of([]);
        }),
        finalize(() => this.isLoading = false)
      ).subscribe();
  }

  applyFilter(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  editCategory(categoryId: string): void {
    this.router.navigate(['/admin/categories/edit', categoryId]);
  }

  toggleCategoryStatus(category: Category): void {
    const action = category.isActive ? 'deactivate' : 'reactivate';
    if (!confirm(`Are you sure you want to ${action} category "${category.name}"?`)) {
      return;
    }
    const originalStatus = category.isActive;

    this.categoryService.toggleCategoryStatus(category._id, originalStatus!) // Pass originalStatus
      .subscribe({
        next: (updatedCategory) => {
          console.log(`Category "${updatedCategory.name}" ${action}d.`);
          const index = this.dataSource.data.findIndex(c => c._id === updatedCategory._id);
          if (index > -1) {
            const updatedData = [...this.dataSource.data];
            updatedData[index] = updatedCategory;
            this.dataSource.data = updatedData;
          } else {
            this.loadCategories();
          }
        },
        error: (err) => {
          console.error(`Error ${action}ing category`, err);
          this.loadCategories(); 
        }
      });
  }
}