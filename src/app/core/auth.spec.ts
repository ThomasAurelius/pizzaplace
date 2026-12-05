import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { apiUrl } from './api';
import { authInterceptor } from './auth.interceptor';
import { AuthService, extractToken } from './auth.service';
import { environment } from '../../environments/environment';

describe('auth', () => {
  let http: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => http.verify());

  it('posts credentials and stores the token', () => {
    auth.login({ username: 'test', password: 'test' }).subscribe();
    const req = http.expectOne(apiUrl(environment.authPath));
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ username: 'test', password: 'test' });
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({ access_token: 'abc' });
    expect(auth.token()).toBe('abc');
    expect(auth.isLoggedIn()).toBe(true);
    expect(sessionStorage.getItem('heb.accessToken')).toBe('abc');
  });

  it('adds the bearer token to API calls', () => {
    auth.login({ username: 'test', password: 'test' }).subscribe();
    http.expectOne(apiUrl(environment.authPath)).flush({ token: 'xyz' });

    TestBed.inject(HttpClient).get(apiUrl('/orders')).subscribe();
    const req = http.expectOne(apiUrl('/orders'));
    expect(req.request.headers.get('Authorization')).toBe('Bearer xyz');
    req.flush([]);
  });

  it('does not send the token to other hosts', () => {
    auth.login({ username: 'test', password: 'test' }).subscribe();
    http.expectOne(apiUrl(environment.authPath)).flush({ token: 'xyz' });

    TestBed.inject(HttpClient).get('https://elsewhere.example/x').subscribe();
    const req = http.expectOne('https://elsewhere.example/x');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('signs out on 401', () => {
    auth.login({ username: 'test', password: 'test' }).subscribe();
    http.expectOne(apiUrl(environment.authPath)).flush({ token: 'xyz' });

    TestBed.inject(HttpClient)
      .get(apiUrl('/orders'))
      .subscribe({ error: () => undefined });
    http.expectOne(apiUrl('/orders')).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('reads common token field names', () => {
    expect(extractToken({ access_token: 'a' })).toBe('a');
    expect(extractToken({ accessToken: 'b' })).toBe('b');
    expect(extractToken({ token: 'c' })).toBe('c');
    expect(() => extractToken({})).toThrow();
  });
});
