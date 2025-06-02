import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { map, catchError, switchMap, tap, shareReplay } from 'rxjs/operators';
import { ApiService } from './api.service';
import { User } from '../models/user.model'; // We'll create this model next
import { Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences'; // For token storage

const TOKEN_KEY = 'auth-token';
const USER_KEY = 'auth-user'; // To store basic user info if needed

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  private token$: Observable<string | null>;

  constructor(private apiService: ApiService, private router: Router) {
    this.token$ = of(null).pipe( // Placeholder, loadToken will update it
      switchMap(() => Preferences.get({ key: TOKEN_KEY })),
      map(data => data.value),
      shareReplay(1)
    );
    this.loadInitialUser();
  }

  private async loadInitialUser(): Promise<void> {
    const token = await Preferences.get({ key: TOKEN_KEY });
    if (token.value) {
      // Option 1: Fetch user from stored data (less secure, quick UI update)
      // const storedUser = await Preferences.get({ key: USER_KEY });
      // if (storedUser.value) {
      //   this.currentUserSubject.next(JSON.parse(storedUser.value));
      //   this.isAuthenticatedSubject.next(true);
      // } else {
      //   // Option 2: Or better, re-fetch from /me if token exists but no stored user
      //   this.populate();
      // }

      // Best practice: Verify token with /me endpoint
      this.populate().subscribe({
         error: () => this.logout(false) // If token invalid, logout
      });

    } else {
      this.purgeAuth();
    }
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  getToken(): Observable<string | null> {
    return this.token$;
  }

  async saveAuthData(token: string, user: User): Promise<void> {
    await Preferences.set({ key: TOKEN_KEY, value: token });
    await Preferences.set({ key: USER_KEY, value: JSON.stringify(user) }); // Store basic user info
    this.currentUserSubject.next(user);
    this.isAuthenticatedSubject.next(true);
    this.token$ = of(token).pipe(shareReplay(1)); // Update cached token observable
  }

  private purgeAuth(): void {
    Preferences.remove({ key: TOKEN_KEY });
    Preferences.remove({ key: USER_KEY });
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
    this.token$ = of(null).pipe(shareReplay(1)); // Reset token observable
  }

  login(credentials: { emailOrUsername: string, password: string }): Observable<User> {
    return this.apiService.post<{ token: string, user: User }>('/auth/login', credentials)
      .pipe(
        map(response => {
          // The backend login response has a structure like:
          // { _id, firstName, ..., role, token, manufacturerDetails? }
          // We need to map this to our User model and save the token.
          const user: User = {
            _id: response._id,
            firstName: response.firstName,
            lastName: response.lastName,
            username: response.username,
            email: response.email,
            role: response.role,
            // manufacturerDetails: response.manufacturerDetails // If needed
          };
          this.saveAuthData(response.token, user);
          return user;
        }),
        catchError(err => {
          this.purgeAuth();
          return throwError(() => err);
        })
      );
  }

  // Consumer registration
  register(userData: any): Observable<User> { // Use a proper model for userData
    userData.role = 'consumer'; // Ensure role is consumer
    return this.apiService.post<{ token: string, user: User }>('/auth/register', userData)
      .pipe(
        map(response => {
          const user: User = {
             _id: response._id,
             firstName: response.firstName,
             lastName: response.lastName,
             username: response.username,
             email: response.email,
             role: response.role,
          };
          this.saveAuthData(response.token, user);
          return user;
        }),
        catchError(err => {
          this.purgeAuth();
          return throwError(() => err);
        })
      );
  }

  logout(navigateToLogin: boolean = true): void {
    // Optional: Call backend /api/auth/logout if it does server-side invalidation
    // this.apiService.post('/auth/logout', {}).subscribe();
    this.purgeAuth();
    if (navigateToLogin) {
      this.router.navigate(['/login']); // Adjust if your login route is different
    }
  }

  populate(): Observable<User | null> {
    return this.apiService.get<User>('/auth/me').pipe(
      tap(user => {
        if (user) {
          this.saveAuthData(this.currentUserSubject.value?.token || '', user); // Re-save with fresh user data
          this.currentUserSubject.next(user);
          this.isAuthenticatedSubject.next(true);
        } else {
          this.purgeAuth();
        }
      }),
      catchError(err => {
        this.purgeAuth();
        return throwError(() => err);
      })
    );
  }

  updateCurrentUser(user: User) {
     this.currentUserSubject.next(user);
     Preferences.set({ key: USER_KEY, value: JSON.stringify(user) });
  }
  requestPasswordReset(email: string): Observable<{ message: string }> {
    // Assuming your ApiService handles constructing the full backend URL
    return this.apiService.post<{ message: string }>('/auth/request-password-reset', { email })
      .pipe(
        tap(response => {
          console.log('Password reset requested:', response.message);
          // Mobile apps might use a Toast or an in-app message rather than a persistent message area
        }),
        catchError(err => {
          console.error('Request password reset failed:', err);
          return throwError(() => err);
        })
      );
  }

  resetPassword(token: string, newPassword: string): Observable<{ message: string }> {
    return this.apiService.post<{ message: string }>(`/auth/reset-password/${token}`, { password: newPassword })
      .pipe(
        tap(response => {
          console.log('Password reset successful:', response.message);
        }),
        catchError(err => {
          console.error('Password reset failed:', err);
          return throwError(() => err);
        })
      );
  }
}