// src/app/features/admin/product-management/admin-product-form/admin-product-form.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, Location, CurrencyPipe, DatePipe } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
// Material Modules
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDatepickerModule } from '@angular/material/datepicker'; // FOR DPP
import { MatNativeDateModule } from '@angular/material/core';      // FOR DPP
// RxJS
import { Observable, of } from 'rxjs';
import { finalize, catchError, tap } from 'rxjs/operators';
// Core Services & Models
import { ProductService } from '../../../../core/services/product.service';
import { CategoryService, Category } from '../../../../core/services/category.service';
import {
  Product,
  ProductFormData, // This might need dppInformation too for consistency if admin can edit everything
  ProductImage,
  ProductComposition,
  ProductPrice,
  DPPInformation, // <-- IMPORT
  EnvironmentalCertification // <-- IMPORT
} from '../../../../core/models/product.model';
import { Manufacturer } from '../../../../core/models/manufacturer.model';
import { User } from '../../../../core/models/user.model';

@Component({
  selector: 'app-admin-product-form',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatCardModule, MatFormFieldModule,
    MatInputModule, MatButtonModule, MatIconModule, MatSelectModule, MatCheckboxModule,
    MatProgressSpinnerModule, MatDividerModule, MatListModule, MatTooltipModule,
    MatDatepickerModule, MatNativeDateModule, // <-- ADDED
  ],
  templateUrl: './admin-product-form.component.html',
  styleUrls: ['./admin-product-form.component.scss']
})
export class AdminProductFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private productService = inject(ProductService);
  private categoryService = inject(CategoryService);
  private location = inject(Location);

  productForm!: FormGroup;
  productId: string | null = null;
  isLoading = true;
  isSaving = false;
  pageTitle = 'Edit Product (Admin)';
  currentProduct: Product | null = null;
  categories$: Observable<Category[]> = this.categoryService.getActiveCategories();

  constructor() { }

  ngOnInit(): void {
    this.productId = this.route.snapshot.paramMap.get('id');
    if (!this.productId) {
      console.error('Product ID not found.');
      this.router.navigate(['/admin/products']);
      return;
    }
    this.initForm();
    this.loadProductDetails();
  }

  private initForm(): void {
    this.productForm = this.fb.group({
      name: ['', Validators.required],
      description: ['', Validators.required],
      categoryId: ['', Validators.required],
      sku: [''],
      price: this.fb.group({
        amount: [null, [Validators.min(0)]],
        currency: ['USD']
      }),
      origin: [''],
      isActive: [true],
      images: this.fb.array([]),
      composition: this.fb.array([]),
      // certifications: this.fb.array([]) // <<--- REMOVED OLD CERTIFICATIONS

      // --- NEW DPP Information FormGroup FOR ADMIN ---
      dppInformation: this.fb.group({
        carbonFootprint: this.fb.group({
          value: [null, [Validators.min(0)]],
          unit: [''],
          assessmentMethod: ['']
        }),
        waterUsage: this.fb.group({
          value: [null, [Validators.min(0)]],
          unit: [''],
          assessmentMethod: ['']
        }),
        recycledContentPercentage: [null, [Validators.min(0), Validators.max(100)]],
        recyclabilityInformation: [''],
        renewableEnergyUsagePercentage: [null, [Validators.min(0), Validators.max(100)]],
        environmentalCertifications: this.fb.array([]),
        dppComplianceDocumentLink: ['', /* Validators.pattern('https?://.+') */]
      })
    });
  }

  private loadProductDetails(): void {
    if (!this.productId) return;
    this.isLoading = true;
    this.productService.getProductById(this.productId)
      .pipe(
        finalize(() => this.isLoading = false),
        catchError(err => {
          console.error("Error loading product for admin edit", err);
          this.router.navigate(['/admin/products']);
          return of(null);
        })
      )
      .subscribe(product => {
        if (product) {
          this.currentProduct = product;
          this.productForm.patchValue({
            name: product.name,
            description: product.description,
            categoryId: typeof product.category === 'string' ? product.category : product.category._id,
            sku: product.sku,
            price: product.price || { amount: null, currency: 'USD' },
            origin: product.origin,
            isActive: product.isActive
          });

          this.images.clear();
          if (product.images?.length) {
            product.images.forEach(img => this.images.push(this.createImageGroup(img.url, img.caption)));
          }
          this.composition.clear();
          if (product.composition?.length) {
            product.composition.forEach(comp => this.composition.push(this.createCompositionGroup(comp.material, comp.percentage)));
          }
          // this.certifications.clear(); // <<--- REMOVED OLD CERTIFICATIONS
          // if (product.certifications?.length) {
          // product.certifications.forEach(cert => this.certifications.push(this.createCertificationControl(cert)));
          // }

          // Patch DPP Information for Admin
          if (product.dppInformation) {
            this.dppInformationGroup.patchValue(product.dppInformation); // Patch direct fields

            this.environmentalCertifications.clear(); // Clear array first
            if (product.dppInformation.environmentalCertifications?.length) {
              product.dppInformation.environmentalCertifications.forEach(cert => {
                this.environmentalCertifications.push(this.createEnvironmentalCertificationGroup(cert));
              });
            }
          }
        }
      });
  }

  // --- FormArray Getters and Methods (Images, Composition - no change) ---
  get images(): FormArray { return this.productForm.get('images') as FormArray; }
  createImageGroup(url = '', caption = ''): FormGroup {
    return this.fb.group({ url: [url, Validators.required], caption: [caption] });
  }
  addImage(): void { this.images.push(this.createImageGroup()); }

  removeImage(index: number): void { this.images.removeAt(index); }
  onImageError(event: Event, index: number): void {
    console.warn(`Image at index ${index} failed to load:`, (event.target as HTMLImageElement).src);}

  get composition(): FormArray { return this.productForm.get('composition') as FormArray; }
  createCompositionGroup(material = '', percentage?: number | null): FormGroup {
     return this.fb.group({ material: [material, Validators.required], percentage: [percentage, [Validators.min(0), Validators.max(100)]] });
  }
  addComposition(): void { this.composition.push(this.createCompositionGroup()); }
  removeComposition(index: number): void { this.composition.removeAt(index); }

  // --- REMOVED OLD Certifications ---

  // --- NEW Environmental Certifications FormArray (within dppInformation) ---
  get dppInformationGroup(): FormGroup {
    return this.productForm.get('dppInformation') as FormGroup;
  }
  get environmentalCertifications(): FormArray {
    return this.dppInformationGroup.get('environmentalCertifications') as FormArray;
  }
  createEnvironmentalCertificationGroup(cert?: EnvironmentalCertification): FormGroup {
    return this.fb.group({
      name: [cert?.name || '', Validators.required],
      issuer: [cert?.issuer || '', Validators.required],
      certId: [cert?.certId || ''],
      validUntil: [cert?.validUntil ? new Date(cert.validUntil) : null],
      linkToCert: [cert?.linkToCert || '']
    });
  }
  addEnvironmentalCertification(): void {
    this.environmentalCertifications.push(this.createEnvironmentalCertificationGroup());
  }
  removeEnvironmentalCertification(index: number): void {
    this.environmentalCertifications.removeAt(index);
  }
  // --- End NEW Environmental Certifications ---

  onSubmit(): void {
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      console.error("Product form is invalid (Admin)", this.getFormErrors(this.productForm));
      return;
    }
    if (!this.productId) return;

    this.isSaving = true;
    const formValue = this.productForm.getRawValue(); // Use getRawValue

    // Construct payload. Admin can update all fields including DPP.
    const productData: Partial<Product> = { // Use Partial<Product> for updates
      name: formValue.name,
      description: formValue.description,
      category: formValue.categoryId,
      sku: formValue.sku,
      price: formValue.price,
      origin: formValue.origin,
      isActive: formValue.isActive,
      images: formValue.images,
      composition: formValue.composition,
      // Old certifications removed
      dppInformation: formValue.dppInformation // Include the dppInformation object
    };

    // Convert validUntil dates for environmentalCertifications
    if (productData.dppInformation?.environmentalCertifications) {
      productData.dppInformation.environmentalCertifications = productData.dppInformation.environmentalCertifications.map(cert => ({
          ...cert,
          validUntil: cert.validUntil ? new Date(cert.validUntil).toISOString() : undefined
      }));
    }

    this.productService.updateProduct(this.productId, productData) // Send Partial<Product>
      .pipe(finalize(() => this.isSaving = false))
      .subscribe({
        next: (savedProduct) => {
          console.log(`Product "${savedProduct.name}" updated by admin`, savedProduct);
          this.router.navigate(['/admin/products']);
        },
        error: (err) => {
          console.error('Failed to update product by admin', err);
        }
      });
  }

  goBack(): void { this.location.back(); }
  get pf() { return this.productForm.controls; } // Keep for existing template parts
  get priceCtrl() { return this.productForm.get('price') as FormGroup; } // Keep for existing template parts

  // Type guards for template
  public isManufacturerObject(item: string | Manufacturer | undefined | null): item is Manufacturer {
    return typeof item === 'object' && item !== null && 'companyName' in item;
  }
  public isUserObject(item: string | User | undefined | null): item is User {
    return typeof item === 'object' && item !== null && ('email' in item || 'username' in item);
  }
  // getFormErrors helper (no changes)
  getFormErrors(formGroup: FormGroup): any { /* ... your existing function ... */
    const errors: any = {};
    Object.keys(formGroup.controls).forEach(key => {
      const controlErrors = formGroup.get(key)?.errors;
      if (controlErrors) errors[key] = controlErrors;
      if (formGroup.get(key) instanceof FormArray) {
        (formGroup.get(key) as FormArray).controls.forEach((control, index) => {
          if (control instanceof FormGroup) {
            const nestedErrors = this.getFormErrors(control as FormGroup);
            if (Object.keys(nestedErrors).length > 0) {
              if (!errors[key]) errors[key] = [];
              errors[key][index] = nestedErrors;
            }
          } else {
             const simpleControlErrors = control.errors;
            if (simpleControlErrors) {
               if (!errors[key]) errors[key] = [];
               errors[key][index] = simpleControlErrors;
            }
          }
        });
      } else if (formGroup.get(key) instanceof FormGroup) {
        const nestedErrors = this.getFormErrors(formGroup.get(key) as FormGroup);
        if (Object.keys(nestedErrors).length > 0) errors[key] = nestedErrors;
      }
    });
    return errors;
  }
}