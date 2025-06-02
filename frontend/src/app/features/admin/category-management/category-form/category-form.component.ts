// src/app/features/admin/category-management/category-form/category-form.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common'; // Import Location
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox'; // For isActive
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
// import { ToastrService } from 'ngx-toastr';
import { Observable, of } from 'rxjs';
import { finalize, catchError, tap } from 'rxjs/operators';

import { CategoryService, Category } from '../../../../core/services/category.service';

@Component({
  selector: 'app-category-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './category-form.component.html',
  styleUrls: ['./category-form.component.scss']
})
export class CategoryFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private categoryService = inject(CategoryService);
  private location = inject(Location); // For "Back" button functionality
  // private toastr = inject(ToastrService);

  categoryForm!: FormGroup;
  isEditMode = false;
  categoryId: string | null = null;
  isLoading = false; // For initial data loading in edit mode
  isSaving = false;

  pageTitle = 'Add New Category';
  currentCategoryName: string | null = null; // For edit mode subtitle

  constructor() { }

  ngOnInit(): void {
    this.categoryId = this.route.snapshot.paramMap.get('id'); // Use paramMap for safety
    const mode = this.route.snapshot.data['mode'];
    this.isEditMode = mode === 'edit' && !!this.categoryId;

    if (this.isEditMode) {
      this.pageTitle = 'Edit Category';
    }

    this.initForm();

    if (this.isEditMode && this.categoryId) {
      this.isLoading = true;
      this.categoryService.getCategoryById(this.categoryId)
        .pipe(
          finalize(() => this.isLoading = false),
          catchError(err => {
            console.error("Error loading category for edit", err);
            // this.toastr.error("Failed to load category details.", "Error");
            this.router.navigate(['/admin/categories']);
            return of(null);
          })
        )
        .subscribe(category => {
          if (category) {
            this.currentCategoryName = category.name;
            this.categoryForm.patchValue(category);
          }
        });
    }
  }

  private initForm(): void {
    this.categoryForm = this.fb.group({
      name: ['', Validators.required],
      description: [''],
      isActive: [true] // Default to active for new categories
    });
  }

  onSubmit(): void {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      // this.toastr.error('Please fill all required fields correctly.', 'Validation Error');
      console.error("Form is invalid", this.categoryForm.value);
      return;
    }

    this.isSaving = true;
    const formData = this.categoryForm.value;
    let saveObservable: Observable<Category>;

    if (this.isEditMode && this.categoryId) {
      saveObservable = this.categoryService.updateCategory(this.categoryId, formData);
    } else {
      saveObservable = this.categoryService.createCategory(formData);
    }

    saveObservable.pipe(
      finalize(() => this.isSaving = false)
    ).subscribe({
      next: (savedCategory) => {
        // this.toastr.success(`Category ${this.isEditMode ? 'updated' : 'created'} successfully!`, 'Success');
        console.log(`Category ${this.isEditMode ? 'updated' : 'created'}`, savedCategory);
        this.router.navigate(['/admin/categories']);
      },
      error: (err) => {
        console.error('Failed to save category', err);
        // this.toastr.error(err.error?.message || 'Failed to save category.', 'Save Error');
      }
    });
  }

  goBack(): void {
    this.location.back();
  }

  // Getter for easy access to form controls in the template
  get cf() { return this.categoryForm.controls; }
}