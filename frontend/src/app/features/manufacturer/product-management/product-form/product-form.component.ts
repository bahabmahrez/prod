// src/app/features/manufacturer/product-management/product-form/product-form.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, ValidationErrors, ValidatorFn, ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
// ... other imports

// Import new/updated models
import {
  Product,
  ProductFormData,
  ProductImage,
  ProductComposition,
  ProductPrice,
  DPPInformation, // <-- IMPORT
  EnvironmentalCertification // <-- IMPORT
} from '../../../../core/models/product.model';
import { Category, CategoryService } from '../../../../core/services/category.service';
import { ProductService } from '../../../../core/services/product.service';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatDatepickerModule } from '@angular/material/datepicker'; // For validUntil
import { MatNativeDateModule } from '@angular/material/core'; // For MatDatepicker
import { Observable, of } from 'rxjs';
import { finalize, catchError } from 'rxjs/operators';


// Your totalPercentageValidator (no changes needed here)
export function totalPercentageValidator(): ValidatorFn {
  return (formArray: AbstractControl): ValidationErrors | null => {
    if (!(formArray instanceof FormArray)) { return null; }
    const controls = formArray.controls;
    if (controls.length === 0) { return null; }
    let totalPercentage = 0;
    for (const control of controls) {
      const percentageControl = control.get('percentage');
      if (percentageControl && typeof percentageControl.value === 'number') {
        totalPercentage += percentageControl.value;
      }
    }
    if (totalPercentage !== 100 && totalPercentage !== 0) {
      return { totalPercentageError: `Percentages must add up to 100% or all be 0. Current total: ${totalPercentage}%` };
    }
    return null;
  };
}

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatCheckboxModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    MatDatepickerModule,    // <-- IMPORTED
    MatNativeDateModule     // <-- IMPORTED
  ],
  templateUrl: './product-form.component.html',
  styleUrls: ['./product-form.component.scss']
})
export class ProductFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private productService = inject(ProductService);
  private categoryService = inject(CategoryService);

  productForm!: FormGroup;
  isEditMode = false;
  productId: string | null = null;
  isLoading = false;
  isSaving = false;

  categories$: Observable<Category[]> = this.categoryService.getActiveCategories();
  currentProduct: Product | null = null;

  constructor() { }

  ngOnInit(): void {
    this.productId = this.route.snapshot.params['productId'];
    this.isEditMode = !!this.productId && this.route.snapshot.data['mode'] === 'edit';
    this.initForm();

    if (this.isEditMode && this.productId) {
      this.isLoading = true;
      this.productService.getProductById(this.productId)
        .pipe(
          finalize(() => this.isLoading = false),
          catchError(err => {
            console.error("Error loading product for edit", err);
            this.router.navigate(['/manufacturer/products']);
            return of(null);
          })
        )
        .subscribe(product => {
          if (product) {
            this.currentProduct = product;
            this.patchForm(product);
          }
        });
    }
  }

  private initForm(): void {
    this.productForm = this.fb.group({
      name: ['', Validators.required],
      description: ['', Validators.required],
      categoryId: ['', Validators.required],
      sku: [''],
      price: this.fb.group({
        amount: [null, [Validators.min(0)]],
        currency: ['USD', Validators.required]
      }),
      origin: [''],
      isActive: [true],
      images: this.fb.array([]),
      composition: this.fb.array([], [totalPercentageValidator()]), // Moved validator here

      // --- NEW DPP Information FormGroup ---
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
        dppComplianceDocumentLink: ['', /* TODO: Add URL validator if desired e.g. Validators.pattern('https?://.+') */]
      })
    });
  }

  private patchForm(product: Product): void {
    this.productForm.patchValue({
      name: product.name,
      description: product.description,
      categoryId: typeof product.category === 'string' ? product.category : product.category._id,
      sku: product.sku,
      price: product.price || { amount: null, currency: 'USD' },
      origin: product.origin,
      isActive: product.isActive
    });

    // Clear existing FormArrays before patching
    this.images.clear();
    if (product.images && product.images.length > 0) {
      product.images.forEach(img => this.images.push(this.createImageGroup(img.url, img.caption)));
    }

    this.composition.clear();
    if (product.composition && product.composition.length > 0) {
      product.composition.forEach(comp => this.composition.push(this.createCompositionGroup(comp.material, comp.percentage)));
    }

    // Patch DPP Information
    if (product.dppInformation) {
      this.productForm.get('dppInformation')?.patchValue(product.dppInformation); // This patches most dpp fields

      // Specifically patch the environmentalCertifications FormArray
      this.environmentalCertifications.clear(); // Clear first
      if (product.dppInformation.environmentalCertifications && product.dppInformation.environmentalCertifications.length > 0) {
        product.dppInformation.environmentalCertifications.forEach(cert => {
          this.environmentalCertifications.push(this.createEnvironmentalCertificationGroup(cert));
        });
      }
    }
  }

  // --- Images FormArray (no changes) ---
  get images(): FormArray { return this.productForm.get('images') as FormArray; }
  createImageGroup(url: string = '', caption: string = ''): FormGroup {
    return this.fb.group({ url: [url, Validators.required], caption: [caption] });
  }
  addImage(): void { this.images.push(this.createImageGroup()); }
  removeImage(index: number): void { this.images.removeAt(index); }

  onImageError(event: Event, index: number): void {
    console.warn(`Image at index ${index} failed to load:`, (event.target as HTMLImageElement).src);
  }
  // --- Composition FormArray (no changes) ---
  get composition(): FormArray { return this.productForm.get('composition') as FormArray; }
  createCompositionGroup(material: string = '', percentage?: number | null): FormGroup {
    return this.fb.group({ material: [material, Validators.required], percentage: [percentage, [Validators.min(0), Validators.max(100)]] });
  }
  addComposition(): void { this.composition.push(this.createCompositionGroup()); }
  removeComposition(index: number): void { this.composition.removeAt(index); }

  // --- REMOVED OLD Certifications FormArray ---
  // get certifications(): FormArray { // ... }
  // createCertificationControl(): FormGroup { // ... }
  // addCertification(): void { // ... }
  // removeCertification(index: number): void { // ... }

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
      validUntil: [cert?.validUntil ? new Date(cert.validUntil) : null], // Convert to Date object for datepicker
      linkToCert: [cert?.linkToCert || '', /* TODO: URL validator */]
    });
  }

  addEnvironmentalCertification(): void {
    this.environmentalCertifications.push(this.createEnvironmentalCertificationGroup());
  }

  removeEnvironmentalCertification(index: number): void {
    this.environmentalCertifications.removeAt(index);
  }
  // --- END NEW Environmental Certifications ---


  onSubmit(): void {
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      console.error("Form is invalid", this.productForm.value, this.getFormErrors(this.productForm));
      return;
    }

    this.isSaving = true;
    const formValue = this.productForm.getRawValue(); // Use getRawValue to include disabled controls if any (e.g. isActive might be)

    // Prepare data
    const productData: ProductFormData = {
      name: formValue.name,
      description: formValue.description,
      categoryId: formValue.categoryId,
      sku: formValue.sku,
      price: formValue.price, // Assuming price is already in correct structure
      origin: formValue.origin,
      isActive: formValue.isActive,
      images: formValue.images,
      composition: formValue.composition,
      // Certifications removed from here
      dppInformation: formValue.dppInformation // Include the dppInformation object
    };

    // Optional: Convert validUntil dates back to ISO strings if backend expects strings
    if (productData.dppInformation?.environmentalCertifications) {
        productData.dppInformation.environmentalCertifications = productData.dppInformation.environmentalCertifications.map(cert => ({
            ...cert,
            validUntil: cert.validUntil ? new Date(cert.validUntil).toISOString() : undefined
        }));
    }


    let saveObservable: Observable<Product>;
    if (this.isEditMode && this.productId) {
      saveObservable = this.productService.updateProduct(this.productId, productData as Partial<ProductFormData>); // Cast as partial if needed
    } else {
      saveObservable = this.productService.createProduct(productData);
    }

    saveObservable.pipe(
      finalize(() => this.isSaving = false)
    ).subscribe({
      next: (savedProduct) => {
        console.log(`Product ${this.isEditMode ? 'updated' : 'created'}`, savedProduct);
        this.router.navigate(['/manufacturer/products']);
      },
      error: (err) => {
        console.error('Failed to save product', err);
      }
    });
  }

  // Helper to log all errors (no changes)
  getFormErrors(formGroup: FormGroup): any { /* ... your existing function ... */
    const errors: any = {};
    Object.keys(formGroup.controls).forEach(key => {
      const controlErrors = formGroup.get(key)?.errors;
      if (controlErrors) {
        errors[key] = controlErrors;
      }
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
        if (Object.keys(nestedErrors).length > 0) {
          errors[key] = nestedErrors;
        }
      }
    });
    return errors;
  }
}