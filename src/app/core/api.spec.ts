import { HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { apiUrl, errorMessage, isApiUrl } from './api';

describe('api helpers', () => {
  const base = environment.apiBaseUrl.replace(/\/+$/, '');

  describe('apiUrl', () => {
    it('joins the base URL and path with exactly one slash', () => {
      expect(apiUrl('/orders')).toBe(`${base}/orders`);
      expect(apiUrl('orders')).toBe(`${base}/orders`);
      expect(apiUrl('//orders/5')).toBe(`${base}/orders/5`);
    });
  });

  describe('isApiUrl', () => {
    it('matches URLs under the configured API', () => {
      expect(isApiUrl(apiUrl('/auth'))).toBe(true);
      expect(isApiUrl(apiUrl('/orders/1'))).toBe(true);
    });

    it('does not match other hosts', () => {
      expect(isApiUrl('https://evil.example/api/orders')).toBe(false);
      expect(isApiUrl('/assets/logo.svg')).toBe(false);
    });
  });

  describe('errorMessage', () => {
    const httpError = (status: number, error: unknown) =>
      new HttpErrorResponse({ status, error, statusText: 'x' });

    it('explains a network/CORS failure (status 0)', () => {
      expect(errorMessage(httpError(0, null), 'fallback')).toContain('Could not reach the API');
    });

    it('uses the API message from msg, message or detail', () => {
      expect(errorMessage(httpError(401, { msg: 'Bad creds' }), 'f')).toBe('Bad creds');
      expect(errorMessage(httpError(400, { message: 'Bad input' }), 'f')).toBe('Bad input');
      expect(errorMessage(httpError(422, { detail: 'Invalid size' }), 'f')).toBe('Invalid size');
    });

    it('uses a plain-text error body', () => {
      expect(errorMessage(httpError(500, 'Server exploded'), 'f')).toBe('Server exploded');
    });

    it('falls back to the given text plus the status code', () => {
      expect(errorMessage(httpError(500, {}), 'Could not place the order.')).toBe(
        'Could not place the order. (HTTP 500)',
      );
    });

    it('falls back to the given text for non-HTTP errors', () => {
      expect(errorMessage(undefined, 'Something broke')).toBe('Something broke');
    });
  });
});
