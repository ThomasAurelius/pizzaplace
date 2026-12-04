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
 * GUESS: the API is assumed to echo the order back with an id (and maybe a
 * timestamp). `orderId` below handles the likely id field names.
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

  create(order: NewOrder): Observable<Order> {
    return this.http.post<Order>(this.url, order);
  }

  /** GUESS: assumes GET /orders returns an array of orders. */
  list(): Observable<Order[]> {
    return this.http.get<Order[]>(this.url);
  }

  /** GUESS: assumes cancelling is DELETE /orders/{id}. */
  cancel(id: number | string): Observable<unknown> {
    return this.http.delete(`${this.url}/${encodeURIComponent(String(id))}`);
  }
}
