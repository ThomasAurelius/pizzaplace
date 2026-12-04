import { Environment } from './environment.model';

// Development settings (used by `npm start` / `ng serve`).

export const environment: Environment = {
  production: false,
  apiBaseUrl: 'http://127.0.0.1:5000',
  authPath: '/auth', 
  ordersPath: '/orders',
};
