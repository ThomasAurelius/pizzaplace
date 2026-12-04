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

Fill in the API details in both environment files:

- `src/environments/environment.development.ts` is used by `npm start`.
- `src/environments/environment.ts` is used by `npm run build`.

| Setting | Meaning |
| --- | --- |
| `apiBaseUrl` | Base URL of the API, no trailing slash, e.g. `https://example.com/api` |
| `authPath` | Login path that accepts `{ "username": "...", "password": "..." }` (default `/auth`) |
| `ordersPath` | Orders path (default `/orders`) |

The test credentials are `test` / `test`.

### Assumptions about the API (to confirm)

These are guesses until the real API docs are available. Each is marked `GUESS` in the code.

- Login returns JSON with the token in `access_token` (also accepts `accessToken` or `token`). See `extractToken` in `src/app/core/auth.service.ts`.
- API calls send `Authorization: Bearer <token>`. A 401 signs the user out.
- `POST /orders` returns the created order with an id in `Order_ID` (also accepts `id` or `order_id`). See `orderId` in `src/app/core/orders.service.ts`.
- `GET /orders` returns an array of orders, and `DELETE /orders/{id}` cancels one.

The browser calls the API directly, so the API must allow CORS from `http://localhost:4200` during development.

### Code layout

- `src/app/core/`: auth service, bearer-token interceptor, route guards, orders service.
- `src/app/features/login/`: sign-in screen.
- `src/app/features/orders/`: order form, confirmation and order list with cancel. Menu choices are in `pizza-options.ts`.
