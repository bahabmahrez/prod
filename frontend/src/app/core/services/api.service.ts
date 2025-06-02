// src/app/core/services/api.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment'; // Check path

@Injectable({
  providedIn: 'root' // This makes the service a singleton available application-wide
})
export class ApiService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    // We will add token retrieval here later for authenticated requests
    let headers = new HttpHeaders();
    headers = headers.set('Content-Type', 'application/json');
    // Example for adding a token, we'll refine this in Auth phase
    // const token = localStorage.getItem('authToken');
    // if (token) {
    //   headers = headers.set('Authorization', `Bearer ${token}`);
    // }
    return headers;
  }

  get<T>(path: string, params: HttpParams = new HttpParams()): Observable<T> {
    return this.http.get<T>(`${this.apiUrl}${path}`, { headers: this.getHeaders(), params });
  }

  post<T>(path: string, body: object = {}): Observable<T> {
    return this.http.post<T>(`${this.apiUrl}${path}`, JSON.stringify(body), { headers: this.getHeaders() });
  }

  // For multipart/form-data (like file uploads)
  postMultipart<T>(path: string, formData: FormData): Observable<T> {
    // For multipart, Content-Type is usually set by the browser along with the boundary
    // So we might not need to explicitly set 'Content-Type': 'multipart/form-data'
    // but we need to ensure the Authorization token is still passed if required.
    let headers = new HttpHeaders();
    // const token = localStorage.getItem('authToken');
    // if (token) {
    //  headers = headers.set('Authorization', `Bearer ${token}`);
    // }
    return this.http.post<T>(`${this.apiUrl}${path}`, formData, { headers });
  }

  put<T>(path: string, body: object = {}): Observable<T> {
    return this.http.put<T>(`${this.apiUrl}${path}`, JSON.stringify(body), { headers: this.getHeaders() });
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(`${this.apiUrl}${path}`, { headers: this.getHeaders() });
  }
}