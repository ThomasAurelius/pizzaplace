import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { authGuard, guestGuard } from './auth.guard';

describe('route guards', () => {
  const run = (guard: typeof authGuard) =>
    TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
  });

  const asUrl = (result: unknown) => TestBed.inject(Router).serializeUrl(result as UrlTree);

  it('authGuard sends signed-out users to /login', () => {
    const result = run(authGuard);
    expect(result).toBeInstanceOf(UrlTree);
    expect(asUrl(result)).toBe('/login');
  });

  it('authGuard lets signed-in users through', () => {
    sessionStorage.setItem('heb.accessToken', 'tok');
    expect(run(authGuard)).toBe(true);
  });

  it('guestGuard lets signed-out users see the login page', () => {
    expect(run(guestGuard)).toBe(true);
  });

  it('guestGuard sends signed-in users to /order', () => {
    sessionStorage.setItem('heb.accessToken', 'tok');
    expect(asUrl(run(guestGuard))).toBe('/order');
  });
});
