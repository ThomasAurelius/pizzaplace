# HEB Pizza Ordering App

An Angular single-page app for ordering pizza at a restaurant table. A user signs in, builds a pizza (crust, flavor, size, table number), submits it to the API, sees a confirmation, and can cancel orders.

Built with Angular 22 using standalone components, signals, reactive forms, a functional HTTP interceptor and route guards, with TypeScript strict mode. Unit tests run on Vitest, linting on ESLint (angular-eslint) and formatting on Prettier. GitHub Actions runs all of them on every pull request.

> **Note about the API:** the original hosted API at `https://order-pizza-api.herokuapp.com/api` no longer works (Heroku reports that no app is found at that address). To demonstrate the application, it is set up to run against a **local backend server at `http://127.0.0.1:5000`**. Get the backend and its setup steps from the [order-pizza-api repository](https://github.com/ryan-jeffords-heb/order-pizza-api/blob/main/README.md), then see [Running the application](#running-the-application).

## Contents

- [Features](#features)
- [Prerequisites](#prerequisites)
- [Install dependencies](#install-dependencies)
- [Running the application](#running-the-application)
- [Configuration](#configuration)
- [API calls](#api-calls)
- [How the app works](#how-the-app-works)
- [Unit tests](#unit-tests)
- [Project structure](#project-structure)
- [Scripts](#scripts)
- [Troubleshooting](#troubleshooting)

## Features

1. **Login screen** that takes a username and password and gets an access token from the API. The test credentials are `test` / `test`.
2. **Order form** for Crust (string), Flavor (string), Size (string) and Table_No (integer), with validation.
3. **Submit** of the pizza to the `/orders` endpoint.
4. **Confirmation** shown in the UI after a successful order.
5. **Cancel** an order with a delete call, either from the confirmation or from the list of orders. Cancel asks "Yes, cancel / Keep" first, so one stray click can't delete an order.

The app also keeps you signed in for the browser session, signs you out when the token is rejected, and has a sign-out button.

## Prerequisites

- **Node.js** `^22.22.3`, `^24.15.0` or `>=26.0.0`
- **npm** 10 or later (bundled with Node)
- **The pizza API backend** ([order-pizza-api](https://github.com/ryan-jeffords-heb/order-pizza-api/blob/main/README.md)) running locally at `http://127.0.0.1:5000`. It must expose `POST /api/auth`, `GET`/`POST /api/orders` and `DELETE /api/orders/{id}`.

You don't need the Angular CLI installed globally. The npm scripts use the project's local copy.

## Install dependencies

From the project root:

```sh
npm ci
```

`npm ci` installs the exact versions in `package-lock.json`. Use `npm install` instead only if you mean to update the lock file.

## Running the application

0. ## I had to replace the requirements.txt text of the backend application with this to get it to run:

```attrs==22.1.0
certifi==2022.9.24
charset-normalizer==2.1.1
click==8.1.3
clickclick==20.10.2
connexion==2.14.1
Flask==2.2.2
Flask-Cors==3.0.10
Flask-JWT-Extended==4.4.4
flask-marshmallow==0.14.0
Flask-SQLAlchemy==3.0.0
greenlet>=3.3.0,<4.0
gunicorn==20.1.0
idna==3.4
inflection==0.5.1
itsdangerous==2.1.2
Jinja2==3.1.2
jsonschema==4.16.0
MarkupSafe==2.1.1
marshmallow==3.18.0
marshmallow-sqlalchemy==0.28.1
packaging>=24.0
PyJWT==2.5.0
pyparsing==3.0.9
pyrsistent==0.18.1
PyYAML==6.0.4
requests==2.28.1
six==1.16.0
SQLAlchemy==1.4.41
swagger-ui-bundle==0.0.9
tornado==6.2
urllib3==1.26.12
Werkzeug==2.2.2
```

1. **Start the backend** ([setup instructions](https://github.com/ryan-jeffords-heb/order-pizza-api/blob/main/README.md)) so that it listens on `http://127.0.0.1:5000`. Check it with:

   ```sh
   curl -i -X POST http://127.0.0.1:5000/api/auth \
     -H "Content-Type: application/json" \
     -d '{"username":"test","password":"test"}'
   ```

   You should get back JSON with an access token.

2. **Start the Angular dev server:**

   ```sh
   npm start
   ```

3. **Open** http://localhost:4200/ and sign in with `test` / `test`.

### Why there's a proxy

The backend doesn't send CORS headers, so a browser on `http://localhost:4200` isn't allowed to call `http://127.0.0.1:5000` directly. To get around this, the app calls same-origin URLs under `/api`, and the Angular dev server forwards them to the backend using `proxy.conf.json`:

```
Browser  ->  http://localhost:4200/api/auth  ->  (dev-server proxy)  ->  http://127.0.0.1:5000/api/auth
```

The proxy config is only read when the dev server starts, so restart `npm start` after you change it.

### Production build

```sh
npm run build
```

The output goes to `dist/heb/browser/`. The production build doesn't use the dev proxy, so before you deploy:

- set `apiBaseUrl` in `src/environments/environment.ts` to the API's real URL, and
- either serve the app from the same origin as the API or enable CORS on the API.

## Configuration

API settings live in Angular environment files:

| File                                          | Used by                                              |
| --------------------------------------------- | ---------------------------------------------------- |
| `src/environments/environment.development.ts` | `npm start` (`ng serve`)                             |
| `src/environments/environment.ts`             | `npm run build` (production)                         |
| `proxy.conf.json`                             | Dev server only: where `/api` requests are forwarded |

| Setting      | Development value | Meaning                                             |
| ------------ | ----------------- | --------------------------------------------------- |
| `apiBaseUrl` | `/api`            | Base URL for every API call, with no trailing slash |
| `authPath`   | `/auth`           | Login endpoint, relative to `apiBaseUrl`            |
| `ordersPath` | `/orders`         | Orders endpoint, relative to `apiBaseUrl`           |

To point development at a different backend, change `"target"` in `proxy.conf.json` and restart `npm start`.

## API calls

All paths are shown as the browser calls them in development, and as the backend receives them.

Every request except login carries the header `Authorization: Bearer <access token>`.

### `POST /api/auth`: sign in

Request:

```json
{ "username": "test", "password": "test" }
```

Response: JSON that contains the token. The app reads `access_token`, and also accepts `accessToken` or `token`.

```json
{ "access_token": "eyJhbGciOi..." }
```

The token is stored in `sessionStorage` under `heb.accessToken`. A non-2xx response shows the API's error message (`msg`, `message` or `detail`) on the login screen.

### `POST /api/orders`: place an order

Request:

```json
{ "Crust": "Thin", "Flavor": "Pepperoni", "Size": "L", "Table_No": 12 }
```

`Table_No` is always sent as an integer. Response: the created order, ideally with its id. The app reads `Order_ID`, and also accepts `id` or `order_id`.

```json
{
  "Crust": "Thin",
  "Flavor": "Pepperoni",
  "Size": "L",
  "Table_No": 12,
  "Order_ID": 1,
  "Timestamp": "..."
}
```

If the response body is empty, the confirmation still shows what was submitted, but there's no Cancel button because there's no id.

### `GET /api/orders`: list orders

Response: an array of orders in the same shape as above. The list is loaded when the order page opens, after each new order, and when you click **Refresh**.

### `DELETE /api/orders/{id}`: cancel an order

No request body. Any 2xx response counts as success, and the order is removed from the list.

### Errors

| Situation                                                            | What the user sees                                                                    |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `401` on any call except login                                       | Signed out, sent to the login page with "Your session ended"                          |
| Network failure or CORS block (status `0`)                           | "Could not reach the API. Check apiBaseUrl in src/environments and CORS."             |
| Other error with a JSON `msg` / `message` / `detail`, or a text body | That message                                                                          |
| Other error with no message                                          | A fallback message with the HTTP status, e.g. "Could not place the order. (HTTP 500)" |

## How the app works

### Routes (`src/app/app.routes.ts`)

| Path       | Component | Guard        | Notes                                 |
| ---------- | --------- | ------------ | ------------------------------------- |
| `/login`   | `Login`   | `guestGuard` | Signed-in users are sent to `/order`  |
| `/order`   | `Orders`  | `authGuard`  | Signed-out users are sent to `/login` |
| `''`, `**` |           |              | Redirect to `/order`                  |

Both pages are lazy-loaded.

### Core services and functions (`src/app/core/`)

| File                  | Export                             | What it does                                                                                                                                              |
| --------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `api.ts`              | `apiUrl(path)`                     | Joins `apiBaseUrl` and a path with exactly one `/`.                                                                                                       |
|                       | `isApiUrl(url)`                    | True if a URL points at the configured API. Used so the token is never sent to other hosts.                                                               |
|                       | `errorMessage(err, fallback)`      | Turns an HTTP error into a short message for the user (see the errors table above).                                                                       |
| `auth.service.ts`     | `AuthService.login(credentials)`   | Calls `POST {authPath}`, pulls out the token, and stores it.                                                                                              |
|                       | `AuthService.logout()`             | Clears the token.                                                                                                                                         |
|                       | `AuthService.token` / `isLoggedIn` | Read-only signals with the current token and whether a user is signed in.                                                                                 |
|                       | `extractToken(response)`           | Finds the token in `access_token`, `accessToken`, `token` or a plain string, and throws if none is found.                                                 |
| `auth.interceptor.ts` | `authInterceptor`                  | Adds `Authorization: Bearer <token>` to API requests (not to login or other hosts). On a `401` it signs the user out and redirects to `/login?expired=1`. |
| `auth.guard.ts`       | `authGuard`                        | Only lets signed-in users through.                                                                                                                        |
|                       | `guestGuard`                       | Keeps signed-in users off the login page.                                                                                                                 |
| `orders.service.ts`   | `OrdersService.create(order)`      | `POST {ordersPath}`                                                                                                                                       |
|                       | `OrdersService.list()`             | `GET {ordersPath}`                                                                                                                                        |
|                       | `OrdersService.cancel(id)`         | `DELETE {ordersPath}/{id}`, with the id URL-encoded                                                                                                       |
|                       | `orderId(order)`                   | Reads the order's id from `Order_ID`, `id` or `order_id`.                                                                                                 |

### Components (`src/app/features/`)

- **`login/login.ts`: `Login`.** Reactive form with required username and password. While signing in it shows "Signing in…" and disables the button. On success it goes to `/order`, and on failure it shows the error.
- **`orders/orders.ts` + `orders.html`: `Orders`.**
  - **Form:** Crust and Flavor are dropdowns, Size is a set of radio "chips", and Table_No is a number input that must be a whole number of 1 or more.
  - **`submit()`:** validates the form, sends the order, shows the confirmation, resets the form and reloads the list.
  - **`askCancel(order)` / `keepOrder()`:** the first click on Cancel shows a "Yes, cancel / Keep" prompt, and Keep backs out.
  - **`cancel(order)`:** runs after "Yes, cancel". It deletes the order, removes it from the list, clears the confirmation if it was that order, and shows "Order #N was cancelled."
  - **`refresh()`:** reloads the list.
  - **`dismissConfirmation()`:** hides the confirmation.
- **`orders/pizza-options.ts`.** The crust, flavor and size choices. Edit this file to change the menu.
- **`app.ts` / `app.html`: `App`.** The header with a **Sign out** button, and the router outlet.

## Unit tests

Run the whole suite once:

```sh
npm test -- --watch=false
```

Or run `npm test` to re-run the tests when files change. Tests use Vitest with jsdom through Angular's `@angular/build:unit-test` builder. All HTTP calls are mocked with `HttpTestingController`, so no backend is needed.

There are 46 tests in 7 files:

| File                                     | What it covers                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/app.spec.ts`                    | App shell renders, and there's no Sign out button when signed out.                                                                                                                                                                                                                                                                                                                                                    |
| `src/app/core/api.spec.ts`               | `apiUrl` slash handling. `isApiUrl` rejects other hosts. `errorMessage` handles status 0, `msg`/`message`/`detail`, text bodies and fallbacks.                                                                                                                                                                                                                                                                        |
| `src/app/core/auth.spec.ts`              | Login posts credentials and stores the token. The bearer header goes only to API URLs and not to the login call or other hosts. A 401 signs the user out. `extractToken` handles each field name.                                                                                                                                                                                                                     |
| `src/app/core/auth.guard.spec.ts`        | `authGuard` and `guestGuard` for signed-in and signed-out users.                                                                                                                                                                                                                                                                                                                                                      |
| `src/app/core/orders.service.spec.ts`    | POST, GET and DELETE go to the right URLs with the right bodies. The id is URL-encoded. `orderId` fallbacks work.                                                                                                                                                                                                                                                                                                     |
| `src/app/features/login/login.spec.ts`   | The button is disabled until both fields are filled. A successful sign-in stores the token and navigates. API errors are shown. A missing token is explained. The session-ended notice appears.                                                                                                                                                                                                                       |
| `src/app/features/orders/orders.spec.ts` | Validation (empty form, table numbers of 0, negative or decimal). `Table_No` is sent as an integer. Confirmation contents. An empty response body is handled. A submit error keeps the form. Dismissing the confirmation. Cancel asks for confirmation and Keep backs out. Cancelling from the confirmation and from the list. A failed cancel. Orders without an id. The list's empty state, load error and refresh. |

## Project structure

```
.
├── proxy.conf.json                 # dev-server proxy: /api -> http://127.0.0.1:5000
├── angular.json                    # Angular workspace config (serve uses proxy.conf.json)
├── package.json
└── src
    ├── environments/
    │   ├── environment.model.ts    # shape of the settings
    │   ├── environment.development.ts
    │   └── environment.ts          # production
    ├── styles.css                  # global styles
    └── app/
        ├── app.ts / app.html       # shell: header + router outlet
        ├── app.config.ts           # router, HttpClient + interceptor
        ├── app.routes.ts
        ├── core/                   # api helpers, auth, guards, orders service (+ specs)
        └── features/
            ├── login/              # sign-in screen (+ spec)
            └── orders/             # order form, confirmation, list (+ spec)
```

## Scripts

| Command                | What it does                                              |
| ---------------------- | --------------------------------------------------------- |
| `npm ci`               | Install dependencies from the lock file                   |
| `npm start`            | Dev server at http://localhost:4200 with the API proxy    |
| `npm run build`        | Production build to `dist/heb/`                           |
| `npm run watch`        | Development build in watch mode                           |
| `npm test`             | Unit tests in watch mode (`-- --watch=false` to run once) |
| `npm run lint`         | ESLint (angular-eslint) on all TypeScript and templates   |
| `npm run format`       | Format everything with Prettier                           |
| `npm run format:check` | Check formatting without changing files                   |

### Continuous integration

`.github/workflows/ci.yml` runs on every pull request and every push to `main`. It installs with `npm ci`, then runs the format check, lint, the unit tests and a production build. Any failure fails the check.

## Troubleshooting

| Symptom                                                                     | Cause and fix                                                                                                                         |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| CORS error mentioning `127.0.0.1:5000` or Heroku                            | The browser is calling the API directly. Make sure `apiBaseUrl` in `environment.development.ts` is `/api`, then restart `npm start`.  |
| `POST http://localhost:4200/api/auth 404`, response "Cannot POST /api/auth" | The dev server isn't proxying. Stop `npm start` completely and start it again.                                                        |
| `404 (NOT FOUND)` from Flask                                                | The request reached the backend, but on a path it doesn't have. Check the backend's routes (`flask routes`) and the proxy `"target"`. |
| "Could not reach the API"                                                   | The backend isn't running on `127.0.0.1:5000`, or the proxy target is wrong.                                                          |
| Sent back to login with "Your session ended"                                | The API rejected the token (401). Sign in again.                                                                                      |

## AI Usage

Claude Code was used for most of the Angular work; GitHub Copilot was used for Pr review and initiating the repository. Claude was chosen, mostly because I have the most experience with it, as I have seen better results when comparing Claude to ChatGPT when using them side by side.
