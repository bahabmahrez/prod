import { Routes } from '@angular/router';
import { RegisterComponent } from './register/register.component';
import { LoginComponent } from './login/login.component';
import { RequestPasswordResetComponent } from './request-password-reset/request-password-reset.component'; // <-- IMPORT
import { ResetPasswordComponent } from './reset-password/reset-password.component'; // <-- IMPORT

export const AUTH_ROUTES: Routes = [
  {
    path: 'register',
    component: RegisterComponent,
    title: 'Register - ProductWise'
  },
  {
    path: 'login',
    component: LoginComponent,
    title: 'Login - ProductWise'
  },
  // --- NEW PASSWORD RESET ROUTES ---
  {
    path: 'request-password-reset', // Or 'forgot-password'
    component: RequestPasswordResetComponent,
    title: 'Forgot Password - ProductWise'
  },
  {
    path: 'reset-password', // The token will be a query param: /auth/reset-password?token=YOUR_TOKEN
    component: ResetPasswordComponent,
    title: 'Reset Password - ProductWise'
  },
  // --- END NEW ROUTES ---
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  }
];