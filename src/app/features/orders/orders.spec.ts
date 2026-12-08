import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { apiUrl } from '../../core/api';
import { Order } from '../../core/orders.service';
import { Orders } from './orders';

describe('Orders', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<Orders>;
  let el: HTMLElement;
  const url = apiUrl(environment.ordersPath);

  const pizza = { Crust: 'Thin', Flavor: 'Cheese', Size: 'L', Table_No: 7 };
  const saved: Order = { ...pizza, Order_ID: 42 };

  /** Typed handle on the component's protected members. */
  const cmp = () =>
    fixture.componentInstance as unknown as {
      form: {
        setValue(v: unknown): void;
        invalid: boolean;
        controls: Record<string, { setValue(v: unknown): void; invalid: boolean }>;
      };
      submit(): void;
    };

  async function setup(existing: Order[] = []) {
    fixture = TestBed.createComponent(Orders);
    el = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne({ method: 'GET', url }).flush(existing);
    await fixture.whenStable();
  }

  async function placeOrder(response: Order | null = saved) {
    cmp().form.setValue(pizza);
    cmp().submit();
    const post = http.expectOne({ method: 'POST', url });
    post.flush(response);
    http.expectOne({ method: 'GET', url }).flush(response ? [response] : []);
    await fixture.whenStable();
    return post;
  }

  /** Clicks a Cancel button, then "Yes, cancel" in the same container. */
  async function confirmCancel(container: Element) {
    container.querySelector<HTMLButtonElement>('button.danger')!.click();
    await fixture.whenStable();
    const yes = [...container.querySelectorAll<HTMLButtonElement>('button.danger')].find((b) =>
      b.textContent?.includes('Yes, cancel'),
    )!;
    yes.click();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Orders],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  describe('form validation', () => {
    it('does not submit when fields are missing', async () => {
      await setup();
      cmp().submit();
      http.expectNone({ method: 'POST', url });
    });

    it.each([0, -3, 2.5])('rejects table number %s', async (value) => {
      await setup();
      cmp().form.setValue({ ...pizza, Table_No: value });
      expect(cmp().form.controls['Table_No'].invalid).toBe(true);
      cmp().submit();
      http.expectNone({ method: 'POST', url });
    });

    it('shows no validation messages before Place order is clicked', async () => {
      await setup();
      expect(el.querySelector('.validation-summary')).toBeNull();
      expect(el.querySelectorAll('.field-error').length).toBe(0);
    });

    it('lists every missing option when Place order is clicked on an empty form', async () => {
      await setup();
      el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
      await fixture.whenStable();

      http.expectNone({ method: 'POST', url });
      const items = [...el.querySelectorAll('.validation-summary li')].map((li) =>
        li.textContent?.trim(),
      );
      expect(items).toEqual(['Crust', 'Flavor', 'Size']);
      const errors = el.textContent ?? '';
      expect(errors).toContain('Please choose a crust.');
      expect(errors).toContain('Please choose a flavor.');
      expect(errors).toContain('Please choose a size.');
    });

    it('names only the options that are still missing', async () => {
      await setup();
      cmp().form.setValue({ ...pizza, Flavor: '', Size: '' });
      cmp().submit();
      await fixture.whenStable();

      const items = [...el.querySelectorAll('.validation-summary li')].map((li) =>
        li.textContent?.trim(),
      );
      expect(items).toEqual(['Flavor', 'Size']);
      expect(el.textContent).not.toContain('Please choose a crust.');
    });

    it('updates the messages as the user fills in the missing options', async () => {
      await setup();
      cmp().form.setValue({ ...pizza, Crust: '', Size: '' });
      cmp().submit();
      await fixture.whenStable();

      const crust = el.querySelector<HTMLSelectElement>('select[formcontrolname="Crust"]')!;
      crust.value = crust.options[1].value;
      crust.dispatchEvent(new Event('change'));
      await fixture.whenStable();
      expect(
        [...el.querySelectorAll('.validation-summary li')].map((li) => li.textContent?.trim()),
      ).toEqual(['Size']);

      el.querySelector<HTMLInputElement>('input[type="radio"]')!.click();
      await fixture.whenStable();
      expect(el.querySelector('.validation-summary')).toBeNull();
      expect(el.querySelectorAll('.field-error').length).toBe(0);
    });

    it('clears the messages after a successful order', async () => {
      await setup();
      cmp().submit();
      await fixture.whenStable();
      expect(el.querySelector('.validation-summary')).not.toBeNull();

      await placeOrder();
      expect(el.querySelector('.validation-summary')).toBeNull();
      expect(el.querySelectorAll('.field-error').length).toBe(0);
    });

    it('shows a hint under an invalid table number after submit', async () => {
      await setup();
      cmp().form.setValue({ ...pizza, Table_No: 0 });
      cmp().submit();
      await fixture.whenStable();
      expect(el.querySelector('.field-error')?.textContent).toContain('whole table number');
    });
  });

  describe('submitting', () => {
    it('POSTs Crust, Flavor, Size and an integer Table_No', async () => {
      await setup();
      cmp().form.setValue({ ...pizza, Table_No: '7' });
      cmp().submit();
      const post = http.expectOne({ method: 'POST', url });
      expect(post.request.body).toEqual(pizza);
      expect(typeof post.request.body.Table_No).toBe('number');
      post.flush(saved);
      http.expectOne({ method: 'GET', url }).flush([saved]);
    });

    it('shows a confirmation with the order details and resets the form', async () => {
      await setup();
      await placeOrder();
      const confirmation = el.querySelector('.alert.success')?.textContent ?? '';
      expect(confirmation).toContain('Order placed!');
      expect(confirmation).toContain('Order #42');
      expect(confirmation).toContain('L Thin Cheese for table 7');
      expect(cmp().form.invalid).toBe(true); // reset back to empty
    });

    it('still confirms using the submitted values when the API returns no body', async () => {
      await setup();
      await placeOrder(null);
      const confirmation = el.querySelector('.alert.success')?.textContent ?? '';
      expect(confirmation).toContain('L Thin Cheese for table 7');
      // No id means nothing to cancel from the confirmation.
      expect(el.querySelector('.alert.success button.danger')).toBeNull();
    });

    it('shows the API error and keeps the form values when submit fails', async () => {
      await setup();
      cmp().form.setValue(pizza);
      cmp().submit();
      http
        .expectOne({ method: 'POST', url })
        .flush({ msg: 'Kitchen closed' }, { status: 503, statusText: 'Unavailable' });
      await fixture.whenStable();

      expect(el.querySelector('.alert.error')?.textContent).toContain('Kitchen closed');
      expect(el.querySelector('.alert.success')).toBeNull();
      expect(cmp().form.invalid).toBe(false);
    });

    it('can dismiss the confirmation', async () => {
      await setup();
      await placeOrder();
      el.querySelector<HTMLButtonElement>('.alert.success button.ghost')!.click();
      await fixture.whenStable();
      expect(el.querySelector('.alert.success')).toBeNull();
    });
  });

  describe('cancelling', () => {
    it('cancels the just-placed order from the confirmation', async () => {
      await setup();
      await placeOrder();

      await confirmCancel(el.querySelector('.alert.success')!);
      const del = http.expectOne(`${url}/42`);
      expect(del.request.method).toBe('DELETE');
      del.flush({});
      await fixture.whenStable();

      expect(el.querySelector('.alert.success')).toBeNull();
      expect(el.textContent).toContain('Order #42 was cancelled.');
      expect(el.textContent).toContain('No orders yet.');
    });

    it('cancels an order from the list and removes only that one', async () => {
      const other: Order = { ...pizza, Flavor: 'Veggie', Order_ID: 7 };
      await setup([saved, other]);
      expect(el.querySelectorAll('.orders li').length).toBe(2);

      await confirmCancel(el.querySelectorAll('.orders li')[0]);
      http.expectOne({ method: 'DELETE', url: `${url}/42` }).flush({});
      await fixture.whenStable();

      const rows = el.querySelectorAll('.orders li');
      expect(rows.length).toBe(1);
      expect(rows[0].textContent).toContain('Veggie');
    });

    it('keeps the order and shows an error when cancel fails', async () => {
      await setup([saved]);
      await confirmCancel(el.querySelector('.orders li')!);
      http
        .expectOne({ method: 'DELETE', url: `${url}/42` })
        .flush({}, { status: 500, statusText: 'Server Error' });
      await fixture.whenStable();

      expect(el.textContent).toContain('Could not cancel order #42');
      expect(el.querySelectorAll('.orders li').length).toBe(1);
    });

    it('asks for confirmation before deleting', async () => {
      await setup([saved]);
      el.querySelector<HTMLButtonElement>('.orders li button.danger')!.click();
      await fixture.whenStable();

      http.expectNone({ method: 'DELETE' });
      expect(el.querySelector('.orders li')?.textContent).toContain('Cancel #42?');
    });

    it('keeps the order when the user backs out', async () => {
      await setup([saved]);
      el.querySelector<HTMLButtonElement>('.orders li button.danger')!.click();
      await fixture.whenStable();
      el.querySelector<HTMLButtonElement>('.orders li button.ghost')!.click();
      await fixture.whenStable();

      http.expectNone({ method: 'DELETE' });
      expect(el.querySelector('.orders li')?.textContent).not.toContain('Cancel #42?');
      expect(el.querySelectorAll('.orders li').length).toBe(1);
    });

    it('disables cancel for orders without an id', async () => {
      await setup([{ ...pizza }]);
      expect(el.querySelector<HTMLButtonElement>('.orders li button.danger')!.disabled).toBe(true);
    });
  });

  describe('orders list', () => {
    it('shows an empty state', async () => {
      await setup([]);
      expect(el.textContent).toContain('No orders yet.');
    });

    it('shows an error when orders cannot be loaded', async () => {
      fixture = TestBed.createComponent(Orders);
      el = fixture.nativeElement;
      fixture.detectChanges();
      http.expectOne({ method: 'GET', url }).flush({}, { status: 500, statusText: 'Server Error' });
      await fixture.whenStable();
      expect(el.textContent).toContain('Could not load orders.');
    });

    it('reloads when Refresh is clicked', async () => {
      await setup([]);
      el.querySelector<HTMLButtonElement>('.row.between button')!.click();
      http.expectOne({ method: 'GET', url }).flush([saved]);
      await fixture.whenStable();
      expect(el.querySelectorAll('.orders li').length).toBe(1);
    });
  });
});
