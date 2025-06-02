import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router'; // Added RouterLink
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon'; // For visual feedback
import { finalize } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
// import { ToastrService } from 'ngx-toastr'; // Optional

@Component({
  selector: 'app-request-password-reset',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink, // Added for links like "Back to Login"
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatIconModule
  ],
  templateUrl: './request-password-reset.component.html',
  styleUrls: ['./request-password-reset.component.scss']
})
export class RequestPasswordResetComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  // private toastr = inject(ToastrService); // Optional

  requestResetForm!: FormGroup;
  isLoading = false;
  submitted = false;
  message: string | null = null;
  isError = false;

  constructor() {}

  ngOnInit(): void {
    this.requestResetForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });
  }

  get f() { return this.requestResetForm.controls; }

  onSubmit(): void {
    this.submitted = true;
    this.message = null;
    this.isError = false;

    if (this.requestResetForm.invalid) {
      return;
    }

    this.isLoading = true;
    this.authService.requestPasswordReset(this.f['email'].value)
      .pipe(
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (response) => {
          this.message = response.message; // "If an account with that email exists..."
          // this.toastr.info(response.message, 'Request Sent'); // Optional
          this.requestResetForm.reset();
          this.submitted = false; // Reset submitted state after success
        },
        error: (err) => {
          this.isError = true;
          this.message = err.error?.message || 'An unexpected error occurred. Please try again.';
          // this.toastr.error(this.message, 'Error'); // Optional
        }
      });
  }
}