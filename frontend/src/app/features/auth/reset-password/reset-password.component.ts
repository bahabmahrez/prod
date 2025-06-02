import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { finalize, take } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
// import { ToastrService } from 'ngx-toastr'; // Optional

// Custom validator for matching passwords
export function passwordMatchValidator(controlName: string, matchingControlName: string) {
  return (formGroup: AbstractControl): ValidationErrors | null => {
    const control = formGroup.get(controlName);
    const matchingControl = formGroup.get(matchingControlName);

    if (!control || !matchingControl) {
      return null;
    }
    if (matchingControl.errors && !matchingControl.errors['passwordMismatch']) {
      // Return if another validator has already found an error on the matchingControl
      return null;
    }
    // Set error on matchingControl if validation fails
    if (control.value !== matchingControl.value) {
      matchingControl.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true }; // Also set on form group if needed for global message
    } else {
      matchingControl.setErrors(null);
      return null;
    }
  };
}

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatIconModule
  ],
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss'] // You can reuse auth styles
})
export class ResetPasswordComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  // private toastr = inject(ToastrService); // Optional

  resetPasswordForm!: FormGroup;
  isLoading = false;
  submitted = false;
  message: string | null = null;
  isError = false;
  token: string | null = null;
  tokenIsValid = true; // Assume valid until checked or error from backend

  constructor() {}

  ngOnInit(): void {
    this.route.queryParamMap.pipe(take(1)).subscribe(params => {
      this.token = params.get('token');
      if (!this.token) {
        this.isError = true;
        this.message = 'Password reset token is missing or invalid. Please request a new one.';
        this.tokenIsValid = false;
        // this.toastr.error(this.message, 'Error'); // Optional
      }
    });

    this.resetPasswordForm = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, {
      validators: passwordMatchValidator('password', 'confirmPassword')
    });
  }

  get f() { return this.resetPasswordForm.controls; }

  onSubmit(): void {
    this.submitted = true;
    this.message = null;
    this.isError = false;

    if (!this.token || !this.tokenIsValid) {
      this.message = 'Cannot reset password without a valid token.';
      this.isError = true;
      return;
    }

    if (this.resetPasswordForm.invalid) {
      return;
    }

    this.isLoading = true;
    const newPassword = this.f['password'].value;

    this.authService.resetPassword(this.token, newPassword)
      .pipe(
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (response) => {
          this.message = response.message + " You will be redirected to login shortly.";
          // this.toastr.success(response.message, 'Password Reset'); // Optional
          this.resetPasswordForm.reset();
          this.submitted = false;
          setTimeout(() => {
            this.router.navigate(['/auth/login']);
          }, 3000); // Redirect after 3 seconds
        },
        error: (err) => {
          this.isError = true;
          this.message = err.error?.message || 'Failed to reset password. The token might be invalid or expired.';
          // this.toastr.error(this.message, 'Error'); // Optional
          if (err.status === 400 || err.status === 401) { // Or specific error codes from backend
            this.tokenIsValid = false; // Mark token as invalid if backend says so
          }
        }
      });
  }
}