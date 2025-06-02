// src/app/features/admin/user-management/user-form/user-form.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router'; // Removed RouterLink as it's a form
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select'; // For role
import { MatCheckboxModule } from '@angular/material/checkbox'; // For isActive
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider'; // For visual separation
// import { ToastrService } from 'ngx-toastr';
import { Observable, of } from 'rxjs';
import { finalize, catchError, tap } from 'rxjs/operators';

import { AdminService, UserDetailResponse } from '../../../../core/services/admin.service';
import { User } from '../../../../core/models/user.model';
import { Manufacturer } from '../../../../core/models/manufacturer.model'; // For displaying linked profile
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink, // Not typically used directly in a form component like this
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatCheckboxModule,
    MatProgressSpinnerModule,
    MatDividerModule
  ],
  templateUrl: './user-form.component.html',
  styleUrls: ['./user-form.component.scss']
})
export class UserFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private adminService = inject(AdminService);
  private location = inject(Location);
  public authService = inject(AuthService);
  // private toastr = inject(ToastrService);

  userForm!: FormGroup;
  isEditMode = false; // Will always be true for this admin form as per current routes
  userId: string | null = null;
  isLoading = true;
  isSaving = false;

  pageTitle = 'Edit User';
  currentUserBeingEdited: User | null = null;
  linkedManufacturerProfile: Manufacturer | null = null; // To display if user is a manufacturer

  userRoles = [ // Roles admin can assign (be cautious with 'admin' role)
    { value: 'consumer', viewValue: 'Consumer' },
    { value: 'manufacturer', viewValue: 'Manufacturer' },
    { value: 'admin', viewValue: 'Administrator' }
  ];

  loggedInAdminId: string | null = null; // To prevent admin from deactivating self

  constructor() {
    this.userForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      role: ['', Validators.required],
      isActive: [true, Validators.required]
    });
  }

  ngOnInit(): void {
    this.userId = this.route.snapshot.paramMap.get('id');
    const mode = this.route.snapshot.data['mode'];
    this.isEditMode = mode === 'edit' && !!this.userId;

    if (!this.isEditMode || !this.userId) {
      console.error('User form loaded without a valid user ID for editing.');
      // this.toastr.error('Invalid user ID. Cannot edit.', 'Error');
      this.router.navigate(['/admin/users']);
      return;
    }

    this.initForm();
    this.loadUserData();
  }

  private initForm(): void {
    this.userForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      role: ['', Validators.required],
      isActive: [true, Validators.required]
      // Password is NOT edited here by admin. Separate secure flow for password resets.
    });
  }

  private loadUserData(): void {
    if (!this.userId) return;
    this.isLoading = true;
    this.adminService.getUserById(this.userId)
      .pipe(
        finalize(() => this.isLoading = false),
        catchError(err => {
          console.error("Error loading user for edit", err);
          // this.toastr.error("Failed to load user details.", "Error");
          this.router.navigate(['/admin/users']);
          return of(null);
        })
      )
      .subscribe((response: UserDetailResponse | null) => {
        if (response && response.user) {
          this.currentUserBeingEdited = response.user;
          this.linkedManufacturerProfile = response.manufacturerProfile || null;
          this.userForm.patchValue({
            firstName: response.user.firstName,
            lastName: response.user.lastName,
            username: response.user.username,
            email: response.user.email,
            role: response.user.role,
            isActive: response.user.isActive
          });
          // Prevent admin from easily changing their own role or deactivating themselves via this form
          // This is a client-side safety, backend has the ultimate check.
          // For this, you'd need the loggedInAdminId.
          // if (this.currentUserBeingEdited._id === this.loggedInAdminId) {
          //   this.userForm.get('role')?.disable();
          //   this.userForm.get('isActive')?.disable();
          // }
        }
      });
  }

  onSubmit(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      // this.toastr.error('Please correct the errors in the form.', 'Validation Error');
      console.error("User form is invalid", this.userForm.value);
      return;
    }
    if (!this.userId) return;

    this.isSaving = true;
    const formData = this.userForm.getRawValue(); // Use getRawValue if some fields might be disabled

    this.adminService.updateUser(this.userId, formData)
      .pipe(
        finalize(() => this.isSaving = false)
      ).subscribe({
        next: (savedUser) => {
          // this.toastr.success(`User "${savedUser.username}" updated successfully!`, 'Success');
          console.log(`User "${savedUser.username}" updated`, savedUser);
          this.router.navigate(['/admin/users']);
        },
        error: (err) => {
          console.error('Failed to update user', err);
          // this.toastr.error(err.error?.message || 'Failed to update user.', 'Update Error');
        }
      });
  }

  goBack(): void {
    this.location.back();
  }

  get uf() { return this.userForm.controls; }
}