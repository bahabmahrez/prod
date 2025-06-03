import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatStepperModule } from '@angular/material/stepper';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar'; // Or MatSpinnerModule
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner'; // For mat-spinner
import { AuthService } from '../../../core/services/auth.service';
// Assuming you might want a snackbar for general messages
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatStepperModule,
    MatIconModule,
    MatProgressBarModule, 
    MatProgressSpinnerModule, 
    MatSnackBarModule
  ],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  accountDetailsForm!: FormGroup;
  companyDetailsForm!: FormGroup;
  documentUploadForm!: FormGroup;

  isLoading = false;
  selectedFile: File | null = null;
  selectedFileName: string | null = null;
  hidePassword = true;
  generalError: string | null = null; 
  constructor() {}

  ngOnInit(): void {
    this.accountDetailsForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });

    this.companyDetailsForm = this.fb.group({
      companyName: ['', Validators.required],
      companyAddress: this.fb.group({
        street: ['', Validators.required],     
        city: ['', Validators.required],        
        state: ['', Validators.required],       
        postalCode: ['', Validators.required],  
        country: ['', Validators.required]      
      }),
      companyEmail: ['', [Validators.required, Validators.email]], 
      companyPhone: ['', Validators.required], 
      website: ['', [Validators.required ]], 
    });

    this.documentUploadForm = this.fb.group({
      documentFile: [null, Validators.required],
      documentType: ['Business License']
    });

  }

  onFileSelected(event: Event): void {
    const element = event.currentTarget as HTMLInputElement;
    const fileList: FileList | null = element.files;
    if (fileList && fileList.length > 0) {
      this.selectedFile = fileList[0];
      this.selectedFileName = this.selectedFile.name;
      this.documentUploadForm.patchValue({ documentFile: this.selectedFile.name });
      this.documentUploadForm.get('documentFile')?.setErrors(null);
    } else {
      this.selectedFile = null;
      this.selectedFileName = null;
      this.documentUploadForm.patchValue({ documentFile: null });
      this.documentUploadForm.get('documentFile')?.setErrors({'required': true});
    }
    this.documentUploadForm.get('documentFile')?.markAsTouched(); 
  }

  onSubmit(): void {
    this.generalError = null; 

    this.accountDetailsForm.markAllAsTouched();
    this.companyDetailsForm.markAllAsTouched();
    this.documentUploadForm.markAllAsTouched(); 

    if (this.accountDetailsForm.invalid) {
      this.showErrorSnackbar('Please correct the errors in Account Information.');
      return;
    }
    if (this.companyDetailsForm.invalid) {
      this.showErrorSnackbar('Please correct the errors in Company Information.');
      return;
    }
    if (!this.selectedFile) { 
      this.documentUploadForm.get('documentFile')?.setErrors({'required': true});
      this.documentUploadForm.get('documentFile')?.markAsTouched();
      this.showErrorSnackbar('Please upload the required verification document.');
      return;
    } else {
      this.documentUploadForm.get('documentFile')?.setErrors(null);
    }


    this.isLoading = true;
    const formData = new FormData();

    Object.keys(this.accountDetailsForm.value).forEach(key => {
      formData.append(key, this.accountDetailsForm.value[key]);
    });
    formData.append('role', 'manufacturer');

    const companyDetails = this.companyDetailsForm.value;
    Object.keys(companyDetails).forEach(key => {
      if (key === 'companyAddress') {
        Object.keys(companyDetails.companyAddress).forEach(addrKey => {
          formData.append(`companyAddress[${addrKey}]`, companyDetails.companyAddress[addrKey] || '');
        });
      } else {
        formData.append(key, companyDetails[key] || '');
      }
    });

    if (this.selectedFile) {
      formData.append('documentFile', this.selectedFile, this.selectedFile.name);
      formData.append('documentType', this.documentUploadForm.value.documentType || 'Business License');
    }

    this.authService.register(formData) 
      .subscribe({
        next: (response) => {
          this.isLoading = false;
          this.showSuccessSnackbar('Registration successful! Please check your email for verification or await admin approval.');
          this.router.navigate(['/auth/login']);
        },
        error: (err) => {
          this.isLoading = false;
          this.generalError = err.error?.message || err.message || 'An unknown registration error occurred. Please try again.';
          this.showErrorSnackbar(this.generalError || 'Registration failed.');
        }
      });
  }

  private showErrorSnackbar(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 5000,
      panelClass: ['error-snackbar'] 
    });
  }

  private showSuccessSnackbar(message: string): void {
    this.snackBar.open(message, 'OK', {
      duration: 7000, 
      panelClass: ['success-snackbar']
    });
  }

  get adf() { return this.accountDetailsForm.controls; }
  get cdf() { return this.companyDetailsForm.controls; }
  get cadf() { return (this.companyDetailsForm.get('companyAddress') as FormGroup).controls; }
  get duf() { return this.documentUploadForm.controls; }
}