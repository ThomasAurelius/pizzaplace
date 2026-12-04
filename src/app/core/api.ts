import { environment } from '../../environments/environment';

/** Joins the configured base URL with a path. */
export function apiUrl(path: string): string {
  return `${environment.apiBaseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}

/** True when a request URL targets the configured API (so it should carry the token). */
export function isApiUrl(url: string): boolean {
  return url.startsWith(environment.apiBaseUrl.replace(/\/+$/, ''));
}

/** Turns an HTTP error into a short message for the UI. */
export function errorMessage(err: unknown, fallback: string): string {
  const e = err as { status?: number; error?: unknown; message?: string };
  if (e?.status === 0) {
    return 'Could not reach the API. Check apiBaseUrl in src/environments and CORS.';
  }
  const body = e?.error as { msg?: string; message?: string; detail?: string } | string | undefined;
  if (typeof body === 'string' && body.trim()) return body;
  if (body && typeof body === 'object') {
    const msg = body.msg ?? body.message ?? body.detail;
    if (msg) return msg;
  }
  return e?.status ? `${fallback} (HTTP ${e.status})` : fallback;
}
