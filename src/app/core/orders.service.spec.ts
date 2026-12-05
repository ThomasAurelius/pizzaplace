import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { apiUrl } from './api';
import { OrdersService, orderId } from './orders.service';

describe('OrdersService', () => {
  let http: HttpTestingController;
  let service: OrdersService;
  const url = apiUrl(environment.ordersPath);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(OrdersService);
  });

  afterEach(() => http.verify());

  it('creates with POST to the orders path', () => {
    const order = { Crust: 'Thin', Flavor: 'Cheese', Size: 'M', Table_No: 3 };
    service.create(order).subscribe();
    const req = http.expectOne(url);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(order);
    req.flush({ ...order, Order_ID: 1 });
  });

  it('lists with GET', () => {
    service.list().subscribe();
    const req = http.expectOne(url);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('cancels with DELETE /orders/{id} and encodes the id', () => {
    service.cancel('a/b').subscribe();
    const req = http.expectOne(`${url}/a%2Fb`);
    expect(req.request.method).toBe('DELETE');
    req.flush({});
  });

  it('orderId reads Order_ID, id or order_id', () => {
    const base = { Crust: '', Flavor: '', Size: '', Table_No: 1 };
    expect(orderId({ ...base, Order_ID: 5 })).toBe(5);
    expect(orderId({ ...base, id: 'x' })).toBe('x');
    expect(orderId({ ...base, order_id: 9 })).toBe(9);
    expect(orderId(base)).toBeUndefined();
  });
});
