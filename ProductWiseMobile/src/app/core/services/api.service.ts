import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  private formatErrors(error: any) {
    // You can customize error handling here
    // console.error('ApiService Error:', error);
    return throwError(() => error); // Pass the error along
  }

  get<T>(path: string, params: HttpParams = new HttpParams()): Observable<T> {
    return this.http.get<T>(`${this.apiUrl}${path}`, { params })
      .pipe(catchError(this.formatErrors));
  }

  put<T>(path: string, body: object = {}): Observable<T> {
    return this.http.put<T>(
      `${this.apiUrl}${path}`,
      JSON.stringify(body),
      { headers: this.getJsonHeaders() }
    ).pipe(catchError(this.formatErrors));
  }

  post<T>(path: string, body: object = {}, options?: { headers?: HttpHeaders, observe?: 'response' }): Observable<any> {
    const requestOptions: any = { headers: this.getJsonHeaders() };
    if (options?.observe) {
     requestOptions.observe = options.observe;
    }
    if (options?.headers) { // Allow overriding headers completely if provided
      requestOptions.headers = options.headers;
    }

    return this.http.post<T>(
      `${this.apiUrl}${path}`,
      // If custom headers are passed (e.g. for FormData), don't stringify
      (options?.headers && options.headers.get('Content-Type') !== 'application/json') ? body : JSON.stringify(body),
      requestOptions
    ).pipe(catchError(this.formatErrors));
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(
      `${this.apiUrl}${path}`
    ).pipe(catchError(this.formatErrors));
  }

  private getJsonHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });
  }
}