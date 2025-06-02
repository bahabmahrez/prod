import { Injectable } from '@angular/core';
import { HttpRequest, HttpHandler, HttpEvent, HttpInterceptor, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';
// import { ToastController } from '@ionic/angular'; // For displaying error messages

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(
    private authService: AuthService,
    private router: Router,
    // private toastController: ToastController
  ) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401) {
          // Unauthorized: token might be invalid or expired, or not provided
          // console.error('Unauthorized error:', error.error?.message || error.message);
          this.authService.logout(); // Logout user and redirect to login
          // You might want to avoid redirecting if the error is from the login page itself
          // if (this.router.url !== '/login') { // Replace with your actual login route
          //   this.authService.logout();
          // }
        } else if (error.status === 403) {
          // Forbidden
          // console.error('Forbidden:', error.error?.message || error.message);
          // this.presentToast('You are not authorized to perform this action.');
          // this.router.navigate(['/']); // Or to an "access-denied" page
        } else if (error.status === 0 || error.status >= 500) {
          // Server-side error or network error
          // console.error('Server error or network issue:', error.error?.message || error.message);
          // this.presentToast('A server error occurred. Please try again later.');
        } else {
          // Other client-side errors (400, 404, etc.)
          // console.error('Client error:', error.error?.message || error.message);
          // Usually handled by the component that made the call, but can show generic toast
          // this.presentToast(error.error?.message || 'An error occurred.');
        }
        return throwError(() => error);
      })
    );
  }

  // async presentToast(message: string) {
  //   const toast = await this.toastController.create({
  //     message: message,
  //     duration: 3000,
  //     position: 'bottom',
  //     color: 'danger'
  //   });
  //   toast.present();
  // }
}