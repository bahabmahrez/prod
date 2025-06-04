import { Injectable } from '@angular/core';
import { HttpRequest, HttpHandler, HttpEvent, HttpInterceptor, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';


@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(
    private authService: AuthService,
    private router: Router,
    
  ) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401) {
          
          
          this.authService.logout(); 
          
          
          
          
        } else if (error.status === 403) {
          
          
          
          
        } else if (error.status === 0 || error.status >= 500) {
          
          
          
        } else {
          
          
          
          
        }
        return throwError(() => error);
      })
    );
  }

  
  
  
  
  
  
  
  
  
}