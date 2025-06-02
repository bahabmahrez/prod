// src/app/core/services/auth.service.ts
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { ApiService } from './api.service'; // Your generic API service
import { User } from '../models/user.model'; // We'll create this model next
import { Manufacturer } from '../models/manufacturer.model'; // We'll create this model next
import { environment } from '../../../environments/environment';

// Interface for the login response payload
export interface AuthResponseData {
  _id: string;
  firstName?: string;
  lastName?: string;
  username?: string;
  email: string;
  role: 'admin' | 'manufacturer' | 'consumer';
  token: string;
  manufacturerDetails?: Manufacturer; // Make this optional
  // Add any other fields that come back from /login or /register
}

// Interface for the user object we'll store
export interface CurrentUser {
  _id: string;
  firstName?: string;
  lastName?: string;
  username?: string;
  email: string;
  role: 'admin' | 'manufacturer' | 'consumer';
  manufacturerDetails?: Manufacturer; // Make this optional
  // Add any other relevant details you want to easily access
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly JWT_TOKEN = 'JWT_TOKEN';
  private readonly CURRENT_USER = 'CURRENT_USER_DATA';

  private currentUserSubject = new BehaviorSubject<CurrentUser | null>(this.getInitialUser());
  public currentUser$: Observable<CurrentUser | null> = this.currentUserSubject.asObservable();
  public isAuthenticated$: Observable<boolean> = this.currentUser$.pipe(map(user => !!user));

  constructor(
    private apiService: ApiService,
    private router: Router
  ) { }
  public getApiUrl(): string {
    return environment.apiUrl;
  }

  private getInitialUser(): CurrentUser | null {
    const userData = localStorage.getItem(this.CURRENT_USER);
    return userData ? JSON.parse(userData) : null;
  }
  register(formData: FormData): Observable<AuthResponseData> {
    return this.apiService.postMultipart<AuthResponseData>('/auth/register', formData)
      .pipe(
        tap(response => {
          // On successful registration, backend sends user object, manufacturer profile, JWT
          this.handleRegistrationSuccess(response);
        }),
        catchError(error => {
          // Error is already handled by global interceptor for logging/toast.
          // Specific cleanup for registration failure can go here if needed.
          this.clearAuthData(); // Good practice to clear any partial data on failure
          return throwError(() => error);
        })
      );
  }

  // --- Registration ---
  // The registration endpoint returns multipart/form-data response in your description
  // but typically, after successful registration, the backend sends JSON
  // Let's assume it returns AuthResponseData like login for consistency after success.
  // The actual request will be handled by a component due to FormData.
  // This service method will primarily handle the response.
  handleRegistrationSuccess(response: AuthResponseData): void {
    this.storeAuthData(response.token, response);
    // Determine where to navigate after successful registration
    // e.g., to a "pending verification" page for manufacturers
    this.router.navigate(['/manufacturer/pending']); // Adjust as needed
  }


  // --- Login ---
  login(credentials: { emailOrUsername: string, password: string }): Observable<AuthResponseData> {
    return this.apiService.post<AuthResponseData>('/auth/login', credentials)
      .pipe(
        tap(response => {
          this.storeAuthData(response.token, response);
          this.navigateOnLogin(response);
        }),
        catchError(error => {
          // Error already handled by global interceptor for logging/toast
          // but we can do specific cleanup or re-throw if needed
          this.clearAuthData(); // Clear any partial data on login failure
          return throwError(() => error);
        })
      );
  }

  // --- Logout ---
  logout(): Observable<any> { // Backend returns { message: "Logged out successfully" }
    // Optional: Call backend logout endpoint to invalidate session/cookie if server-side sessions are used
    // For JWT, client-side removal is often sufficient, but calling backend is good practice.
    return this.apiService.post('/auth/logout', {}).pipe(
      tap(() => this.performLogout()),
      catchError(error => {
        console.warn('Logout API call failed, performing client-side logout anyway.', error);
        this.performLogout(); // Ensure client-side logout even if API fails
        return of(null); // Return an observable so subscriber doesn't break
      })
    );
  }

  private performLogout(): void {
    this.clearAuthData();
    this.router.navigate(['/auth/login']); // This is the navigation
  }

  // --- Get Current User Info (from /api/auth/me) ---
  // Useful for session persistence on app load if token exists
  loadCurrentUser(): Observable<CurrentUser | null> {
    const token = this.getToken();
    if (!token) {
      // If no token, it means the user is not logged in.
      // Clear any potentially stale user data from BehaviorSubject and localStorage.
      this.clearAuthData(); // Ensures currentUserSubject is null and localStorage is clean
      return of(null);    // Simply return null, don't navigate from here.
      // The app will load, and if the user tries to access a protected route,
      // the AuthGuard will redirect them. Public routes will remain accessible.
    }

    // If token exists, try to validate it with the backend
    return this.apiService.get<AuthResponseData>('/auth/me')
      .pipe(
        map(response => {
          this.storeAuthData(token, response); // Re-store/update user data
          return this.currentUserSubject.value;
        }),
        catchError(error => {
          console.error('Failed to load current user from /me (e.g., token expired or invalid)', error);
          // If /me fails, the token is invalid, so clear everything and treat as logged out.
          this.clearAuthData(); // Clear token and user from localStorage and BehaviorSubject
          // Do NOT navigate from here. Let guards handle if on a protected page.
          // If on a public page, they should remain on it.
          return of(null);
        })
      );
  }

  // --- Helper Methods ---
  private storeAuthData(token: string, userData: AuthResponseData): void {
    localStorage.setItem(this.JWT_TOKEN, token);
    const currentUser: CurrentUser = {
      _id: userData._id,
      firstName: userData.firstName,
      lastName: userData.lastName,
      username: userData.username,
      email: userData.email,
      role: userData.role,
      manufacturerDetails: userData.manufacturerDetails
    };
    localStorage.setItem(this.CURRENT_USER, JSON.stringify(currentUser));
    this.currentUserSubject.next(currentUser);
  }

  private clearAuthData(): void {
    localStorage.removeItem(this.JWT_TOKEN);
    localStorage.removeItem(this.CURRENT_USER);
    if (this.currentUserSubject.value !== null) { // Only emit if changed to avoid extra emissions
      this.currentUserSubject.next(null);
    }
  }

  public getToken(): string | null {
    return localStorage.getItem(this.JWT_TOKEN);
  }

  public getCurrentUserValue(): CurrentUser | null {
    return this.currentUserSubject.value;
  }
  public updateCurrentUserManufacturerDetails(manufacturerDetails: Manufacturer): void {
    const currentUser = this.getCurrentUserValue();
    if (currentUser && currentUser.role === 'manufacturer') {
      const updatedUser = {
        ...currentUser,
        manufacturerDetails: manufacturerDetails
      };
      // We don't store the token again, just update user data
      localStorage.setItem(this.CURRENT_USER, JSON.stringify(updatedUser));
      this.currentUserSubject.next(updatedUser);
    }
  }

  // New method to refresh user and navigate
  public forceReloadCurrentUserAndNavigate(): void {
    this.loadCurrentUser().subscribe(user => {
      if (user) {
        this.navigateOnLogin(user); // Or navigateBasedOnCurrentUser(user)
      } else {
        this.router.navigate(['/auth/login']); // Fallback if load fails
      }
    });
  }

  public navigateOnLogin(userData: AuthResponseData | CurrentUser): void { // Accept either type
    if (userData.role === 'admin') {
      this.router.navigate(['/admin/dashboard']);
    } else if (userData.role === 'manufacturer') {
      // Use a type guard or assertion if manufacturerDetails is only on AuthResponseData and optional on CurrentUser
      // and you need to ensure it exists for navigation.
      // However, your CurrentUser interface already includes manufacturerDetails as optional.
      const manufacturerDetails = userData.manufacturerDetails;

      if (manufacturerDetails) {
        switch (manufacturerDetails.verificationStatus) {
          case 'approved':
            this.router.navigate(['/manufacturer/dashboard']);
            break;
          case 'pending':
            this.router.navigate(['/manufacturer/pending']);
            break;
          case 'resubmit_required':
            this.router.navigate(['/manufacturer/resubmit']);
            break;
          case 'rejected':
            // For rejected, we might show a modal/toast and then redirect to login or landing
            // Handled in login component for now, just navigate to a general spot
            this.router.navigate(['/auth/login'], { queryParams: { status: 'rejected' } });
            break;
          default:
            this.router.navigate(['/auth/login']); // Fallback
        }
      } else if (userData.role === 'manufacturer') {
        // This means a manufacturer user record exists, but the manufacturer profile might not yet be linked or fetched
        // This could happen if /me returns the User part but not the Manufacturer part immediately
        // or if the local storage CurrentUser is somehow incomplete.
        // Navigating to a 'pending' or 'complete profile' state might be appropriate.
        console.warn('Manufacturer user present, but manufacturerDetails are missing. Navigating to pending page.');
        this.router.navigate(['/manufacturer/pending']); // Or a page to prompt profile completion
      }
    } else if (userData.role === 'consumer') {
      // For web app, we might redirect consumers or show a message.
      // The login component itself handles showing the message and logging out.
      // So, if navigateOnLogin is called for a consumer AFTER the API call,
      // this path might not even be strictly necessary if the component overrides.
      // However, for the ngOnInit case (already logged in consumer), this is relevant.
      console.log('Consumer role detected by navigateOnLogin. Redirecting to landing.');
      this.router.navigate(['/']); // Navigate to landing page or a specific info page
    } else {
      // Other roles or unexpected data
      this.router.navigate(['/']); // Default to landing page
    }
  }
  requestPasswordReset(email: string): Observable<{ message: string }> {
    return this.apiService.post<{ message: string }>('/auth/request-password-reset', { email })
      .pipe(
        tap(response => {
          // Optionally show a success toastr/snackbar message here
          // e.g., this.toastr.info(response.message, 'Password Reset');
          console.log('Password reset requested:', response.message);
        }),
        catchError(error => {
          // Error is likely handled by global interceptor for general messages
          // Specific component can show more targeted error if needed.
          console.error('Request password reset failed:', error);
          return throwError(() => error);
        })
      );
  }

  resetPassword(token: string, newPassword: string): Observable<{ message: string }> {
    return this.apiService.post<{ message: string }>(`/auth/reset-password/${token}`, { password: newPassword })
      .pipe(
        tap(response => {
          // Optionally show a success toastr/snackbar message here
          // e.g., this.toastr.success(response.message, 'Password Reset Successful');
          console.log('Password reset successful:', response.message);
        }),
        catchError(error => {
          console.error('Password reset failed:', error);
          return throwError(() => error);
        })
      );
  }
}