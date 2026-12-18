<p align="center">
  <img src="./public/logo.png" alt="QueueLess logo" width="180" />
</p>

# QueueLess — Frontend

QueueLess turns crowded physical lines into live digital tickets for clinics, banks and service centres. Customers join a queue from their phone and track their place in real time, counter staff call the next visitor with one click, and organisation admins manage services, counters, staff and daily queue numbers.

This repository contains the **React + Vite frontend**. All data comes from the [QueueLess FastAPI backend](https://github.com/gachu-oss/QUEUELESS-backend) and its Supabase database. There is no mock data in the app.

![QueueLess landing page](docs/screenshots/landing.png)

---

## Table of Contents

- [Live Links](#live-links)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Google Sign-In Setup](#google-sign-in-setup)
- [Accounts and Data](#accounts-and-data)
- [Available Scripts](#available-scripts)
- [Running Tests](#running-tests)
- [Screenshots](#screenshots)
- [App Routes](#app-routes)
- [Backend Endpoints](#backend-endpoints)
- [Project Structure](#project-structure)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Licence](#licence)

---

## Live Links

| Resource | URL |
| --- | --- |
| Live website (Vercel) | <https://queueless-front-end-rosy.vercel.app> |
| Backend API (Vercel) | <https://queueless-backend-q562.vercel.app> |
| Backend API docs (Swagger) | <https://queueless-backend-q562.vercel.app/docs> |
| Backend DB health check | <https://queueless-backend-q562.vercel.app/health/db> |
| Backend repository | <https://github.com/gachu-oss/QUEUELESS-backend> |
| Frontend repository | <https://github.com/gachu-oss/QUEUELESS-frontEnd> |

When running locally:

| Part | URL | Started with |
| --- | --- | --- |
| Frontend | <http://localhost:5173> | `npm run dev` in this repo |
| Backend API | <http://localhost:8000> | `uvicorn app.main:app --reload` in the backend repo |
| Backend API docs | <http://localhost:8000/docs> | FastAPI's interactive Swagger docs |

---

## Features

**Customers**
- Browse and search organisations by name or location
- See each service's queue length, average service time and estimated wait
- Join a queue and get a digital ticket, e.g. `CS-005`. Ticket numbers restart at `001` every day.
- Track the ticket live (Waiting → Called → Serving → Done) with queue position and estimated wait. The page refreshes every 5 seconds while it is open.
- Cancel a ticket while it is still waiting
- Customer dashboard and My Tickets history (All / Active / Past)

**Counter staff**
- Pick an active service queue and counter
- See the waiting queue, refreshed every 10 seconds
- Call the next visitor to a counter, then move the ticket Called → Serving → Completed, or skip it
- See recently processed tickets

**Organisation admins**
- Create organisations
- Create services and turn them on or off
- Create counters and turn them on or off. A turned-off counter can't have staff assigned or call visitors.
- Add staff by email (the person must already have an account) and remove them
- Today's analytics: tickets, waiting, called, serving, completed, skipped, cancelled, completion and skip rates, and average wait

**Everyone**
- Email/password sign-in and registration, plus Google sign-in. Sign-up offers **Customer** and **Counter Staff** only; admin accounts are created by the backend team (`python -m app.create_admin`).
- JWT sent with every request, session check with `GET /api/auth/me`, automatic sign-out when the token expires
- Role-aware navigation and protected routes (`CUSTOMER`, `STAFF`, `ADMIN`). The backend enforces all permissions.
- Responsive layouts for mobile, tablet and desktop, and an offline banner

---

## Tech Stack

| Area | Tools |
| --- | --- |
| Framework | [React 19](https://react.dev) + [Vite 8](https://vite.dev) |
| Routing | [React Router 7](https://reactrouter.com) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) |
| HTTP | [Axios](https://axios-http.com) (JWT attached automatically) |
| Auth | JWT + [Google OAuth](https://www.npmjs.com/package/@react-oauth/google) |
| Testing | [Vitest](https://vitest.dev) + [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) + `@vitest/coverage-v8` |
| Linting | [Oxlint](https://oxc.rs) |
| CI and hosting | GitHub Actions (`.github/workflows/ci.yml`), Vercel (`vercel.json`) |

---

## Prerequisites

- **Node.js 20.19+ or 22.12+** (required by Vite 8; CI uses Node 22). Check with `node -v`.
- **npm 10+** (comes with Node.js)
- **Git**
- **The QueueLess backend** running locally or deployed. See the [backend README](https://github.com/gachu-oss/QUEUELESS-backend#readme) for its setup.

---

## Getting Started

**1. Clone the repository**

```bash
git clone https://github.com/gachu-oss/QUEUELESS-frontEnd.git
cd QUEUELESS-frontEnd
```

**2. Install dependencies**

```bash
npm ci
```

**3. Create your environment file**

```bash
cp .env.example .env
```

The default `VITE_API_URL=http://localhost:8000` points at a backend running on your machine. To use the live Vercel backend instead, set `VITE_API_URL=https://queueless-backend-q562.vercel.app` (no `/api`, no trailing slash). See [Environment Variables](#environment-variables).

**4. Start the backend** (in the backend repository)

```bash
uvicorn app.main:app --reload
```

**5. Start the frontend**

```bash
npm run dev
```

**6. Open the app**

Go to <http://localhost:5173>. Code changes reload instantly.

> When pointing at the deployed backend, open `http://localhost:5173` specifically (not `127.0.0.1:5173` and not a second dev server on `:5174`), otherwise CORS will block requests. If you start a second `npm run dev` while one is already running, stop the extra server first.

> If the organisations page is empty, the backend has no data yet. Sign in as an admin and create an organisation. See [Accounts and Data](#accounts-and-data).

---

## Environment Variables

Variables live in a `.env` (or `.env.local`) file in the project root. Vite only exposes variables that start with `VITE_`. **Never commit `.env` files**; only `.env.example` is tracked.

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Backend host, with no `/api` suffix and no trailing slash. Defaults to `http://localhost:8000` if not set. | `https://queueless-backend-q562.vercel.app` |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth 2.0 Web Client ID from Google Cloud Console. The **Sign in with Google** button only appears on `/login` when this is set. Use the same ID as the backend's `GOOGLE_CLIENT_ID`. | `123456.apps.googleusercontent.com` |

> Restart `npm run dev` after changing `.env` or `.env.local` (Vite reads it only at startup). In Vercel, save `VITE_*` variables as **Config** (not **Secret**, since Vite embeds them into the browser bundle) and **redeploy** after any change.

All API calls go through [`src/services/queueService.js`](src/services/queueService.js). After sign-in, the JWT is stored in `localStorage` and [`src/services/api.js`](src/services/api.js) sends it on every request as `Authorization: Bearer <token>`.

---

## Google Sign-In Setup

Google Sign-In is already wired up in both the frontend (`@react-oauth/google` on `/login`) and backend (`POST /api/auth/google`). The backend verifies the Google ID token and issues QueueLess's own JWT. To enable it:

1. In [Google Cloud Console](https://console.cloud.google.com/), create or select a project and open **APIs & Services → OAuth consent screen** (or **Google Auth Platform → Branding / Audience**).
   - Choose **External**, fill in the app name (`QueueLess`) and support email, and save.
   - While in **Testing** mode, add your team and demo Gmail addresses under **Test users**.
2. Create an OAuth Client ID (**Credentials → Create Credentials → OAuth client ID → Web application**).
   - Under **Authorised JavaScript origins**, add:
     - `http://localhost:5173`
     - `https://queueless-front-end-rosy.vercel.app`
   - Leave **Authorised redirect URIs** empty (not needed for the ID-token button).
   - Copy the **Client ID** (`*.apps.googleusercontent.com`). You do not need the Client Secret in the frontend.
3. Add the **same** Client ID to:
   - **Frontend (local):** `VITE_GOOGLE_CLIENT_ID=<your-client-id>` in `.env.local` (then restart `npm run dev`).
   - **Frontend (Vercel):** `VITE_GOOGLE_CLIENT_ID` as **Config** for Production and Preview, then **redeploy** (uncheck build cache).
   - **Backend (Vercel):** `GOOGLE_CLIENT_ID` in the backend project's environment variables, then **redeploy** the backend.

---

## Accounts and Data

The app only uses real data from the backend's Supabase database; there are no demo accounts.

| Role | How to get an account | Lands on |
| --- | --- | --- |
| Customer | Sign up at `/register` as **Customer**, or sign in with Google | `/organisations` |
| Counter staff | Sign up at `/register` as **Counter Staff**, then an admin adds you to their organisation by email | `/staff/dashboard` |
| Admin | Created by the backend team with `python -m app.create_admin` (admins can't sign up) | `/admin/dashboard` |

Admins add organisations, services and counters from the Admin Dashboard (or seed them using the backend repository's seed script).

> QueueLess uses FastAPI's own JWT authentication rather than Supabase Auth. Registered accounts appear in Supabase under **Table Editor → `public` → `users`**, not **Authentication → Users**.

---

## Available Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server with hot reload at <http://localhost:5173> |
| `npm run build` | Build an optimised production bundle into `dist/` |
| `npm run preview` | Serve the production build locally to check it before deploying |
| `npm run lint` | Check the code with Oxlint |
| `npm test` | Run all tests once |
| `npm run test:coverage` | Run all tests with a coverage report |

---

## Running Tests

Tests use **Vitest** and **React Testing Library** in a simulated browser (jsdom). They live in [`src/test/`](src/test/) and **need no backend**: requests are answered by an in-memory fake backend ([`src/test/fakeApi.js`](src/test/fakeApi.js)) that returns the same responses and errors as the real API. The app code itself contains no mocks.

**Run all tests once**

```bash
npm test
```

**Run tests with a coverage report**

```bash
npm run test:coverage
```

This prints a coverage table and writes an HTML report to `coverage/index.html`. The run fails if coverage drops below **75%** for lines, functions, branches or statements.

**Watch mode** (re-runs tests as you save files)

```bash
npx vitest
```

**Run a single test file**

```bash
npx vitest run src/test/auth.test.jsx
```

**Run what CI runs** before opening a pull request

```bash
npm run lint && npm run test:coverage && npm run build
```

| Test file | What it covers |
| --- | --- |
| `app.test.jsx` | Landing page |
| `auth.test.jsx` | Sign-in, registration, Google sign-in and protected routes |
| `registerValidation.test.jsx` | Registration form validation |
| `customerFlow.test.jsx` | Browsing organisations, joining a queue (signed-in only) |
| `ticketStatus.test.jsx` | Live ticket page, polling and cancelling |
| `staffDashboard.test.jsx` | Staff queue desk: call next, serve, complete, skip |
| `adminDashboard.test.jsx` | Admin services, counters (including on/off), staff and analytics |
| `queueService.test.js` | The method, URL and body of every API request |
| `api.test.js`, `apiErrors.test.js` | Axios setup, JWT header, error messages, sign-out on 401 |
| `components.test.jsx`, `responsiveComponents.test.jsx`, `advancedResponsiveComponents.test.jsx`, `breakpointsAndHooks.test.jsx` | Reusable and responsive UI components |
| `pageViewportsAndCoverage.test.jsx`, `roadmapFeatures.test.jsx`, `queueFormattersAndNetwork.test.jsx` | Pages at different screen sizes, formatters and the offline banner |

---

## Screenshots

Taken from the running app.

### Landing page
![Landing page](docs/screenshots/landing.png)

### Sign in
Email/password or Google sign-in.

![Login page](docs/screenshots/login.png)

### Create an account
![Register page](docs/screenshots/register.png)

### Browse organisations
![Organisations page](docs/screenshots/organisations.png)

### Choose a service and join the queue
Each service shows how many people are waiting and the estimated wait if you join now.

![Organisation services page](docs/screenshots/services.png)

### Customer dashboard
![Customer dashboard](docs/screenshots/customer-dashboard.png)

### Live digital ticket
Ticket number, progress, queue position and estimated wait. It refreshes automatically.

![Ticket status page](docs/screenshots/ticket.png)

### Mobile view
<img src="docs/screenshots/ticket-mobile.png" alt="Ticket status on mobile" width="300" />

### Staff queue desk
The current ticket at this counter, the waiting queue and recently processed tickets.

![Staff queue desk](docs/screenshots/staff-dashboard.png)

### Admin dashboard
![Admin dashboard](docs/screenshots/admin-dashboard.png)

### Admin: counters
Add counters and turn them on or off.

![Admin counters](docs/screenshots/admin-counters.png)

### Admin: analytics
![Admin analytics](docs/screenshots/admin-analytics.png)

---

## App Routes

| Path | Access | Description |
| --- | --- | --- |
| `/` | Public | Landing page |
| `/login` | Public | Email/password and Google sign-in |
| `/register` | Public | Create an account |
| `/organisations` | Public | Searchable organisation directory |
| `/organisations/:id` | Public (Customer to join) | Services for one organisation; customers can join a queue |
| `/customer/dashboard` | Signed in | Active tickets and recent history |
| `/customer/my-tickets` | Signed in | Ticket history (All / Active / Past) |
| `/customer/tickets/:id` | Signed in | Live digital ticket |
| `/staff/dashboard` | Staff, Admin | Staff queue desk |
| `/staff/queues/:serviceId` | Staff, Admin | Queue desk for one service |
| `/admin/dashboard` | Admin | Organisation overview and creation |
| `/admin/services` | Admin | Create services, turn them on or off |
| `/admin/counters` | Admin | Create counters, turn them on or off |
| `/admin/staff` | Admin | Add and remove staff |
| `/admin/analytics` | Admin | Today's queue numbers |

Visiting a protected page without signing in redirects to `/login`. Signing in with the wrong role redirects to `/`.

---

## Backend Endpoints

IDs are UUID strings. The frontend calls:

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `GET /api/auth/me`
- **Organisations:** `GET /api/organisations`, `POST /api/organisations`
- **Services:** `GET`/`POST /api/organisations/{id}/services`, `PATCH /api/organisations/{id}/services/{service_id}`
- **Counters:** `GET`/`POST /api/organisations/{id}/counters`, `PATCH /api/organisations/{id}/counters/{counter_id}`
- **Staff:** `GET`/`POST /api/organisations/{id}/members`, `DELETE /api/organisations/{id}/members/{member_id}`
- **Analytics:** `GET /api/organisations/{id}/analytics`
- **Tickets:** `POST /api/tickets`, `GET /api/tickets/me`, `GET /api/tickets/{id}`, `PATCH /api/tickets/{id}/status`
- **Staff queue:** `GET /api/services/{id}/queue`, `POST /api/queues/{service_id}/call-next`

Errors come back as `{"detail": {"code": "...", "message": "..."}}`. The Axios client turns them into readable messages for the UI.

---

## Project Structure

```
QUEUELESS-frontEnd/
├── .github/                 # CI workflow and pull request template
├── docs/screenshots/        # Images used in this README
├── public/                  # Static files served as-is
├── src/
│   ├── components/          # Reusable UI: buttons, cards, Navbar, ProtectedRoute, responsive layouts, ticket pass
│   ├── context/
│   │   └── AuthContext.jsx  # Signed-in user, login() and logout()
│   ├── hooks/               # Shared hooks (screen size, network status)
│   ├── pages/               # One file per screen
│   ├── services/
│   │   ├── api.js           # Axios instance, JWT header, error messages
│   │   └── queueService.js  # Every backend API call
│   ├── test/                # Tests, fake backend and test data
│   ├── utils/               # Formatting helpers
│   ├── App.jsx              # Routes and providers
│   ├── main.jsx             # Entry point
│   └── index.css            # Tailwind and theme colours
├── .env.example             # Template for your .env file
├── vercel.json              # Sends every route to index.html
├── vite.config.js           # Vite, Tailwind and Vitest config
└── package.json
```

---

## Deployment

Both the frontend and the backend run on **Vercel**, with the database on **Supabase** (see the [backend README](https://github.com/gachu-oss/QUEUELESS-backend#readme)).

- **Live frontend:** <https://queueless-front-end-rosy.vercel.app>
- **Live backend:** <https://queueless-backend-q562.vercel.app>

To deploy your own instance:

1. Deploy the backend first and check that `/health/db` returns `{"status": "ok", "database": "connected"}`.
2. In Vercel, import this repository. `vercel.json` already sends every route to `index.html`.
3. Add the environment variables in Vercel as **Config** (not **Secret**) for **Production** and **Preview**:
   - `VITE_API_URL=https://queueless-backend-q562.vercel.app` (no `/api`, no trailing slash)
   - `VITE_GOOGLE_CLIENT_ID=<your client ID>` *(optional — see [Google Sign-In Setup](#google-sign-in-setup))*
4. Deploy (whenever changing `VITE_*` variables, trigger a **Redeploy** with **Use existing Build Cache** unchecked so Vite embeds the updated values).
5. If your frontend Vercel domain does not start with `queueless`, append it to `CORS_ORIGINS` on the backend Vercel project and redeploy the backend.

> The first request after an idle period may take a few extra seconds due to a Vercel serverless cold start and Supabase TLS handshake (the frontend timeout is set to 20 seconds).

---

## Contributing

1. Create a branch from `main`: `feature/<name>`, `fix/<name>` or `docs/<name>`.
2. Make your changes, then run what CI runs:
   ```bash
   npm run lint && npm run test:coverage && npm run build
   ```
3. Check the pages on mobile, tablet and desktop widths.
4. Open a pull request to `main`, fill in the PR template and include `Closes #<issue-number>`.
5. Never commit `.env` files or secret keys.

**Team:** `@gachu-oss`, `@Collins-kc`, `@KipBellio`, `@enocklan`

---

## Licence

MIT — see [LICENSE](./LICENSE).
