import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorMessage } from '../../core/api';
import { NewOrder, Order, OrdersService, orderId } from '../../core/orders.service';
import { CRUSTS, FLAVORS, SIZES } from './pizza-options';

@Component({
  selector: 'app-orders',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './orders.html',
})
export class Orders implements OnInit {
  private readonly orders = inject(OrdersService);

  protected readonly crusts = CRUSTS;
  protected readonly flavors = FLAVORS;
  protected readonly sizes = SIZES;
  protected readonly orderId = orderId;

  protected readonly submitting = signal(false);
  protected readonly submitError = signal<string | null>(null);
  protected readonly confirmation = signal<Order | null>(null);

  protected readonly list = signal<Order[]>([]);
  protected readonly listLoading = signal(false);
  protected readonly listError = signal<string | null>(null);
  protected readonly cancelling = signal<number | string | null>(null);
  /** Id of the order whose Cancel was clicked and is waiting for "Yes, cancel". */
  protected readonly confirmingCancel = signal<number | string | null>(null);
  protected readonly notice = signal<string | null>(null);

  protected readonly form = inject(NonNullableFormBuilder).group({
    Crust: ['', Validators.required],
    Flavor: ['', Validators.required],
    Size: ['', Validators.required],
    Table_No: [1, [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)]],
  });

  ngOnInit(): void {
    this.refresh();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const order: NewOrder = { ...raw, Table_No: Math.trunc(Number(raw.Table_No)) };

    this.submitting.set(true);
    this.submitError.set(null);
    this.notice.set(null);
    this.orders.create(order).subscribe({
      next: (created) => {
        this.submitting.set(false);
        // Fall back to what we sent if the API returns an empty body.
        this.confirmation.set({ ...order, ...(created ?? {}) });
        this.form.reset();
        this.refresh();
      },
      error: (err) => {
        this.submitting.set(false);
        this.submitError.set(errorMessage(err, 'Could not place the order.'));
      },
    });
  }

  /** First click on Cancel: ask the user to confirm before deleting. */
  askCancel(order: Order): void {
    const id = orderId(order);
    if (id === undefined) return;
    this.notice.set(null);
    this.confirmingCancel.set(id);
  }

  keepOrder(): void {
    this.confirmingCancel.set(null);
  }

  /** Confirmed cancel: deletes the order. */
  cancel(order: Order): void {
    const id = orderId(order);
    if (id === undefined) return;
    this.confirmingCancel.set(null);
    this.cancelling.set(id);
    this.notice.set(null);
    this.orders.cancel(id).subscribe({
      next: () => {
        this.cancelling.set(null);
        if (this.confirmation() && orderId(this.confirmation()!) === id) {
          this.confirmation.set(null);
        }
        this.list.update((orders) => orders.filter((o) => orderId(o) !== id));
        this.notice.set(`Order #${id} was cancelled.`);
      },
      error: (err) => {
        this.cancelling.set(null);
        this.notice.set(errorMessage(err, `Could not cancel order #${id}.`));
      },
    });
  }

  refresh(): void {
    this.listLoading.set(true);
    this.listError.set(null);
    this.orders.list().subscribe({
      next: (orders) => {
        this.listLoading.set(false);
        this.list.set(Array.isArray(orders) ? orders : []);
      },
      error: (err) => {
        this.listLoading.set(false);
        this.listError.set(errorMessage(err, 'Could not load orders.'));
      },
    });
  }

  dismissConfirmation(): void {
    this.confirmation.set(null);
  }
}
