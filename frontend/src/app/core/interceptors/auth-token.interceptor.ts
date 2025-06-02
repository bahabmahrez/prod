// src/app/core/interceptors/auth-token.interceptor.ts
import { Injectable, inject } from '@angular/core';
import {
  HttpEvent,
  HttpInterceptor,
  HttpHandler,
  HttpRequest
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth.service'; // Adjust path if needed

@Injectable()
export class AuthTokenInterceptor implements HttpInterceptor {
  private authService = inject(AuthService);

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const authToken = this.authService.getToken();

    // Clone the request to add the new header.
    // We only add the token for requests to our API URL and if the token exists.
    // We should also avoid adding it to auth routes like login/register if they don't need it
    // (though backend usually just ignores unexpected auth headers on public routes).
    // A more sophisticated check could be to exclude specific paths.
    if (authToken && req.url.startsWith(this.authService.getApiUrl())) { // Assuming AuthService has a getter for apiUrl
      const authReq = req.clone({
        setHeaders: {
          Authorization: `Bearer ${authToken}`
        }
      });
      return next.handle(authReq);
    }

    // For requests not to our API or if no token, pass them through unmodified.
    return next.handle(req);
  }
}