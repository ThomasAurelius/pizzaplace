import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiUrl } from '../../core/api';
import { Orders } from './orders';

describe('Orders', () => {
  let http: HttpTestingController;
  const url = apiUrl('/orders');

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Orders],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('submits the order, shows a confirmation, and can cancel it', async () => {
    const fixture = TestBed.createComponent(Orders);
    fixture.detectChanges();
    http.expectOne({ method: 'GET', url }).flush([]);

    const cmp = fixture.componentInstance as unknown as {
      form: { setValue(v: unknown): void };
      submit(): void;
    };
    cmp.form.setValue({ Crust: 'Thin', Flavor: 'Cheese', Size: 'L', Table_No: 7 });
    cmp.submit();

    const post = http.expectOne({ method: 'POST', url });
    expect(post.request.body).toEqual({ Crust: 'Thin', Flavor: 'Cheese', Size: 'L', Table_No: 7 });
    post.flush({ Crust: 'Thin', Flavor: 'Cheese', Size: 'L', Table_No: 7, Order_ID: 42 });
    http.expectOne({ method: 'GET', url }).flush([
      { Crust: 'Thin', Flavor: 'Cheese', Size: 'L', Table_No: 7, Order_ID: 42 },
    ]);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.alert.success')?.textContent).toContain('Order #42');

    const cancelBtn = el.querySelector<HTMLButtonElement>('.alert.success button.danger')!;
    cancelBtn.click();
    const del = http.expectOne(`${url}/42`);
    expect(del.request.method).toBe('DELETE');
    del.flush({});
    await fixture.whenStable();

    expect(el.querySelector('.alert.success')).toBeNull();
    expect(el.textContent).toContain('Order #42 was cancelled.');
    expect(el.textContent).toContain('No orders yet.');
  });

  it('does not submit an incomplete form', () => {
    const fixture = TestBed.createComponent(Orders);
    fixture.detectChanges();
    http.expectOne({ method: 'GET', url }).flush([]);
    (fixture.componentInstance as unknown as { submit(): void }).submit();
    http.expectNone({ method: 'POST', url });
  });
});
