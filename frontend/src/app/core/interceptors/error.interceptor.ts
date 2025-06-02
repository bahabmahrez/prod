// src/app/core/interceptors/error.interceptor.ts
import { Injectable } from '@angular/core';
import {
  HttpEvent,
  HttpInterceptor,
  HttpHandler,
  HttpRequest,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
// We'll add a notification service later (e.g., ngx-toastr)
// import { ToastrService } from 'ngx-toastr';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {

  // constructor(private toastr: ToastrService) {} // Inject ToastrService later

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        let errorMessage = 'An unknown error occurred!';

        if (error.error instanceof ErrorEvent) {
          // Client-side or network error
          errorMessage = `Error: ${error.error.message}`;
        } else {
          // Backend returned an unsuccessful response code
          // The response body may contain clues as to what went wrong
          if (error.status === 0) {
            errorMessage = 'Could not connect to the server. Please check your network connection.';
          } else if (error.error && error.error.message) {
            // If backend sends a message property
            errorMessage = error.error.message;
          } else if (typeof error.error === 'string') {
            // If backend sends a plain text error
            errorMessage = error.error;
          } else {
            errorMessage = `Error Code: ${error.status}\nMessage: ${error.message}`;
          }
        }

        // For now, we'll log to console. Later, we'll use a toast notification service.
        console.error('HTTP Error:', errorMessage, error);
        // this.toastr.error(errorMessage, 'API Error', { closeButton: true }); // Example with ngx-toastr

        // It's important to re-throw the error so that local error handlers in components/services can also catch it if needed.
        return throwError(() => error); // Use factory function for throwError
      })
    );
  }
}