import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { apiUrl } from './api';

/** Body sent to POST /orders. Field names follow the brief exactly. */
export interface NewOrder {
  Crust: string;
  Flavor: string;
  Size: string;
  Table_No: number;
}

/**
 * An order as returned by the order-pizza-api backend, e.g.
 * `{ "Crust": "THIN", "Flavor": "CHEESE", "Order_ID": 2, "Size": "S",
 *    "Table_No": 5, "Timestamp": "2018-12-12T13:42:13.704148+00:00" }`.
 * `id` / `order_id` are tolerated as fallbacks by `orderId()`.
 */
export interface Order extends NewOrder {
  Order_ID?: number | string;
  id?: number | string;
  Timestamp?: string;
  [key: string]: unknown;
}

export function orderId(order: Order): number | string | undefined {
  return order.Order_ID ?? order.id ?? (order['order_id'] as number | string | undefined);
}

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly url = apiUrl(environment.ordersPath);

  /** `POST /api/orders` (bearer token required). Returns the created order. */
  create(order: NewOrder): Observable<Order> {
    return this.http.post<Order>(this.url, order);
  }

  /** `GET /api/orders`: returns an array of all orders. */
  list(): Observable<Order[]> {
    return this.http.get<Order[]>(this.url);
  }

  /** `DELETE /api/orders/{Order_ID}`: cancels one order. */
  cancel(id: number | string): Observable<unknown> {
    return this.http.delete(`${this.url}/${encodeURIComponent(String(id))}`);
  }
}
