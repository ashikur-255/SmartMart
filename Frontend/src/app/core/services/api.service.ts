import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {

  private base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  private handleError<T>(operation: string) {
    return (error: any): Observable<T> => {
      console.error(`${operation} failed`, error);
      
      let errorMessage = 'Backend connection failed. Please start the API server.';
      if (error.error?.message) {
        errorMessage = error.error.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      return throwError(() => new Error(errorMessage));
    };
  }

  // ✅ GET with query parameters support
  get<T>(url: string, params?: any): Observable<T> {
    console.log(`📤 GET ${this.base}/${url}`, params);
    
    // Convert params object to HttpParams
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach(key => {
        const value = params[key];
        // ✅ Skip undefined, null, empty string
        if (value !== undefined && value !== null && value !== '') {
          httpParams = httpParams.set(key, value);
        }
      });
    }
    
    return this.http.get<T>(`${this.base}/${url}`, { params: httpParams })
      .pipe(catchError(this.handleError<T>('GET')));
  }

  post<T>(url: string, body: any): Observable<T> {
    console.log(`📤 POST ${this.base}/${url}`, body);
    return this.http.post<T>(`${this.base}/${url}`, body)
      .pipe(catchError(this.handleError<T>('POST')));
  }

  put<T>(url: string, body: any): Observable<T> {
    console.log(`📤 PUT ${this.base}/${url}`, body);
    return this.http.put<T>(`${this.base}/${url}`, body)
      .pipe(catchError(this.handleError<T>('PUT')));
  }

  patch<T>(url: string, body?: any): Observable<T> {
    console.log(`📤 PATCH ${this.base}/${url}`, body);
    return this.http.patch<T>(`${this.base}/${url}`, body ?? {})
      .pipe(catchError(this.handleError<T>('PATCH')));
  }

  delete<T>(url: string): Observable<T> {
    console.log(`📤 DELETE ${this.base}/${url}`);
    return this.http.delete<T>(`${this.base}/${url}`)
      .pipe(catchError(this.handleError<T>('DELETE')));
  }
}