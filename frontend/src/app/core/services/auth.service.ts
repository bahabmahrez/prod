 import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { ApiService } from './api.service'; 
 import { Manufacturer } from '../models/manufacturer.model';  
import { environment } from '../../../environments/environment';

 export interface AuthResponseData {
  _id: string;
  firstName?: string;
  lastName?: string;
  username?: string;
  email: string;
  role: 'admin' | 'manufacturer' | 'consumer';
  token: string;
  manufacturerDetails?: Manufacturer;  
  
}

 export interface CurrentUser {
  _id: string;
  firstName?: string;
  lastName?: string;
  username?: string;
  email: string;
  role: 'admin' | 'manufacturer' | 'consumer';
  manufacturerDetails?: Manufacturer;  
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
           this.handleRegistrationSuccess(response);
        }),
        catchError(error => {
         
          this.clearAuthData(); 
          return throwError(() => error);
        })
      );
  }


  handleRegistrationSuccess(response: AuthResponseData): void {
    this.storeAuthData(response.token, response);
    this.router.navigate(['/manufacturer/pending']); 
  }


  login(credentials: { emailOrUsername: string, password: string }): Observable<AuthResponseData> {
    return this.apiService.post<AuthResponseData>('/auth/login', credentials)
      .pipe(
        tap(response => {
          this.storeAuthData(response.token, response);
          this.navigateOnLogin(response);
        }),
        catchError(error => {

          this.clearAuthData();
          return throwError(() => error);
        })
      );
  }

  logout(): Observable<any> { 
    return this.apiService.post('/auth/logout', {}).pipe(
      tap(() => this.performLogout()),
      catchError(error => {
        console.warn('Logout API call failed, performing client-side logout anyway.', error);
        this.performLogout();
        return of(null);
      })
    );
  }

  private performLogout(): void {
    this.clearAuthData();
    this.router.navigate(['/auth/login']); 
  }

 
  loadCurrentUser(): Observable<CurrentUser | null> {
    const token = this.getToken();
    if (!token) {
       
      this.clearAuthData(); 
      return of(null);     
    }

     return this.apiService.get<AuthResponseData>('/auth/me')
      .pipe(
        map(response => {
          this.storeAuthData(token, response); 
          return this.currentUserSubject.value;
        }),
        catchError(error => {
          console.error('Failed to load current user from /me (e.g., token expired or invalid)', error);
           this.clearAuthData();  
          return of(null);
        })
      );
  }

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
    if (this.currentUserSubject.value !== null) { 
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
       localStorage.setItem(this.CURRENT_USER, JSON.stringify(updatedUser));
      this.currentUserSubject.next(updatedUser);
    }
  }

   public forceReloadCurrentUserAndNavigate(): void {
    this.loadCurrentUser().subscribe(user => {
      if (user) {
        this.navigateOnLogin(user); 
      } else {
        this.router.navigate(['/auth/login']);  
      }
    });
  }

  public navigateOnLogin(userData: AuthResponseData | CurrentUser): void { 
    if (userData.role === 'admin') {
      this.router.navigate(['/admin/dashboard']);
    } else if (userData.role === 'manufacturer') {
    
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
  
            this.router.navigate(['/auth/login'], { queryParams: { status: 'rejected' } });
            break;
          default:
            this.router.navigate(['/auth/login']); // Fallback
        }
      } else if (userData.role === 'manufacturer') {
        console.warn('Manufacturer user present, but manufacturerDetails are missing. Navigating to pending page.');
        this.router.navigate(['/manufacturer/pending']); 
      }
    } else if (userData.role === 'consumer') {

      console.log('Consumer role detected by navigateOnLogin. Redirecting to landing.');
      this.router.navigate(['/']); 
    } else {
      this.router.navigate(['/']); 
    }
  }
  requestPasswordReset(email: string): Observable<{ message: string }> {
    return this.apiService.post<{ message: string }>('/auth/request-password-reset', { email })
      .pipe(
        tap(response => {

          console.log('Password reset requested:', response.message);
        }),
        catchError(error => {
         
          console.error('Request password reset failed:', error);
          return throwError(() => error);
        })
      );
  }

  resetPassword(token: string, newPassword: string): Observable<{ message: string }> {
    return this.apiService.post<{ message: string }>(`/auth/reset-password/${token}`, { password: newPassword })
      .pipe(
        tap(response => {
          
          console.log('Password reset successful:', response.message);
        }),
        catchError(error => {
          console.error('Password reset failed:', error);
          return throwError(() => error);
        })
      );
  }
}