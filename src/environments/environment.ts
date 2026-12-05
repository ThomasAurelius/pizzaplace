import { Environment } from './environment.model';

// Production settings (used by `npm run build`).

export const environment: Environment = {
  production: false,
  apiBaseUrl: '/api',
  authPath: '/auth',
  ordersPath: '/orders',
};
