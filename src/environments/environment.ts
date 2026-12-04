import { Environment } from './environment.model';

// Production settings (used by `npm run build`).
// TODO(Thomas): replace the placeholder values with the real API details.
export const environment: Environment = {
  production: true,
  apiBaseUrl: 'https://YOUR-API-HOST/api',
  authPath: '/auth', // GUESS: confirm the real login path
  ordersPath: '/orders',
};
