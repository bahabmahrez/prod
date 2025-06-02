// src/app/features/admin/manufacturer-verification/manufacturer-verification-detail.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common'; // Import Location
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select'; // For status change
import { MatDialogModule } from '@angular/material/dialog'; // Optional: for confirmation dialogs
// import { ToastrService } from 'ngx-toastr';


import { Observable, finalize, tap } from 'rxjs';
import { Manufacturer } from '../../../../core/models/manufacturer.model';
import { User } from '../../../../core/models/user.model';
import { ApiService } from '../../../../core/services/api.service';
import { environment } from '../../../../../environments/environment';

interface ManufacturerProfileForAdmin extends Omit<Manufacturer, 'userAccount'> {
  userAccount: User; // Expect fully populated User object here
}

@Component({
  selector: 'app-manufacturer-verification-detail',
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
    MatProgressSpinnerModule,
    MatSelectModule,
    MatDialogModule
  ],
  templateUrl: './manufacturer-verification-detail.component.html',
  styleUrls: ['./manufacturer-verification-detail.component.scss']
})
export class ManufacturerVerificationDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private apiService = inject(ApiService);
  private fb = inject(FormBuilder);
  private location = inject(Location); // For "Back" button
  // private toastr = inject(ToastrService);

  manufacturerId: string | null = null;
  manufacturer: ManufacturerProfileForAdmin | null = null;
  isLoading = true;
  isSubmitting = false;
  backendUrl = environment.apiUrl.replace('/api', '');

  verificationForm: FormGroup;

  verificationStatuses = [
    { value: 'approved', viewValue: 'Approve' },
    { value: 'rejected', viewValue: 'Reject' },
    { value: 'resubmit_required', viewValue: 'Request Resubmission' },
    // 'pending' is a state, not usually an action an admin takes from here unless reverting.
  ];

  constructor() {
    this.verificationForm = this.fb.group({
      verificationStatus: ['', Validators.required],
      adminRemarks: ['', Validators.required] // Remarks required for any status change
    });
  }

  ngOnInit(): void {
    this.manufacturerId = this.route.snapshot.paramMap.get('id');
    if (this.manufacturerId) {
      this.loadManufacturerDetails();
    } else {
      console.error('Manufacturer ID not found in route.');
      // this.toastr.error('Could not load manufacturer: ID missing.', 'Error');
      this.isLoading = false;
      this.router.navigate(['/admin/manufacturer-verification']); // Go back to list
    }
  }

  loadManufacturerDetails(): void {
    this.isLoading = true;
    this.apiService.get<ManufacturerProfileForAdmin>(`/admin/manufacturers/${this.manufacturerId}`)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: (data) => {
          this.manufacturer = data;
          // Pre-fill form if needed, e.g., existing remarks
          this.verificationForm.patchValue({
            adminRemarks: this.manufacturer.adminRemarks || ''
            // Do not pre-fill verificationStatus as it's an action
          });
        },
        error: (err) => {
          console.error('Error loading manufacturer details:', err);
          // this.toastr.error('Failed to load manufacturer details.', 'Error');
          this.router.navigate(['/admin/manufacturer-verification']);
        }
      });
  }

  submitVerification(): void {
    if (this.verificationForm.invalid) {
      this.verificationForm.markAllAsTouched();
      // this.toastr.error('Please select a status and provide remarks.', 'Validation Error');
      return;
    }
    if (!this.manufacturerId) return;

    this.isSubmitting = true;
    const payload = this.verificationForm.value;

    // Optional: If changing user's isActive status, add it to payload
    // if (this.someToggleForUserIsActive) { payload.isActiveUser = false; }


    this.apiService.put<Manufacturer>(`/admin/manufacturers/${this.manufacturerId}`, payload)
      .pipe(finalize(() => this.isSubmitting = false))
      .subscribe({
        next: (updatedManufacturer) => {
          // this.toastr.success(`Manufacturer status updated to ${updatedManufacturer.verificationStatus}.`, 'Update Successful');
          console.log('Manufacturer status updated', updatedManufacturer);
          this.manufacturer = updatedManufacturer as ManufacturerProfileForAdmin; // Update local data
          // Optionally navigate back to list or refresh current view
          // For now, we just update the local data. Admin can click "Back".
        },
        error: (err) => {
          console.error('Error updating manufacturer status:', err);
          // this.toastr.error(err.error?.message || 'Failed to update status.', 'Error');
        }
      });
  }

  getFullDocumentUrl(filePath: string | undefined): string {
    if (!filePath) return '#';
    return filePath.startsWith('http') ? filePath : `${this.backendUrl}${filePath}`;
  }

  goBack(): void {
    this.location.back();
  }
}