// src/app/features/auth/login/login.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router'; // Added ActivatedRoute
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { AuthService } from '../../../core/services/auth.service';
// Import a notification service (e.g., ngx-toastr)
// import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit { // Added OnInit
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute); // Inject ActivatedRoute for query params
  // private toastr = inject(ToastrService); // Inject ToastrService later

  loginForm!: FormGroup;
  isLoading = false;
  hidePassword = true;
  loginError: string | null = null;
  generalMessage: string | null = null; // For messages like 'registration successful' or 'rejected'

  constructor() {
    this.loginForm = this.fb.group({
      emailOrUsername: ['', [Validators.required]],
      password: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    // Check for query params to display messages
    this.route.queryParams.subscribe(params => {
  if (params['status'] === 'rejected') {
    this.generalMessage = 'Your previous application was rejected. You may try registering again.';
    // Optionally, use a toastr notification here instead of generalMessage
    // this.toastr.warning('Your previous application was rejected.', 'Application Status');
  }
      if (params['registered'] === 'true') {
         this.generalMessage = 'Registration successful! Please log in to continue.';
         // this.toastr.success('Registration successful! Please log in.', 'Success');
      }
      // You might want to clear queryParams after reading them if they are not needed anymore
      // this.router.navigate([], { relativeTo: this.route, queryParams: {} });
    });

    // If user is already authenticated, redirect them away from login
    // This is often handled by a guard on the login route itself (e.g., an "UnAuthGuard")
    // or can be a simple check here.
    if (this.authService.getCurrentUserValue()) {
        const currentUser = this.authService.getCurrentUserValue();
        if (currentUser) {
            this.authService.navigateOnLogin(currentUser); // Navigate based on existing session
        }
    }
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.loginError = null;
    this.generalMessage = null; // Clear general messages on new login attempt

    const credentials = this.loginForm.value;

    this.authService.login(credentials).subscribe({
      next: (response) => {
        this.isLoading = false;
        // AuthService.navigateOnLogin handles the redirection
        console.log('Login successful, navigation handled by AuthService.');
        // For consumer role - display message
        if (response.role === 'consumer') {
            this.loginError = 'Login successful! Consumers should use the mobile app for the best experience.';
            // this.toastr.info('Consumers should use the mobile app.', 'Information');
            this.authService.logout().subscribe(); // Log them out of web
            // Do not navigate, let them see the message.
        } else {
          // this.toastr.success('Login successful!', 'Success'); // Use your toastr here
        }
      },
      error: (err) => {
        this.isLoading = false;
        if (err.status === 401) {
          this.loginError = 'Invalid email/username or password.';
          // this.toastr.error('Invalid email/username or password.', 'Login Failed');
        } else {
          // Generic error message handled by interceptor and displayed via toastr
          // but you can set a fallback here if interceptor's toastr isn't set up yet.
          this.loginError = err.error?.message || 'An unexpected error occurred. Please try again.';
        }
        console.error('Login failed in component', err);
      }
    });
  }

  get lf() { return this.loginForm.controls; }
}