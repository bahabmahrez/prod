// src/app/features/manufacturer/profile-management/profile.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router'; // If needed for navigation
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner'; // Added
// import { ToastrService } from 'ngx-toastr';

import { AuthService } from '../../../core/services/auth.service';
import { ApiService } from '../../../core/services/api.service';
import { Manufacturer, ManufacturerDocument } from '../../../core/models/manufacturer.model';
import { environment } from '../../../../environments/environment';
import { finalize, tap } from 'rxjs';

@Component({
  selector: 'app-profile',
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
    MatProgressBarModule,
    MatProgressSpinnerModule // Added
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private apiService = inject(ApiService);
  // private toastr = inject(ToastrService);

  companyDetailsForm!: FormGroup;
  manufacturerProfile: Manufacturer | null = null;
  existingDocuments: ManufacturerDocument[] = [];

  isLoadingProfile = true;
  isSavingCompanyDetails = false;
  isUploadingDocument = false;
  isDeletingDocument = false; // For specific document delete loading state

  selectedFile: File | null = null;
  selectedFileName: string | null = null;
  documentTypeForUpload: string = 'Supplementary Document'; // Default type for new uploads
  backendUrl = environment.apiUrl.replace('/api', '');

  constructor() {
    this.companyDetailsForm = this.fb.group({
      companyName: ['', Validators.required], // Approved manufacturers usually cannot change this easily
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
    this.isLoadingProfile = true;
    this.apiService.get<Manufacturer>('/manufacturers/me')
      .pipe(finalize(() => this.isLoadingProfile = false))
      .subscribe({
        next: (profile) => {
          this.manufacturerProfile = profile;
          this.existingDocuments = [...(profile.documents || [])];
          this.companyDetailsForm.patchValue({
            companyName: profile.companyName,
            companyAddress: profile.companyAddress || {},
            companyEmail: profile.companyEmail,
            companyPhone: profile.companyPhone,
            website: profile.website
          });
          // If approved, companyName might be read-only
          if (profile.verificationStatus === 'approved') {
            this.companyDetailsForm.get('companyName')?.disable();
          } else {
            this.companyDetailsForm.get('companyName')?.enable();
          }
        },
        error: (err) => {
          console.error('Failed to load manufacturer profile', err);
          // this.toastr.error('Could not load your profile. Please try again.', 'Error');
        }
      });
  }

  onFileSelected(event: Event): void {
    const element = event.currentTarget as HTMLInputElement;
    const fileList: FileList | null = element.files;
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
    this.isUploadingDocument = true;
    const formData = new FormData();
    formData.append('documentFile', this.selectedFile, this.selectedFile.name);
    formData.append('documentType', this.documentTypeForUpload);

    this.apiService.postMultipart<{ message: string, document: ManufacturerDocument, profile: Manufacturer }>('/manufacturers/me/documents', formData)
      .pipe(finalize(() => {
        this.isUploadingDocument = false;
        this.selectedFile = null;
        this.selectedFileName = null;
        const fileInputEl = document.getElementById('profileFileInput') as HTMLInputElement;
        if (fileInputEl) fileInputEl.value = '';
      }))
      .subscribe({
        next: (response) => {
          // this.toastr.success(response.message, 'Document Uploaded');
          console.log(response.message);
          if (response.document) this.existingDocuments.push(response.document);
          if (response.profile) {
            this.manufacturerProfile = response.profile;
            // Update global auth state if status or critical info changed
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
    if (!confirm('Are you sure you want to delete this document? This action cannot be undone.')) return;

    this.isDeletingDocument = true; // Can set a specific loader for the doc item later
    this.apiService.delete<{ message: string, profile: Manufacturer }>(`/manufacturers/me/documents/${docId}`)
      .pipe(finalize(() => this.isDeletingDocument = false))
      .subscribe({
        next: (response) => {
          // this.toastr.success(response.message, 'Document Deleted');
          console.log(response.message);
          this.existingDocuments.splice(docIndex, 1);
          if (response.profile) {
            this.manufacturerProfile = response.profile;
             this.authService.updateCurrentUserManufacturerDetails(response.profile);
          }
        },
        error: (err) => {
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
    this.isSavingCompanyDetails = true;
    // If companyName is disabled, getRawValue() includes it. Value doesn't.
    const formValue = this.companyDetailsForm.getRawValue();

    this.apiService.put<Manufacturer>('/manufacturers/me', formValue)
      .pipe(finalize(() => this.isSavingCompanyDetails = false))
      .subscribe({
        next: (updatedProfile) => {
          // this.toastr.success('Company details updated successfully.', 'Profile Updated');
          console.log('Company details updated');
          this.manufacturerProfile = updatedProfile;
           this.authService.updateCurrentUserManufacturerDetails(updatedProfile);
           // Optionally, re-enable companyName if it was disabled only for this form session
           // Or handle its editability based on status strictly
           if (updatedProfile.verificationStatus === 'approved') {
             this.companyDetailsForm.get('companyName')?.disable();
           } else {
             this.companyDetailsForm.get('companyName')?.enable();
           }
        },
        error: (err) => {
          console.error('Failed to update company details', err);
          // this.toastr.error(err.error?.message || 'Failed to update company details.', 'Update Error');
        }
      });
  }

  getFullDocumentUrl(filePath: string | undefined): string {
    if (!filePath) return '#';
    return filePath.startsWith('http') ? filePath : `${this.backendUrl}${filePath}`;
  }

  // Getters for easier template access
  get cdf() { return this.companyDetailsForm.controls; }
  get cadf() { return (this.companyDetailsForm.get('companyAddress') as FormGroup).controls; }
}