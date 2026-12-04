import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { errorMessage } from '../../core/api';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card narrow">
      <h1>Sign in</h1>
      <p class="muted">Sign in to place a pizza order.</p>

      @if (expired) {
        <p class="alert info" role="status">Your session ended. Please sign in again.</p>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <label>
          Username
          <input formControlName="username" autocomplete="username" />
        </label>
        <label>
          Password
          <input type="password" formControlName="password" autocomplete="current-password" />
        </label>

        @if (error()) {
          <p class="alert error" role="alert">{{ error() }}</p>
        }

        <button type="submit" [disabled]="form.invalid || loading()">
          {{ loading() ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>
    </section>
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly expired = !!inject(ActivatedRoute).snapshot.queryParamMap.get('expired');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = inject(NonNullableFormBuilder).group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set(null);
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => this.router.navigate(['/order']),
      error: (err) => {
        this.loading.set(false);
        this.error.set(
          err instanceof Error && !('status' in err)
            ? err.message
            : errorMessage(err, 'Sign in failed. Check your username and password.'),
        );
      },
    });
  }
}
