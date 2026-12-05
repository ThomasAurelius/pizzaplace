import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { apiUrl } from '../../core/api';
import { AuthService } from '../../core/auth.service';
import { Login } from './login';

describe('Login', () => {
  let http: HttpTestingController;
  let el: HTMLElement;
  const authUrl = apiUrl(environment.authPath);

  async function setup(queryParams: Record<string, string> = {}) {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(queryParams) } },
        },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(Login);
    el = fixture.nativeElement;
    await fixture.whenStable();
    return fixture;
  }

  function type(selector: string, value: string) {
    const input = el.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  const submitButton = () => el.querySelector<HTMLButtonElement>('button[type=submit]')!;

  afterEach(() => http.verify());

  it('disables submit until both fields are filled', async () => {
    const fixture = await setup();
    expect(submitButton().disabled).toBe(true);

    type('input[formcontrolname=username]', 'test');
    await fixture.whenStable();
    expect(submitButton().disabled).toBe(true);

    type('input[formcontrolname=password]', 'test');
    await fixture.whenStable();
    expect(submitButton().disabled).toBe(false);
  });

  it('signs in, stores the token and goes to /order', async () => {
    const fixture = await setup();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    type('input[formcontrolname=username]', 'test');
    type('input[formcontrolname=password]', 'test');
    await fixture.whenStable();
    submitButton().click();
    await fixture.whenStable();

    expect(submitButton().textContent).toContain('Signing in');
    const req = http.expectOne(authUrl);
    expect(req.request.body).toEqual({ username: 'test', password: 'test' });
    req.flush({ access_token: 'tok' });

    expect(TestBed.inject(AuthService).token()).toBe('tok');
    expect(navigate).toHaveBeenCalledWith(['/order']);
  });

  it('shows the API error message when sign-in fails', async () => {
    const fixture = await setup();
    type('input[formcontrolname=username]', 'test');
    type('input[formcontrolname=password]', 'wrong');
    await fixture.whenStable();
    submitButton().click();

    http
      .expectOne(authUrl)
      .flush({ msg: 'Bad username or password' }, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();

    expect(el.querySelector('.alert.error')?.textContent).toContain('Bad username or password');
    expect(submitButton().disabled).toBe(false);
    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(false);
  });

  it('explains when the response has no token', async () => {
    const fixture = await setup();
    type('input[formcontrolname=username]', 'test');
    type('input[formcontrolname=password]', 'test');
    await fixture.whenStable();
    submitButton().click();

    http.expectOne(authUrl).flush({ hello: 'world' });
    await fixture.whenStable();

    expect(el.querySelector('.alert.error')?.textContent).toContain('no access token');
  });

  it('shows a session-ended notice after a 401 redirect', async () => {
    await setup({ expired: '1' });
    expect(el.querySelector('.alert.info')?.textContent).toContain('session ended');
  });
});
