/**
 * Shape of the API settings. Fill in the real values in
 * `environment.ts` (production build) and `environment.development.ts` (`npm start`).
 */
export interface Environment {
  production: boolean;
  /** Base URL of the pizza API, with no trailing slash, e.g. `https://example.com/api`. */
  apiBaseUrl: string;
  /** Path that accepts `{ username, password }` and returns an access token. */
  authPath: string;
  /** Path for creating (POST), listing (GET) and cancelling (DELETE `/{id}`) orders. */
  ordersPath: string;
}
