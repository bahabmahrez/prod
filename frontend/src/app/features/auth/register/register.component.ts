import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms'; 
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common'; // For ngIf, ngFor, etc.
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatStepperModule } from '@angular/material/stepper'; // Optional: for multi-step form
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar'; // For loading state
import { AuthService } from '../../../core/services/auth.service';
// Import a notification service if you have one (e.g., ngx-toastr)
// import { ToastrService } from 'ngx-toastr';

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
    MatStepperModule, // If using stepper
    MatIconModule,
    MatProgressBarModule
  ],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  // Define FormGroups for each step
  accountDetailsForm!: FormGroup;
  companyDetailsForm!: FormGroup;
  documentUploadForm!: FormGroup; // For document related controls, if any

  // The main form that will eventually combine values or be used for submission logic
  registrationForm!: FormGroup; // This can be a shell or used to combine at the end

  isLoading = false;
  selectedFile: File | null = null;
  selectedFileName: string | null = null;
  hidePassword = true;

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
        street: [''],
        city: [''],
        state: [''],  
        postalCode: [''],
        country: ['']
      }),
      companyEmail: ['', Validators.email],
      companyPhone: [''],
      website: [''],
    });

    this.documentUploadForm = this.fb.group({
      documentFile: [null, Validators.required], // Make the file selection itself required
      documentType: ['Business License']
    });

    // Optional: A main FormGroup to nest them if you want to get all values easily.
    // Or, you'll construct the FormData from these individual groups.
    // For submission, we'll pull values from these separate forms.
    // For now, let's keep them separate and assemble FormData in onSubmit.

    // Debugging status changes for individual forms
    this.accountDetailsForm.statusChanges.subscribe(status => console.log('Account Form Status:', status, this.getFormErrors(this.accountDetailsForm)));
    this.companyDetailsForm.statusChanges.subscribe(status => console.log('Company Form Status:', status, this.getFormErrors(this.companyDetailsForm)));
    this.documentUploadForm.statusChanges.subscribe(status => console.log('Document Form Status:', status, this.getFormErrors(this.documentUploadForm)));
  }

  // Helper to log all errors
  getFormErrors(formGroup: FormGroup): any {
    const errors: any = {};
    Object.keys(formGroup.controls).forEach(key => {
      const controlErrors = formGroup.get(key)?.errors;
      if (controlErrors) {
        errors[key] = controlErrors;
      }
      // For nested form groups
      if (formGroup.get(key) instanceof FormGroup) {
        const nestedErrors = this.getFormErrors(formGroup.get(key) as FormGroup);
        if (Object.keys(nestedErrors).length > 0) {
            errors[key] = nestedErrors;
        }
      }
    });
    return errors;
  }


  onFileSelected(event: Event): void {
    const element = event.currentTarget as HTMLInputElement;
    let fileList: FileList | null = element.files;
    if (fileList && fileList.length > 0) {
      this.selectedFile = fileList[0];
      this.selectedFileName = this.selectedFile.name;
      this.documentUploadForm.patchValue({ documentFile: this.selectedFile.name }); // Patch the name for display/validation
      this.documentUploadForm.get('documentFile')?.markAsTouched();
      this.documentUploadForm.get('documentFile')?.updateValueAndValidity(); // Ensure validation re-runs
    } else {
      this.selectedFile = null;
      this.selectedFileName = null;
      this.documentUploadForm.patchValue({ documentFile: null });
      this.documentUploadForm.get('documentFile')?.markAsTouched();
      this.documentUploadForm.get('documentFile')?.updateValueAndValidity();
    }
  }

  onSubmit(): void {
    // Validate all steps before submitting
    if (this.accountDetailsForm.invalid) {
      this.accountDetailsForm.markAllAsTouched();
      console.error('Account details form is invalid');
      // this.toastr.error('Please complete account details.');
      return;
    }
    if (this.companyDetailsForm.invalid) {
      this.companyDetailsForm.markAllAsTouched();
      console.error('Company details form is invalid');
      // this.toastr.error('Please complete company details.');
      return;
    }
    
    // The documentUploadForm has a 'documentFile' control which is for display/validation trigger.
    // The actual file check is on `this.selectedFile`.
    if (!this.selectedFile) {
        this.documentUploadForm.get('documentFile')?.setErrors({'required': true}); // Manually set error
        this.documentUploadForm.get('documentFile')?.markAsTouched();
        console.error('Document file is required.');
        // this.toastr.error('Please upload the required verification document.');
        return;
    } else {
        // If a file IS selected, we should clear any manual 'required' error on the form control
        // if it was set because `this.selectedFile` was previously null.
        this.documentUploadForm.get('documentFile')?.setErrors(null);
    }


    this.isLoading = true;
    const formData = new FormData();

    // Append user details from accountDetailsForm
    Object.keys(this.accountDetailsForm.controls).forEach(key => {
      formData.append(key, this.accountDetailsForm.get(key)?.value);
    });
    formData.append('role', 'manufacturer');

    // Append company details from companyDetailsForm
    Object.keys(this.companyDetailsForm.controls).forEach(key => {
      if (key === 'companyAddress') {
        const companyAddress = this.companyDetailsForm.get(key) as FormGroup;
        Object.keys(companyAddress.controls).forEach(addrKey => {
          formData.append(`companyAddress[${addrKey}]`, companyAddress.get(addrKey)?.value || '');
        });
      } else {
        formData.append(key, this.companyDetailsForm.get(key)?.value || '');
      }
    });

    // Append document from documentUploadForm and selectedFile
    if (this.selectedFile) {
      formData.append('documentFile', this.selectedFile, this.selectedFile.name);
      formData.append('documentType', this.documentUploadForm.get('documentType')?.value || 'Business License');
    }

    this.authService.register(formData)
      .subscribe({
        next: () => {
          this.isLoading = false;
          console.log('Registration call successful, navigation handled by AuthService.');
        },
        error: (err) => {
          this.isLoading = false;
          console.error('Registration failed in component', err);
        }
      });
  }

  // Helper for easy access to form controls in the template
  // You'll need to adjust these or use direct access in the template
  get adf() { return this.accountDetailsForm.controls; } // Account Details Form
  get cdf() { return this.companyDetailsForm.controls; } // Company Details Form
  get cadf() { return (this.companyDetailsForm.get('companyAddress') as FormGroup).controls; } // Company Address (nested in Company Details)
  get duf() { return this.documentUploadForm.controls; } // Document Upload Form
}