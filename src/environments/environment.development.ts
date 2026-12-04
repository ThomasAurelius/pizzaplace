import { Environment } from './environment.model';

// Development settings (used by `npm start` / `ng serve`).
// TODO(Thomas): replace the placeholder values with the real API details.
export const environment: Environment = {
  production: false,
  apiBaseUrl: 'https://YOUR-API-HOST/api',
  authPath: '/auth', // GUESS: confirm the real login path
  ordersPath: '/orders',
};
