// src/app/features/manufacturer/application-resubmit-page/application-resubmit-page.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';
// import { ToastrService } from 'ngx-toastr'; // For notifications

import { AuthService, CurrentUser } from '../../../core/services/auth.service';
import { ApiService } from '../../../core/services/api.service'; // For direct API calls if needed, or use ManufacturerService
import { Manufacturer, ManufacturerDocument } from '../../../core/models/manufacturer.model';
import { environment } from '../../../../environments/environment';
import { Observable, tap, finalize, switchMap, of } from 'rxjs';

@Component({
  selector: 'app-application-resubmit-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatDividerModule,
    MatProgressBarModule
  ],
  templateUrl: './application-resubmit-page.component.html',
  styleUrls: ['./application-resubmit-page.component.scss']
})
export class ApplicationResubmitPageComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private apiService = inject(ApiService); // Or a dedicated ManufacturerService
  private router = inject(Router);
  // private toastr = inject(ToastrService);

  companyDetailsForm!: FormGroup;
  currentUser$: Observable<CurrentUser | null> = this.authService.currentUser$;
  manufacturerProfile: Manufacturer | null = null;
  existingDocuments: ManufacturerDocument[] = [];

  isLoading = false;
  isProfileLoading = true;
  isUploading = false;

  selectedFile: File | null = null;
  selectedFileName: string | null = null;
  // Hardcoding document type for simplicity in this example, can be a form control
  documentTypeForUpload: string = 'Updated Verification Document';
  backendUrl = environment.apiUrl.replace('/api', '');


  constructor() {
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
  }

  ngOnInit(): void {
    this.loadManufacturerProfile();
  }

  loadManufacturerProfile(): void {
    this.isProfileLoading = true;
    // Assuming AuthService.currentUser$ might not have the full Manufacturer profile with all docs/remarks.
    // So, we fetch fresh data.
    this.apiService.get<Manufacturer>('/manufacturers/me') // Endpoint for current manufacturer's full profile
      .pipe(
        tap(profile => {
          this.manufacturerProfile = profile;
          this.existingDocuments = [...(profile.documents || [])]; // Make a mutable copy
          this.companyDetailsForm.patchValue({
            companyName: profile.companyName,
            companyAddress: profile.companyAddress || {}, // Ensure companyAddress is an object
            companyEmail: profile.companyEmail,
            companyPhone: profile.companyPhone,
            website: profile.website
          });
        }),
        finalize(() => this.isProfileLoading = false)
      )
      .subscribe({
        error: err => {
          console.error('Failed to load manufacturer profile', err);
          // this.toastr.error('Could not load your profile. Please try again.', 'Error');
        }
      });
  }

  onFileSelected(event: Event): void {
    const element = event.currentTarget as HTMLInputElement;
    let fileList: FileList | null = element.files;
    if (fileList && fileList.length > 0) {
      this.selectedFile = fileList[0];
      this.selectedFileName = this.selectedFile.name;
    } else {
      this.selectedFile = null;
      this.selectedFileName = null;
    }
  }

  uploadDocument(): void {
    if (!this.selectedFile) {
      // this.toastr.error('Please select a document to upload.', 'No File Selected');
      console.error('No file selected for upload');
      return;
    }
    this.isUploading = true;
    const formData = new FormData();
    formData.append('documentFile', this.selectedFile, this.selectedFile.name);
    formData.append('documentType', this.documentTypeForUpload); // Or get from a form field

    this.apiService.postMultipart<{ message: string, document: ManufacturerDocument, profile: Manufacturer }>('/manufacturers/me/documents', formData)
      .pipe(finalize(() => {
        this.isUploading = false;
        this.selectedFile = null; // Reset file input
        this.selectedFileName = null;
        const fileInputElement = document.getElementById('fileInputResubmit') as HTMLInputElement;
        if (fileInputElement) fileInputElement.value = ''; // Clear the actual file input
      }))
      .subscribe({
        next: (response) => {
          // this.toastr.success(response.message, 'Document Uploaded');
          console.log(response.message);
          if (response.document) {
            this.existingDocuments.push(response.document); // Add to local list
          }
          if (response.profile) { // Backend sends updated profile which might have new status
            this.manufacturerProfile = response.profile;
             // Crucially, update the global auth state because verificationStatus might have changed
            this.authService.updateCurrentUserManufacturerDetails(response.profile);
          }
        },
        error: (err) => {
          console.error('Document upload failed', err);
          // this.toastr.error(err.error?.message || 'Document upload failed.', 'Upload Error');
        }
      });
  }

  deleteDocument(docId: string, docIndex: number): void {
    if (!confirm('Are you sure you want to delete this document?')) return;

    this.isLoading = true; // Use general isLoading or a specific one for deleting docs
    this.apiService.delete<{ message: string, profile: Manufacturer }>(`/manufacturers/me/documents/${docId}`)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: (response) => {
          // this.toastr.success(response.message, 'Document Deleted');
          console.log(response.message);
          this.existingDocuments.splice(docIndex, 1); // Remove from local list
          if (response.profile) {
            this.manufacturerProfile = response.profile;
            this.authService.updateCurrentUserManufacturerDetails(response.profile);
          }
        },
        error: err => {
          console.error('Failed to delete document', err);
          // this.toastr.error(err.error?.message || 'Failed to delete document.', 'Error');
        }
      });
  }

  onSubmitCompanyDetails(): void {
    if (this.companyDetailsForm.invalid) {
      this.companyDetailsForm.markAllAsTouched();
      // this.toastr.error('Please correct the errors in the company details form.', 'Validation Error');
      return;
    }
    this.isLoading = true;
    this.apiService.put<Manufacturer>('/manufacturers/me', this.companyDetailsForm.value)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: (updatedProfile) => {
          // this.toastr.success('Company details updated successfully.', 'Profile Updated');
          console.log('Company details updated');
          this.manufacturerProfile = updatedProfile;
          // Update the global auth state
          this.authService.updateCurrentUserManufacturerDetails(updatedProfile);
          // Optionally, if submitting details implies readiness for re-review,
          // and backend doesn't automatically change status from 'resubmit_required' to 'pending'
          // on PUT /manufacturers/me, you might need another action or backend adjustment.
          // However, uploading a document ALREADY changes status to 'pending' on your backend.
        },
        error: (err) => {
          console.error('Failed to update company details', err);
          // this.toastr.error(err.error?.message || 'Failed to update company details.', 'Update Error');
        }
      });
  }

  onDoneResubmitting(): void {
    // After uploading docs, the status on backend should be 'pending'.
    // This button might just navigate them to the 'pending' page.
    // this.toastr.info('Your application has been submitted for review.', 'Application Updated');
    console.log('Resubmission process complete from user perspective.');
    this.authService.forceReloadCurrentUserAndNavigate(); // This will fetch fresh user, then navigate
  }

  getFullDocumentUrl(filePath: string | undefined): string {
    if (!filePath) return '#';
    return filePath.startsWith('http') ? filePath : `${this.backendUrl}${filePath}`;
  }

  // Getters for form controls in template
  get cdf() { return this.companyDetailsForm.controls; }
  get cadf() { return (this.companyDetailsForm.get('companyAddress') as FormGroup).controls; }
}