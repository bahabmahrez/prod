// src/app/app.config.ts
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';

import { routes } from './app.routes';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { ErrorInterceptor } from './core/interceptors/error.interceptor';
import { AuthTokenInterceptor } from './core/interceptors/auth-token.interceptor'; // <--- IMPORT

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideAnimationsAsync(),
    provideHttpClient(withInterceptorsFromDi()), // Enables DI for existing class-based interceptors
    // Order can matter for interceptors.
    // Token interceptor usually modifies outgoing requests.
    // Error interceptor handles responses.
    { provide: HTTP_INTERCEPTORS, useClass: AuthTokenInterceptor, multi: true }, // <--- ADD
    { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true }
  ]
};