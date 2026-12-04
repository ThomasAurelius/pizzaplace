import { Environment } from './environment.model';

// Development settings (used by `npm start` / `ng serve`).
//
// `apiBaseUrl` is the relative path `/api`, so the browser only talks to the
// Angular dev server (no CORS). The dev server forwards `/api/*` to the real
// API with the `/api` prefix removed; set the API's address in `proxy.conf.json`
// ("target", default http://127.0.0.1:5000).
// Example: /api/auth -> http://127.0.0.1:5000/auth
export const environment: Environment = {
  production: false,
  apiBaseUrl: '/api',
  authPath: '/auth',
  ordersPath: '/orders',
};
