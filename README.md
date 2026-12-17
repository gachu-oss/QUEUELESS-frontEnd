<p align="center">
  <img src="./public/logo.png" alt="QueueLess logo" width="180" />
</p>

# QueueLess — Frontend

QueueLess is a web-based queue management platform built for clinics, banks, and service centres. Customers join service queues remotely and track live digital tickets, counter staff call and advance tickets cleanly, and organisation administrators configure organisations, services, counters, staff, and queue analytics.

This repository contains the **React + Vite** frontend.

## Links

| Resource | URL |
| :--- | :--- |
| Deployed Frontend | `https://<your-vercel-domain>.vercel.app` *(update after deploy)* |
| Backend Repository | `https://github.com/<org>/queueless-backend` *(update link)* |
| Deployed API Docs (`/docs`) | `https://<your-api-domain>/docs` *(update after deploy)* |
| Database ERD (dbdiagram.io) | `https://dbdiagram.io/d/<your-erd-id>` *(update link)* |
| GitHub Project Board | `https://github.com/users/gachu-oss/projects/<id>` *(update link)* |

## Features

- **Customer flow:** Browse and search organisations, inspect active services, join a queue, view a live digital ticket (number, status, progress bar, position, and approximate wait time with visibility-aware 5s polling), cancel `WAITING` tickets, and manage active/past tickets on the Customer Dashboard and My Tickets pages.
- **Staff queue desk:** Switch service queues and counters, view auto-refreshing waiting queues (10s polling), call the next waiting ticket for a specific counter, transition `CALLED → SERVING → COMPLETED` or skip `WAITING`/`CALLED` tickets, and view processed tickets.
- **Admin dashboard:** Create organisations, create and activate/deactivate services, configure counters, add and remove staff members, and monitor live organisation-scoped analytics (total tickets, waiting, serving, completed, skipped, cancelled, completion/skip rates, and average wait time).
- **Authentication & routing:** Email/password login and registration, Google OAuth 2.0 sign-in (`@react-oauth/google`), JWT Bearer token injection, `GET /api/auth/me` session verification, automatic `401` sign-out sync, and role-aware navigation and route guards (note: backend enforces all real permissions).
- **Responsive UI & offline banner:** Mobile, tablet, and desktop layouts using Tailwind CSS v4 design tokens (`#123B32`, `#E9F3EF`, `#FFFFFF`, `#F4A340`, `#263238`) plus an offline/recovery banner.

## Tech Stack

- **Framework:** React 19, Vite 8
- **Routing:** React Router DOM 7
- **Styling:** Tailwind CSS 4 (`@tailwindcss/vite`)
- **HTTP & Auth:** Axios, `@react-oauth/google`
- **Testing & Linting:** Vitest, React Testing Library, `@vitest/coverage-v8`, Oxlint
- **CI & Hosting:** GitHub Actions (`.github/workflows/ci.yml`), Vercel (`vercel.json`)

## Prerequisites

- Node.js **20+** (CI runs Node 22)
- npm **10+**

## Local Setup

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/gachu-oss/QUEUELESS-frontEnd.git
   cd QUEUELESS-frontEnd
   npm ci
   ```

2. Copy `.env.example` to `.env.local` and set your values:

   ```bash
   cp .env.example .env.local
   ```

   | Variable | Description | Example |
   | :--- | :--- | :--- |
   | `VITE_API_URL` | FastAPI backend host (no `/api` suffix, no trailing slash) | `http://localhost:8000` |
   | `VITE_GOOGLE_CLIENT_ID` | Google OAuth 2.0 Web Client ID from Google Cloud Console | `123456.apps.googleusercontent.com` |
   | `VITE_USE_MOCKS` | Set to `true` to run against built-in mock data without a backend; `false` for the real API | `false` |

   > Never commit `.env` or `.env.local`. Only `.env.example` is tracked in Git.

3. Start the development server:

   ```bash
   npm run dev
   ```

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite dev server with HMR |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint across `src/` |
| `npm test` | Run Vitest suite once (always uses mock mode) |
| `npm run test:coverage` | Run tests and enforce the **75%** coverage threshold (lines, functions, branches, statements) |

## Routes

| Path | Access | Description |
| :--- | :--- | :--- |
| `/` | Public | Landing page |
| `/login` | Public | Email/password & Google sign-in |
| `/register` | Public | Account registration |
| `/organisations` | Public | Searchable organisation directory |
| `/organisations/:id` | Public | Organisation services & join queue |
| `/customer/dashboard` | Authenticated | Active tickets & recent history |
| `/customer/my-tickets` | Authenticated | Filterable ticket history (All / Active / Past) |
| `/customer/tickets/:id` | Authenticated | Live digital ticket with polling & cancel |
| `/staff/dashboard` | Staff / Admin | Staff queue desk overview |
| `/staff/queues/:serviceId` | Staff / Admin | Queue controls for a specific service |
| `/admin/dashboard` | Admin | Organisation overview & creation |
| `/admin/services` | Admin | Create & activate/deactivate services |
| `/admin/counters` | Admin | Create & list service counters |
| `/admin/staff` | Admin | Add & remove staff members |
| `/admin/analytics` | Admin | Queue counts, completion/skip rates & avg wait |

## Expected Backend Endpoints

When `VITE_USE_MOCKS=false`, the frontend calls:

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `GET /api/auth/me`
- `GET /api/organisations`, `POST /api/organisations`
- `GET /api/organisations/{id}/services`, `POST /api/organisations/{id}/services`, `PATCH /api/organisations/{id}/services/{service_id}`
- `GET /api/organisations/{id}/counters`, `POST /api/organisations/{id}/counters`
- `GET /api/organisations/{id}/members`, `POST /api/organisations/{id}/members`, `DELETE /api/organisations/{id}/members/{member_id}`
- `GET /api/organisations/{id}/analytics`
- `POST /api/tickets`, `GET /api/tickets/me`, `GET /api/tickets/{id}`, `PATCH /api/tickets/{id}/status`
- `GET /api/services/{id}/queue`, `POST /api/queues/{service_id}/call-next`

## Screenshots

*Add screenshots of the landing page, live digital ticket, staff queue desk, and admin dashboard before final submission.*

## Deployment (Vercel)

1. Import this repository in Vercel (`vercel.json` is already configured with SPA rewrites).
2. Add production environment variables (`VITE_API_URL`, `VITE_GOOGLE_CLIENT_ID`, `VITE_USE_MOCKS=false`).
3. Add the production Vercel domain to both the backend `CORS` allowed origins and Google Cloud Console authorised JavaScript origins.
4. Ensure GitHub Actions CI passes on pull requests before merging to `main`.

## Team & Contribution Workflow

- Branch naming: `feature/<name>`, `fix/<name>`, `docs/<name>`
- Open pull requests into `main` using `.github/PULL_REQUEST_TEMPLATE.md` and ensure `npm run lint`, `npm run test:coverage`, and `npm run build` pass.
- Contributors:
  - `@gachu-oss`
  - `@Collins-kc`
  - `@enocklan`
  - *(Add remaining teammate name/role)*

## Licence

MIT — see [LICENSE](./LICENSE).
