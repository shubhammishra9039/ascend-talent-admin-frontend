# Ascend Talent — Admin Panel

Next.js (App Router) + TypeScript · shadcn/ui + Tailwind · TanStack Query / Table · Zustand. English only.
Design and roadmap: [plan.md](plan.md). API contract: `../backend/BACKEND_PLAN.md`.

## Run locally

1. Start the backend (`../backend`: `npm run dev`, port 5000). First time only: `npm run keys:generate`, then `npm run seed:admin`.
2. `cp .env.example .env.local` (defaults point at `http://localhost:5000`).
3. `npm install`
4. `npm run dev` → http://localhost:3001 (port 3001 is the origin the backend's CORS allows).

Sign in with the admin seeded from `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` in the backend `.env`.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server on port 3001 |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Vitest unit tests |

## How it is put together

- `src/app` — routes. `(auth)` = sign-in pages, `(dashboard)` = protected area behind `AuthGuard`.
- `src/features/<feature>` — `api.ts` (calls), `hooks.ts` (TanStack Query), `types.ts`, `schemas.ts`, `components/`.
- `src/lib/api/client.ts` — Axios instance. The access token lives **only in memory**; the refresh token is the
  backend's httpOnly cookie. Refresh runs once at a time (per tab and across tabs via Web Locks), because the
  backend ends a session when a refresh token is reused.
- Filters, sort and page of every list are kept in the URL (nuqs).
- Socket.IO events only invalidate queries; REST stays the source of truth.
- Readable names for backend values (statuses, document types, …) are in `src/config/labels.ts`.
