import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { apiUrl } from './api';

export interface LoginRequest {
  username: string;
  password: string;
}

/**
 * GUESS: the login response shape is not documented yet. We accept the common
 * field names below; adjust `extractToken` once the real response is known.
 */
export interface LoginResponse {
  access_token?: string;
  accessToken?: string;
  token?: string;
  [key: string]: unknown;
}

const STORAGE_KEY = 'heb.accessToken';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenSignal = signal<string | null>(sessionStorage.getItem(STORAGE_KEY));

  readonly token = this.tokenSignal.asReadonly();
  readonly isLoggedIn = computed(() => !!this.tokenSignal());

  login(credentials: LoginRequest): Observable<string> {
    return this.http.post<LoginResponse>(apiUrl(environment.authPath), credentials).pipe(
      map((res) => extractToken(res)),
      tap((token) => this.setToken(token)),
    );
  }

  logout(): void {
    this.setToken(null);
  }

  private setToken(token: string | null): void {
    if (token) sessionStorage.setItem(STORAGE_KEY, token);
    else sessionStorage.removeItem(STORAGE_KEY);
    this.tokenSignal.set(token);
  }
}

export function extractToken(res: LoginResponse | string): string {
  if (typeof res === 'string' && res) return res;
  const r = res as LoginResponse;
  const token = r?.access_token ?? r?.accessToken ?? r?.token;
  if (typeof token !== 'string' || !token) {
    throw new Error('Login succeeded but no access token was found in the response.');
  }
  return token;
}
