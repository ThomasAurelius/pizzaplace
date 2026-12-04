# HEB
Coding Challenge.

## Getting started

Install Node.js ^22.22.3, ^24.15.0, or >=26.0.0, then install dependencies:

```sh
npm ci
```

Start the development server with `npm start` and open http://localhost:4200/.

## Build and test

- `npm run build` creates a production build in `dist/heb/`.
- `npm test -- --watch=false` runs the unit tests once.

## Pizza ordering app

Sign in, build a pizza (Crust, Flavor, Size, Table_No), submit it to `/orders`, see a confirmation, and cancel orders.

### Configure the API

**Local development (`npm start`)** goes through the Angular dev-server proxy, so the browser never makes a cross-origin call and CORS doesn't come into it.

- `src/environments/environment.development.ts` uses `apiBaseUrl: '/api'`.
- `proxy.conf.json` forwards `/api/*` to the real API with the `/api` prefix removed. For example, `/api/auth` goes to `http://127.0.0.1:5000/auth`.
- If the API runs somewhere else, change `"target"` in `proxy.conf.json` and restart `npm start`.

**Production build (`npm run build`)** uses `src/environments/environment.ts`. Set `apiBaseUrl` to the API's full URL there. The API then has to allow CORS from wherever the app is hosted, or be served from the same origin.

| Setting | Meaning |
| --- | --- |
| `apiBaseUrl` | Base URL of the API with no trailing slash (`/api` in development) |
| `authPath` | Login path that accepts `{ "username": "...", "password": "..." }` (default `/auth`) |
| `ordersPath` | Orders path (default `/orders`) |

The test credentials are `test` / `test`.

### Assumptions about the API (to confirm)

These are guesses until the real API docs are available. Each is marked `GUESS` in the code.

- Login returns JSON with the token in `access_token` (also accepts `accessToken` or `token`). See `extractToken` in `src/app/core/auth.service.ts`.
- API calls send `Authorization: Bearer <token>`. A 401 signs the user out.
- `POST /orders` returns the created order with an id in `Order_ID` (also accepts `id` or `order_id`). See `orderId` in `src/app/core/orders.service.ts`.
- `GET /orders` returns an array of orders, and `DELETE /orders/{id}` cancels one.


### Code layout

- `src/app/core/`: auth service, bearer-token interceptor, route guards, orders service.
- `src/app/features/login/`: sign-in screen.
- `src/app/features/orders/`: order form, confirmation and order list with cancel. Menu choices are in `pizza-options.ts`.
