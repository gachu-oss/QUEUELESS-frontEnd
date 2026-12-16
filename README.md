# QueueLess — Frontend

QueueLess turns crowded physical lines into live digital tickets. Customers join a queue from their phone and track their position in real time, counter staff call the next visitor with one click, and admins manage services, counters and daily metrics.

This repository contains the **React frontend**. It talks to the QueueLess FastAPI backend, or can run entirely on built-in mock data so you can try it without a backend.

![QueueLess landing page](docs/screenshots/landing.png)

---

## Table of Contents

- [Live Links](#live-links)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Mock Mode and Demo Accounts](#mock-mode-and-demo-accounts)
- [Connecting to the Backend](#connecting-to-the-backend)
- [Available Scripts](#available-scripts)
- [Running Tests](#running-tests)
- [Screenshots](#screenshots)
- [Project Structure](#project-structure)
- [App Routes](#app-routes)
- [Contributing](#contributing)

---

## Live Links

The app is not deployed yet. For now, both parts run locally:

| Part | URL | Notes |
| --- | --- | --- |
| Frontend | <http://localhost:5173> | Started with `npm run dev` |
| Backend API | <http://localhost:8000> | Started with `uvicorn app.main:app --reload` in the backend repo |
| Backend API docs | <http://localhost:8000/docs> | FastAPI's interactive Swagger docs |

> Production URLs will be added here once the frontend and backend are deployed.

---

## Features

**Customers**
- Browse organisations and search by name or location
- See each service's queue length, average service time and estimated wait
- Join a queue in one tap and get a digital ticket (e.g. `GC-001`)
- Track ticket status live (Waiting → Called → Serving → Done); the page refreshes every 5 seconds
- Cancel a ticket at any time

**Staff and Admins**
- Email/password sign-in and Google sign-in
- Role-based redirects and protected routes (`CUSTOMER`, `STAFF`, `ADMIN`)
- Staff queue dashboard and admin dashboard (in progress)

---

## Tech Stack

| Area | Tools |
| --- | --- |
| Framework | [React 19](https://react.dev) + [Vite 8](https://vite.dev) |
| Routing | [React Router 7](https://reactrouter.com) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) |
| HTTP | [Axios](https://axios-http.com) (JWT attached automatically) |
| Auth | JWT + [Google OAuth](https://www.npmjs.com/package/@react-oauth/google) |
| Testing | [Vitest](https://vitest.dev) + [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) |
| Linting | [Oxlint](https://oxc.rs) |

---

## Prerequisites

- **Node.js 20.19+ or 22.12+** (required by Vite 8). Check with `node -v`.
- **npm** (comes with Node.js)
- **Git**
- *(Optional)* The QueueLess backend running locally, if you want real data instead of mock data.

---

## Getting Started

**1. Clone the repository**

```bash
git clone https://github.com/gachu-oss/QUEUELESS-frontEnd.git
cd QUEUELESS-frontEnd
```

**2. Install dependencies**

```bash
npm install
```

**3. Create your environment file**

```bash
cp .env.example .env
```

The defaults run the app in mock mode, so you can skip editing it for a first run. See [Environment Variables](#environment-variables) for details.

**4. Start the development server**

```bash
npm run dev
```

**5. Open the app**

Go to <http://localhost:5173> in your browser. Changes you make to the code reload instantly.

---

## Environment Variables

All variables live in a `.env` file in the project root. Vite only exposes variables that start with `VITE_`. **Never commit your `.env` file**; it is already in `.gitignore`.

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8000` | Base URL of the QueueLess backend API |
| `VITE_GOOGLE_CLIENT_ID` | `demo-client-id` | Google OAuth client ID, used by the "Sign in with Google" button |
| `VITE_USE_MOCKS` | `true` | `true` uses built-in mock data; `false` sends requests to the real backend |

Example `.env`:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_GOOGLE_CLIENT_ID=your-google-client-id-here
VITE_USE_MOCKS=true
```

> Restart `npm run dev` after changing `.env`; Vite reads it only at startup.

---

## Mock Mode and Demo Accounts

With `VITE_USE_MOCKS=true` (the default), the app needs no backend. Data comes from [`src/mocks/mockData.js`](src/mocks/mockData.js), and new tickets are kept in memory until you refresh the page.

Sign in with any of these emails and **any password**:

| Role | Email | Lands on |
| --- | --- | --- |
| Customer | `customer@queueless.test` | `/organisations` |
| Staff | `staff@queueless.test` | `/staff/dashboard` |
| Admin | `admin@queueless.test` | `/admin/dashboard` |

Mock organisations: **Huduma Express Clinic** (Nairobi CBD) and **Westlands Service Center** (Westlands).

---

## Connecting to the Backend

1. Start the backend from the backend repository:

   ```bash
   uvicorn app.main:app --reload
   ```

   It runs at <http://localhost:8000>.

2. In this project's `.env`, turn mocks off and point at the backend:

   ```env
   VITE_API_BASE_URL=http://localhost:8000
   VITE_USE_MOCKS=false
   ```

3. Restart the frontend with `npm run dev`.

All API calls go through [`src/services/queueService.js`](src/services/queueService.js). After login, the JWT is stored in `localStorage` and attached to every request as `Authorization: Bearer <token>` by [`src/services/api.js`](src/services/api.js).

---

## Available Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server with hot reload at <http://localhost:5173> |
| `npm run build` | Build an optimised production bundle into `dist/` |
| `npm run preview` | Serve the production build locally to check it before deploying |
| `npm run lint` | Check the code with Oxlint |
| `npm test` | Run all tests once |
| `npm run test:coverage` | Run all tests and generate a coverage report |

---

## Running Tests

Tests use **Vitest** with **React Testing Library** in a simulated browser (jsdom). They live in [`src/test/`](src/test/).

**Run all tests once**

```bash
npm test
```

**Run tests with a coverage report**

```bash
npm run test:coverage
```

This prints a coverage table in the terminal and writes an HTML report to `coverage/index.html`. The run fails if coverage drops below **75%** for lines, functions, branches or statements.

**Watch mode** (re-runs tests as you save files)

```bash
npx vitest
```

**Run a single test file**

```bash
npx vitest run src/test/auth.test.jsx
```

| Test file | What it covers |
| --- | --- |
| `app.test.jsx` | Landing page renders (hero, steps, role cards) |
| `auth.test.jsx` | Login, registration, Google sign-in and protected routes |
| `components.test.jsx` | Reusable UI components and the responsive Navbar |
| `customerFlow.test.jsx` | Browsing organisations, joining a queue, ticket status |
| `queueService.test.js` | API service functions in mock mode and real-API mode, plus the JWT interceptor |

---

## Screenshots

### Landing page
![Landing page](docs/screenshots/landing.png)

### Sign in
Email/password or Google sign-in, with demo accounts listed for mock mode.

![Login page](docs/screenshots/login.png)

### Create an account
![Register page](docs/screenshots/register.png)

### Browse organisations
![Organisations page](docs/screenshots/organisations.png)

### Choose a service and join the queue
Each service shows how many people are waiting and the estimated wait if you join now.

![Organisation services page](docs/screenshots/services.png)

### Live digital ticket
Shows the ticket number, progress, queue position and estimated wait. It refreshes automatically.

![Ticket status page](docs/screenshots/ticket.png)

### Mobile view
The layout adapts to small screens.

<img src="docs/screenshots/ticket-mobile.png" alt="Ticket status on mobile" width="300" />

---

## Project Structure

```
QUEUELESS-frontEnd/
├── docs/screenshots/        # Images used in this README
├── public/                  # Static files served as-is
├── src/
│   ├── components/          # Reusable UI: Badge, Button, Card, ErrorBanner, Loading, Navbar, ProtectedRoute
│   ├── context/
│   │   └── AuthContext.jsx  # Logged-in user state, login() and logout()
│   ├── mocks/
│   │   └── mockData.js      # Sample users, organisations, services, tickets
│   ├── pages/               # One file per screen (Landing, Login, Register, Organisations, ...)
│   ├── services/
│   │   ├── api.js           # Axios instance + JWT interceptor
│   │   └── queueService.js  # All API calls (switches between mock and real backend)
│   ├── test/                # Vitest test files
│   ├── App.jsx              # Routes and providers
│   ├── main.jsx             # Entry point
│   └── index.css            # Tailwind and theme colours
├── .env.example             # Template for your .env file
├── vite.config.js           # Vite, Tailwind and Vitest config
└── package.json
```

---

## App Routes

| Path | Page | Access |
| --- | --- | --- |
| `/` | Landing page | Public |
| `/login` | Sign in | Public |
| `/register` | Create account | Public |
| `/organisations` | List of organisations | Public |
| `/organisations/:orgId` | Services for one organisation; join a queue | Public |
| `/tickets/:ticketId` | Live ticket status | Public |
| `/staff/dashboard` | Staff queue dashboard | `STAFF`, `ADMIN` |
| `/admin/dashboard` | Admin dashboard | `ADMIN` |

Visiting a protected page without signing in redirects to `/login`. Signing in with the wrong role redirects to `/`.

---

## Contributing

1. Create a branch from `main`, e.g. `feature/staff-dashboard` or `fix/ticket-polling`.
2. Make your changes, then check them:
   ```bash
   npm run lint
   npm run test:coverage
   ```
3. Test on mobile, tablet and desktop widths.
4. Open a pull request to `main` and fill in the PR template, including `Closes #<issue-number>`.
5. Do not commit `.env` files or secret keys.
