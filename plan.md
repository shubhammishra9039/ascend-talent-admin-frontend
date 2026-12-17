# Ascend Talent — Admin Panel (Frontend) Plan

> Status: **v1.4 — Phase A mostly done, Phases B and C done** · Updated: 2026-12-17 · Scope: Admin web panel (`/admin frontend`)
>
> This document is the single source of truth for the admin panel. It is written against the real
> backend contract in `../backend/BACKEND_PLAN.md` (API `/api/v1`). When the two disagree, the backend
> plan wins and this file is updated.
>
> The platform has **two clients**:
> 1. **Student Mobile App** (`/app`) — React Native + Expo (Android + iOS)
> 2. **Admin Panel** (`/admin frontend`) — **this project**, Next.js web

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| **Framework** | **Next.js** (latest stable, App Router) | Routing, layouts, code-splitting, production build |
| **Language** | **TypeScript** (strict) | Type safety; same types as the backend's zod schemas |
| **UI components** | **shadcn/ui** (Radix UI primitives) | Accessible, owned source code, easy to theme |
| **Styling** | **Tailwind CSS** + CSS variables | Blue & white theme, light/dark mode via tokens |
| **Server state** | **TanStack Query** | Caching, pagination, retries, mutations, invalidation |
| **Tables** | **TanStack Table** (with shadcn Data Table) | Server-side pagination, sorting, filtering, column visibility |
| **Client state** | **Zustand** | Auth session (access token in memory), UI state (sidebar, preferences) |
| **Forms** | **React Hook Form** + **Zod** (`@hookform/resolvers`) | Fast forms, same validation rules as the backend |
| **HTTP client** | **Axios** (one instance + interceptors) | Auth header, silent refresh, error normalising |
| **URL state** | **nuqs** | Table filters / page / sort kept in the URL (shareable, back-button safe) |
| **Real-time** | **socket.io-client** | Live notifications, new admissions, payment updates |
| **Charts** | **Recharts** (via shadcn Charts) | Dashboard and report charts |
| **Theme** | **next-themes** | Light / dark / system |
| **Toasts** | **sonner** (shadcn) | Success / error feedback |
| **Icons** | **lucide-react** | Consistent icon set |
| **Dates** | **date-fns** | Formatting, ranges |
| **Rich text** | **Tiptap** | CMS pages, course articles, descriptions |
| **Drag & drop** | **dnd-kit** | Reorder lessons, sections, banners |
| **Testing** | **Vitest** + **React Testing Library** + **MSW**, **Playwright** (E2E) | Unit, component and end-to-end tests |
| **Code quality** | ESLint, Prettier, Husky + lint-staged | Consistent code, checks before commit |
| **Deployment** | Vercel (or Node server behind Nginx) | See §13 |

**Package manager:** npm (same as backend). **Node:** 22 LTS.

---

## 0. Scope Summary

| # | Admin Module | Backend phase | Backend status | Admin panel phase |
|---|---|---|---|---|
| 1 | **Auth** — login, forgot / reset password, logout, sessions | 2 | ✅ Ready | **A** |
| 2 | **Student Management** — list, detail, block, document verify / reject | 2 | ✅ Ready | **A** |
| 3 | **Notifications** — bell, list, read / read-all, real-time | 2 | ✅ Ready | **A** |
| 4 | **Course & Degree Management** — degrees, programs | 3 | ⏳ Next | **B** |
| 5 | **Admission Management** — review, assign, request docs, approve / reject, export | 3 | ⏳ Next | **B** |
| 6 | **LMS Management** — courses, sections, lessons, assessments, learners | 4 | ⬜ | **C** |
| 7 | **Payment Management** — transactions, offline verification, refunds, links, export | 4 | ⬜ | **C** |
| 8 | **Jobs & Placements** | 6 | ⬜ | **D** |
| 9 | **Admin Dashboard & Reports** — KPIs, revenue, admissions, courses | 7 | ⬜ | **E** |
| 10 | **CMS & Settings** — banners, pages, FAQs, broadcast, settings, audit logs | 7 | ⬜ | **E** |
| 11 | **Staff, Roles & Permissions** *(optional — RBAC deferred in backend)* | 7 | ⬜ | **E** |
| — | AI modules (career, resume, interview) — admin views | 5 | 🔒 Future | Future |

> The dashboard is **module 1 for the user**, but it is built in Phase E because it depends on data from
> every other module. In Phase A a simple home page shows the counts that already exist (students,
> pending documents) so the panel is never empty.

---

## 1. Architecture

### 1.1 Shape

```
┌────────────────────────── Browser ──────────────────────────┐
│  Next.js Admin Panel (App Router, client components)         │
│                                                              │
│  UI (shadcn/ui + Tailwind)                                   │
│     │                                                        │
│  Feature hooks  (useStudents, useApproveAdmission, ...)      │
│     │                                                        │
│  TanStack Query  ── cache, pagination, mutations             │
│     │                                                        │
│  api client (Axios)  ── Bearer token, silent refresh,        │
│     │                    error normaliser, X-Requested-With   │
│  Zustand  ── auth session (access token in memory), UI prefs │
│  socket.io-client ── live events → invalidate queries        │
└─────┬────────────────────────────────────────────────┬──────┘
      │ HTTPS  /api/v1  (JSON)                          │ WSS
┌─────▼─────────────────────────────────────────────────▼─────┐
│        Ascend Talent API — Express 5 (../backend)           │
└──────────────────────────────────────────────────────────────┘
```

### 1.2 Key Decisions

| Area | Decision | Why |
|---|---|---|
| Rendering | Login / auth pages are simple pages; the whole `(dashboard)` area is **client-rendered** behind an auth guard | All data is private, per-admin and live. SSR adds no SEO value and would need the token on the server |
| Access token | Kept **only in memory** (Zustand, not persisted) | Cannot be stolen from localStorage by XSS |
| Refresh token | **httpOnly, SameSite=Strict cookie** set by the backend (`at_admin_rt`, path `/api/v1/admin/auth`) | JS never sees it. On page load the app calls `/admin/auth/refresh` to get a new access token |
| CSRF | Every request sends `X-Requested-With: XMLHttpRequest`; Axios uses `withCredentials: true` | Required by the backend for cookie endpoints |
| Route protection | Client `AuthGuard` in the dashboard layout (refresh on boot → redirect to `/login` if it fails) | The refresh cookie belongs to the API domain, so Next.js middleware cannot read it |
| Server state | **TanStack Query only** — never copy API data into Zustand | One source of truth, automatic refetch and invalidation |
| Client state | **Zustand** only for: session, sidebar, table density, column visibility | Small and simple |
| List pages | **Server-side** pagination, sort, search and filters; state in the URL (nuqs) | Data sets grow large; URLs are shareable |
| Validation | Zod schemas mirror backend schemas (`src/lib/validations`); later can be shared from a package | Same rules on both sides |
| Money | API sends **integer paise**; UI converts only for display / input (`formatINR`, `toPaise`) | No float errors |
| Language | **English only** — no translation layer in the panel. Backend content fields are `{ en, hi? }`; the panel reads and writes only `en` | Decided 2026-12-16: Hindi is not needed in the admin panel |
| Feature folders | Code grouped by feature (`src/features/<feature>`) | Same idea as the backend's modules; easy to find and to remove |
| Permissions | A `can(permission)` helper exists from day one but returns `true` for all admins | RBAC is deferred in the backend; switching it on later is a one-file change |

### 1.3 API Response Contract (from backend)

```json
// success
{ "success": true, "data": { ... }, "meta": { "page": 1, "limit": 20, "total": 134 } }
// error
{ "success": false, "error": { "code": "ADMISSION_ALREADY_SUBMITTED", "message": "...", "details": [ ... ] } }
```

- List query params: `?page=1&limit=20&sort=-createdAt&search=...` + module filters.
- The Axios layer unwraps `data` / `meta` and throws a typed `ApiError { code, message, status, details }`.
- Field-level `details` from zod errors are mapped back onto the form fields (`setError`).

---

## 2. Folder Structure

```
admin frontend/
├── public/                         # logo, favicon, static images
├── src/
│   ├── app/
│   │   ├── layout.tsx              # <html>, fonts, Providers
│   │   ├── providers.tsx           # QueryClient, Theme, Intl, Toaster, Socket
│   │   ├── not-found.tsx
│   │   ├── global-error.tsx
│   │   ├── (auth)/                 # public pages, centred card layout
│   │   │   ├── layout.tsx
│   │   │   ├── login/page.tsx
│   │   │   ├── forgot-password/page.tsx
│   │   │   └── reset-password/page.tsx
│   │   └── (dashboard)/            # protected area: sidebar + topbar layout
│   │       ├── layout.tsx          # AuthGuard + AppShell
│   │       ├── page.tsx            # Dashboard
│   │       ├── students/
│   │       │   ├── page.tsx
│   │       │   └── [id]/page.tsx
│   │       ├── documents/page.tsx  # verification queue
│   │       ├── degrees/            # page, new, [id]/edit
│   │       ├── programs/           # page, new, [id]/edit
│   │       ├── admissions/         # page, [id]
│   │       ├── courses/            # page, new, [id] (tabs: details, curriculum, assessments, learners)
│   │       ├── payments/           # page, [id], offline-verification
│   │       ├── jobs/               # Phase D
│   │       ├── placements/         # Phase D
│   │       ├── reports/page.tsx
│   │       ├── cms/
│   │       │   ├── banners/
│   │       │   └── pages/
│   │       ├── notifications/
│   │       │   ├── page.tsx        # my notifications
│   │       │   └── broadcast/page.tsx
│   │       ├── staff/              # optional (RBAC)
│   │       ├── audit-logs/page.tsx
│   │       ├── settings/page.tsx
│   │       └── account/page.tsx    # profile, change password, sessions
│   │
│   ├── components/
│   │   ├── ui/                     # shadcn generated components (do not edit by hand much)
│   │   ├── layout/                 # AppShell, Sidebar, Topbar, Breadcrumbs, UserMenu
│   │   ├── data-table/             # DataTable, Toolbar, Pagination, FacetFilter, ColumnToggle, RowActions
│   │   ├── forms/                  # FormField wrappers, MoneyInput, FileUpload, RichText, DateRangePicker
│   │   ├── feedback/               # EmptyState, ErrorState, PageSkeleton, ConfirmDialog
│   │   └── common/                 # StatusBadge, PageHeader, StatCard, Can, CopyButton, Avatar
│   │
│   ├── features/                   # one folder per backend module
│   │   ├── auth/
│   │   │   ├── api.ts              # raw API calls
│   │   │   ├── hooks.ts            # useLogin, useLogout, useMe, useSessions
│   │   │   ├── schemas.ts          # zod form schemas
│   │   │   ├── types.ts
│   │   │   └── components/         # LoginForm, ResetPasswordForm, AuthGuard
│   │   ├── students/               # api, hooks, schemas, types, columns.tsx, components/
│   │   ├── documents/
│   │   ├── degrees/
│   │   ├── programs/
│   │   ├── admissions/
│   │   ├── courses/                # + sections, lessons, assessments
│   │   ├── payments/
│   │   ├── notifications/
│   │   ├── jobs/
│   │   ├── reports/
│   │   ├── cms/
│   │   ├── settings/
│   │   ├── files/                  # presign → PUT → complete upload flow
│   │   └── staff/
│   │
│   ├── lib/
│   │   ├── api/
│   │   │   ├── client.ts           # Axios instance + interceptors
│   │   │   ├── errors.ts           # ApiError, toApiError()
│   │   │   ├── query-client.ts     # QueryClient defaults
│   │   │   └── query-keys.ts       # key factories per feature
│   │   ├── socket.ts               # socket.io client factory
│   │   ├── permissions.ts          # can() — returns true until RBAC
│   │   ├── format.ts               # formatINR, toPaise, formatDate, humanize()
│   │   ├── env.ts                  # validated NEXT_PUBLIC_* env (zod)
│   │   └── utils.ts                # cn() and small helpers
│   │
│   ├── stores/
│   │   ├── auth-store.ts           # { accessToken, user, status } — memory only
│   │   └── ui-store.ts             # sidebar, density (persisted)
│   │
│   ├── config/
│   │   ├── nav.ts                  # sidebar items (label key, icon, href, permission)
│   │   └── constants.ts            # enums mirrored from backend (statuses, doc types)
│   │
│   ├── hooks/                      # useDebounce, useMediaQuery, useConfirm
│   ├── types/                      # shared API types (Paginated<T>, ...)
│   └── styles/globals.css          # Tailwind + theme tokens
│
├── tests/
│   ├── setup.ts
│   ├── msw/                        # handlers + server
│   └── e2e/                        # Playwright specs
├── .env.example
├── components.json                 # shadcn config
├── next.config.ts
├── tsconfig.json
├── eslint.config.mjs
├── .prettierrc
├── vitest.config.mts
├── playwright.config.ts
└── plan.md                         # this file
```

### 2.1 Feature folder rule

Every feature has the same files, so any developer knows where to look:

| File | Contents |
|---|---|
| `api.ts` | Plain functions that call the API (`listStudents(params)`, `blockStudent(id, body)`). No React. |
| `hooks.ts` | TanStack Query hooks wrapping `api.ts` (`useStudents`, `useBlockStudent`). Invalidation lives here. |
| `schemas.ts` | Zod schemas for forms and filters. |
| `types.ts` | TypeScript types for the feature's API data. |
| `columns.tsx` | TanStack Table column definitions (list pages). |
| `components/` | Feature-only components (forms, dialogs, detail panels). |

Pages in `app/` stay thin: they read URL params, call hooks and compose components.

---

## 3. Authentication & Session

### 3.1 Backend endpoints used

| Method | Path | Use |
|---|---|---|
| POST | `/admin/auth/login` | Email + password → `{ accessToken, user }`, sets refresh cookie |
| POST | `/admin/auth/refresh` | Cookie → new access token (rotates refresh cookie) |
| POST | `/admin/auth/logout` | Revoke session, clear cookie |
| POST | `/admin/auth/password/forgot` | Send reset OTP / link |
| POST | `/admin/auth/password/reset` | OTP + new password |
| GET | `/auth/me` | Current admin |
| POST | `/auth/change-password` | Old + new password |
| GET | `/auth/sessions` (+ revoke) | Active devices |
| POST | `/auth/logout-all` | Sign out everywhere |

All cookie calls: `withCredentials: true` + header `X-Requested-With: XMLHttpRequest`.

### 3.2 Flow

```
App load ─► AuthGuard ─► status = "checking"
              │
              ├─ POST /admin/auth/refresh ── ok ──► store accessToken ─► GET /auth/me ─► status = "authenticated"
              │
              └─ 401 ─► status = "guest" ─► redirect /login?next=<current path>

Any request ─► 401 TOKEN_EXPIRED
              └─► interceptor: ONE shared refresh promise (queue other requests)
                    ├─ ok   ─► retry original requests
                    └─ fail ─► clear store, queryClient.clear(), redirect /login
```

- Access token: memory only (Zustand without `persist`). A page reload costs one refresh call — that is intended.
- Logout: call API → clear Zustand → `queryClient.clear()` → disconnect socket → `/login`.
- Multi-tab: `BroadcastChannel('auth')` sends `logout` so other tabs also sign out.
- Idle: show a warning dialog after 30 min of no activity, then log out (configurable).
- Login form: rate-limit and lockout errors from the backend are shown as clear messages (`ACCOUNT_LOCKED`, `TOO_MANY_REQUESTS` with retry time).

---

## 4. Roles & Permissions

The backend currently has **two user types only** (`student`, `admin`); RBAC is designed but deferred
(`BACKEND_PLAN.md §3`). The panel is prepared for it without extra work now:

- `src/lib/permissions.ts` exports `can(user, 'admission:approve')`. Today: `return user.userType === 'admin'`.
- `<Can permission="payment:refund">…</Can>` wraps sensitive buttons.
- Each sidebar item in `config/nav.ts` has an optional `permission`; hidden when `can()` is false.
- Route-level check in each page layout (`<RequirePermission>`) shows a 403 page.

When the backend enables RBAC, `/auth/me` returns `permissions[]` and only `can()` changes.
Future roles: `super_admin`, `admin`, `admission_officer`, `finance`, `content_manager`, `instructor`, `support`.

> The UI hides what a user cannot do, but **the backend is the real guard**. A 403 from the API always
> shows an "You don't have access" toast.

---

## 5. Data Layer Conventions

### 5.1 Axios client (`lib/api/client.ts`)

- `baseURL = NEXT_PUBLIC_API_URL` (e.g. `http://localhost:4000/api/v1`), `withCredentials: true`, `timeout: 20s`.
- Request interceptor: `Authorization: Bearer <token>`, `X-Requested-With`, `X-Request-Id`.
- Response interceptor: unwrap `{ success, data, meta }`; on error build `ApiError`; on 401 run silent refresh (one in flight).

### 5.2 Query keys (`lib/api/query-keys.ts`)

```ts
export const qk = {
  students: {
    all: ['students'] as const,
    list: (params: StudentListParams) => ['students', 'list', params] as const,
    detail: (id: string) => ['students', 'detail', id] as const,
  },
  admissions: { /* same shape */ },
  notifications: { list: (p) => [...], unreadCount: ['notifications', 'unread-count'] },
  // ...one factory per feature
};
```

### 5.3 QueryClient defaults

| Option | Value |
|---|---|
| `staleTime` | 30 s (lists), 5 min (catalog lookups, settings) |
| `retry` | 2 for network / 5xx, **0** for 4xx |
| `refetchOnWindowFocus` | true for lists and dashboard |
| `placeholderData` | `keepPreviousData` on paginated lists (no flicker between pages) |
| Mutations | Toast on success / error; invalidate the feature's `list` + `detail` keys |

Optimistic updates only where safe and reversible (mark notification read, toggle banner active).
Status changes such as approve / reject / refund **wait for the server**.

### 5.4 Real-time (Socket.IO)

Connect after login with `auth: { token: accessToken }`; reconnect with the new token after refresh.

| Event | Action in the panel |
|---|---|
| `notification:new` | Increase bell count, toast, invalidate `notifications` |
| `admin:admission:new` | Toast "New application", invalidate `admissions.list`, dashboard counts |
| `admin:payment:offline` | Toast, invalidate `payments.list` + offline queue |
| `payment:status` | Invalidate the payment detail if open |
| `document:status` | Invalidate the student detail / document queue |

REST stays the source of truth; socket events only **invalidate** queries — they never write into the cache directly.

### 5.5 File uploads (`features/files`)

```
1. POST /files/presign { fileName, mimeType, size, purpose } → { uploadUrl, fileId }
2. PUT uploadUrl (file, with progress bar)          — directly to S3 / local storage
3. POST /files/:id/complete                          → server verifies the object
4. Use fileId in the form (thumbnail, brochure, banner image, attachment)
```

Viewing a private file: `GET /files/:id/url` → short-lived signed URL, opened in a preview dialog
(image / PDF viewer). Signed URLs are never cached longer than their lifetime.

---

## 6. UI / UX Design System

### 6.1 Principles

Premium, clean and minimal. Blue and white. Data-dense but calm: an admin works in this tool all day.

### 6.2 Theme tokens (CSS variables, shadcn format)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--background` | white `#FFFFFF` | `#0B1220` | Page |
| `--card` | white | `#111A2E` | Cards, tables |
| `--muted` | `#F4F7FB` | `#16213A` | Table header, sidebar |
| `--primary` | blue `#1D4ED8` | `#3B82F6` | Buttons, links, active nav |
| `--primary-foreground` | white | white | Text on primary |
| `--border` | `#E3E8F0` | `#22304D` | Dividers |
| `--success` / `--warning` / `--destructive` | green / amber / red | lighter variants | Status badges, alerts |
| `--radius` | `0.625rem` | — | Cards, inputs |

- Font: **Inter**, via `next/font`.
- Numbers in tables use tabular figures; money right-aligned.
- Contrast checked to WCAG AA in both modes.

### 6.3 Layout

```
┌──────────┬─────────────────────────────────────────────────┐
│  Logo    │  Breadcrumbs            Search  🔔  ☀/🌙  👤       │
│──────────├─────────────────────────────────────────────────┤
│ Dashboard│  Page title                         [Primary CTA]│
│ Students │  Filters / toolbar                               │
│ Documents│  ┌─────────────────────────────────────────────┐ │
│ Degrees  │  │  Table / cards / form                       │ │
│ Programs │  │                                             │ │
│ Admission│  └─────────────────────────────────────────────┘ │
│ Courses  │  Pagination                                      │
│ Payments │                                                  │
│ ...      │                                                  │
└──────────┴─────────────────────────────────────────────────┘
```

- Sidebar: collapsible (icons only), grouped (Overview · People · Catalog · Operations · Content · System).
  On mobile / tablet it becomes a sheet (drawer).
- Topbar: global search (command palette `Ctrl/⌘ + K` — jump to pages, search students by name / code),
  notifications bell, theme, user menu.
- Detail pages: header with key facts + status badge + actions, then **tabs**.
- Long forms: sections in cards, sticky save bar at the bottom ("Unsaved changes — Save / Discard").
- Responsive: fully usable at 1280 px+; readable and operable on tablet and phone (tables scroll
  horizontally, key columns pinned).

### 6.4 States — required on every screen

| State | Component | Rule |
|---|---|---|
| Loading | `PageSkeleton`, table row skeletons | Same shape as the real content; no full-page spinners |
| Empty | `EmptyState` (icon, message, CTA) | Different message for "no data yet" vs "no results for these filters" (+ Clear filters) |
| Error | `ErrorState` (message, request id, Retry) | Retry calls `refetch()`; 403 and 404 have their own pages |
| Submitting | Disabled button + spinner | No double submit |
| Destructive actions | `ConfirmDialog` | Reject / block / refund / delete need confirmation; reject and refund need a reason |

### 6.5 Shared components (built once in Phase A)

`AppShell`, `Sidebar`, `Topbar`, `PageHeader`, `DataTable` (+ toolbar, faceted filters, date range,
column toggle, pagination, row actions, bulk select), `StatusBadge` (one colour map for every status enum),
`StatCard`, `ConfirmDialog`, `FormSection`,
`MoneyInput` (₹ in, paise out), `FileUpload` (drag-drop, progress, preview), `DocumentViewer`,
`RichTextEditor`, `DateRangePicker`, `Timeline` (status history), `EmptyState`, `ErrorState`, `Can`.

### 6.6 Language

- **English only.** Text is written directly in the components; there is no translation layer.
- Readable names for backend enum values (statuses, document types, education levels, …) live in `src/config/labels.ts`.
- Dates and money are formatted for `en-IN` (₹, lakh grouping).

---

## 7. Screen List (with API mapping)

### 7.1 Auth — Phase A

| Screen | Contents | API |
|---|---|---|
| Login | Email, password, show / hide, remember-me note, errors, lockout message | `POST /admin/auth/login` |
| Forgot password | Email → OTP sent | `POST /admin/auth/password/forgot` |
| Reset password | OTP + new password + strength meter | `POST /admin/auth/password/reset` |
| Account | Profile, change password, active sessions (revoke one / all) | `/auth/me`, `/auth/change-password`, `/auth/sessions`, `/auth/logout-all` |

### 7.2 Student Management — Phase A

| Screen | Contents | API |
|---|---|---|
| Students list | Table: code, name, email / phone, verification, status, profile %, joined. Filters: verification, status, date range, search. Export CSV (when backend adds it) | `GET /admin/students` |
| Student detail | Header (avatar, code, status, verification, actions: Block / Unblock). Tabs: **Profile** (personal, address, education, experience) · **Documents** (preview, verify, reject with reason) · **Admissions** (B) · **Payments** (C) · **Courses** (C) · **Activity** | `GET /admin/students/:id`, `PATCH /admin/students/:id/status` |
| Document verification queue | All `pending` documents across students, filter by type; preview side-by-side; Verify / Reject (reason). Keyboard: `V` verify, `R` reject, `→` next | `POST /admin/students/documents/:id/verify` · `/reject`, `GET /files/:id/url` |

Sensitive data: Aadhaar / PAN shown **masked only** (as stored); phone / email copy buttons; no bulk download of documents.

### 7.3 Notifications — Phase A (broadcast in Phase E)

| Screen | Contents | API |
|---|---|---|
| Bell dropdown | Latest 10, unread dot, Mark all read, link to full list | `GET /notifications`, `/notifications/unread-count`, `PATCH .../read-all` |
| Notifications page | Paginated, unread filter, click → deep link to the entity | `GET /notifications`, `PATCH /notifications/:id/read` |
| Broadcast (E) | Target: all / segment (degree, program, course, status) / one student; channels (in-app, push, email, SMS); title / body; preview; confirm with recipient count | `POST /admin/notifications/broadcast` |

### 7.4 Degrees & Programs — Phase B

| Screen | Contents | API |
|---|---|---|
| Degrees list | Table: title, university, level, mode, fees, status, featured, intakes. Filters: level, mode, status, search. Row actions: edit, publish / archive, delete | `GET /degrees` (+ admin filters), `PATCH /admin/degrees/:id/status`, `DELETE /admin/degrees/:id` |
| Degree form (create / edit) | Sections: **Basics** (title, slug auto, level, mode, duration, semesters) · **University** (name, logo, accreditation, location) · **Fees** (total, per semester, registration, EMI) · **Eligibility** · **Specializations** · **Curriculum** (semester → subjects, repeatable) · **Intakes** (name, start, deadline, seats) · **Required documents** · **Media** (thumbnail, brochure) · **Publishing** (status, featured, sort order). Save draft / Publish | `POST /admin/degrees`, `PATCH /admin/degrees/:id` |
| Programs list + form | Same pattern + type (training / certification / career / bootcamp), category, skills covered, placement assistance, linked courses, linked degree, batches | `/programs`, `/admin/programs` |

Delete is blocked by the backend when active admissions exist — the UI shows the reason and suggests "Archive".

### 7.5 Admission Management — Phase B

| Screen | Contents | API |
|---|---|---|
| Admissions list | Tabs by status with counts (Submitted · Under review · Documents required · Approved · Rejected · Enrolled · All). Columns: application no, student, target (degree / program), intake, submitted, assigned to, payment status. Filters: target, date range, assigned to, search. Export CSV | `GET /admin/admissions`, `GET /admin/admissions/export` |
| Admission detail | Header: application no, status badge, actions available **only for valid transitions**. Panels: student summary (link), target + specialization + intake, form snapshot, documents (preview / verify), fee snapshot + payment status, **status timeline**, review notes | `GET /admin/admissions/:id` |
| Actions | Assign officer · Request documents (choose types + note) · Approve (confirm fee request) · Reject (reason required) | `PATCH .../assign`, `POST .../request-documents`, `POST .../approve`, `POST .../reject` |

Status machine shown in the UI exactly as enforced by the backend:

```
draft → submitted → under_review ─┬→ approved → enrolled
                         ↑        ├→ rejected
                         └── documents_required
(any non-final) → withdrawn
```

A 409 (invalid transition, e.g. someone else already acted) → toast + refetch the detail.

### 7.6 LMS Management — Phase C

| Screen | Contents | API |
|---|---|---|
| Courses list | Title, category, level, price / free, lessons, learners, status, rating | `/admin/courses` |
| Course editor — **Details** tab | Title, slug, description, thumbnail, category, level, language, price (or free), certificate on/off, status | `POST/PATCH /admin/courses` |
| Course editor — **Curriculum** tab | Sections and lessons as a tree, drag-and-drop reorder (dnd-kit), add / edit lesson in a side sheet: type (video / article / pdf / quiz / live), video upload or URL + duration, rich-text content, attachments, free preview toggle | `/admin/courses/:id/sections`, `/admin/lessons` (+ reorder) |
| Course editor — **Assessments** tab | Quiz builder: settings (time limit, pass %, max attempts, shuffle) + questions (single / multiple / true-false / short), options, correct answers, marks, explanation | `/admin/assessments` |
| Course editor — **Learners** tab | Enrolled students, progress %, last activity, completed, certificate; manual enrol dialog | `GET /admin/courses/:id/learners`, `POST /admin/enrollments` |

### 7.7 Payment Management — Phase C

| Screen | Contents | API |
|---|---|---|
| Payments list | Payment no, student, purpose, amount (₹), channel (in-app / link / offline), status, date. Filters: status, channel, purpose, date range, student. Totals for the current filter. Export CSV | `GET /admin/payments`, `/admin/payments/export` |
| Payment detail | Amount, purpose + link to admission / course, gateway ids (copy), **transaction ledger** (charges, refunds), receipt download, timeline | `GET /admin/payments/:id` |
| Offline verification queue | Pending offline proofs: mode, UTR, paid-on date, proof file preview. Approve / Reject (reason) | `POST /admin/payments/:id/verify-offline` |
| Refund | Full or partial (max = refundable amount), reason, confirm dialog showing the amount in words | `POST /admin/payments/:id/refund` |
| Payment link | Create a Razorpay payment link for a student / admission and send by SMS / email | `POST /payments/links` |

Amounts are **never** edited on the client for in-app payments — they come from the server.

### 7.8 Jobs & Placements — Phase D

| Screen | Contents |
|---|---|
| Jobs list + form | Title, company, location, type, salary range, skills, eligibility, deadline, status |
| Job applications | Per job: applicants, resume preview, status pipeline (applied → shortlisted → interview → offered / rejected → hired), bulk status change |
| Placements | Student, company, package, joining date, offer letter upload; placement stats |

### 7.9 Dashboard & Reports — Phase E

| Screen | Contents | API |
|---|---|---|
| Dashboard | KPI cards (total students, new this period, pending documents, admissions pending review, revenue this month, active learners) with change vs previous period · Revenue line chart · Admissions by status (bar) · Recent admissions table · Offline payments waiting · Date range selector | `GET /admin/reports/overview` |
| Reports | Tabs: **Revenue** (by day / month, by purpose, by channel) · **Admissions** (funnel: submitted → approved → enrolled, conversion %) · **Courses** (enrolments, completion rate) · Export CSV for each | `/admin/reports/revenue`, `/admissions`, `/courses` |

### 7.10 CMS, Settings & System — Phase E

| Screen | Contents | API |
|---|---|---|
| Banners | List with image preview, placement, platforms, schedule (start / end), active toggle, drag-to-reorder; form with link target (degree / program / course / URL) | `/admin/cms/banners` |
| Pages & FAQs | Slug, type (page / faq / policy), title + rich-text content, status | `/admin/cms/pages` |
| Settings | Groups as tabs: **General** (support contact) · **App** (min app version, maintenance mode) · **Payment** (methods enabled) · **Notification** · **Feature flags** (AI off) | `GET/PATCH /admin/settings` |
| Audit logs | Actor, action, entity (link), date, before / after diff viewer; filters | `GET /admin/audit-logs` |
| Staff & roles (optional) | Staff list, invite, deactivate; role editor with permission checkboxes grouped by module | `/admin/staff`, `/admin/roles`, `/admin/permissions` |

### 7.11 System pages

`/login`, `/403`, `/404`, error boundary per route segment, maintenance banner (from public settings), offline banner.

---

## 8. Forms Standard

- React Hook Form + Zod resolver; schema in `features/<x>/schemas.ts`.
- Inline field errors; backend `details` mapped onto fields; a top error alert for non-field errors.
- Slug auto-generated from the English title, editable, checked for format.
- Money fields in ₹ (two decimals) converted to paise on submit.
- Unsaved-changes guard on leave (`beforeunload` + in-app navigation prompt).
- Submit button disabled while pending; success toast + redirect / close sheet.

---

## 9. Tables Standard

- One `DataTable` component on TanStack Table with **manual** pagination / sorting / filtering (server-side).
- URL is the state: `?page=2&limit=20&sort=-createdAt&status=submitted&search=rahul` (nuqs).
- Search input debounced 400 ms; page resets to 1 when a filter changes.
- Column visibility and density saved per table (Zustand `persist`).
- Row click opens detail; row actions in a `⋯` menu; bulk select where the backend supports bulk actions.
- Sticky header, pinned first column on small screens, skeleton rows on load.

---

## 10. Security (frontend)

| Area | Rule |
|---|---|
| Tokens | Access token in memory only; refresh token only in the httpOnly cookie; nothing in localStorage / sessionStorage |
| CSRF | `X-Requested-With` on every request; SameSite=Strict cookie (backend) |
| XSS | No `dangerouslySetInnerHTML` except sanitized rich text (DOMPurify); strict CSP headers in `next.config.ts` |
| Headers | CSP, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, HSTS (prod) |
| Secrets | Only `NEXT_PUBLIC_*` values reach the browser, and they hold no secrets (Razorpay secret, API keys stay in the backend) |
| PII | Masked IDs, no student data in logs / analytics / error reports (Sentry `beforeSend` scrubbing), signed URLs for documents |
| Session | Idle timeout, multi-tab logout, logout clears the query cache |
| Dependencies | `npm audit` in CI, Dependabot / Renovate |
| Errors | Users see friendly messages + request id; never stack traces |

---

## 11. Environment Variables (`.env.example`)

```env
# API
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000

# App
NEXT_PUBLIC_APP_NAME=Ascend Talent Admin
NEXT_PUBLIC_DEFAULT_LOCALE=en
NEXT_PUBLIC_IDLE_TIMEOUT_MIN=30

# Monitoring (optional)
NEXT_PUBLIC_SENTRY_DSN=
SENTRY_AUTH_TOKEN=
```

- Validated with zod at startup (`src/lib/env.ts`); the build fails if a required value is missing.
- Dev server runs on **port 3001** — this matches the backend's `CORS_ORIGINS` and `SOCKET_CORS_ORIGINS`.

---

## 12. Testing Strategy

| Level | Tool | Scope |
|---|---|---|
| Unit | Vitest | `format.ts` (money, dates), permission helper, query-key factories, zod schemas |
| Component | Vitest + React Testing Library + MSW | Forms (validation, server errors), DataTable (filters → URL → request), status actions, empty / error states |
| Integration | MSW | Auth interceptor: 401 → single refresh → retry; refresh fail → logout |
| E2E | Playwright against the real backend (test DB) | Login → students → verify document; (B) approve admission; (C) verify offline payment, refund; logout |
| Accessibility | `@axe-core/playwright` | No serious violations on main pages |
| Visual check | Playwright screenshots | Light + dark on key pages |
| Targets | ≥ 70 % coverage on `features/*/hooks` and `lib/`; every module has at least one E2E happy path | |

**Rule for every phase:** build → tests pass → typecheck + lint clean → manual check in light/dark → review → next phase.

---

## 13. Performance & Deployment

- Route-level code splitting (App Router does it); heavy libraries (Tiptap, Recharts, PDF viewer) loaded with `next/dynamic`.
- `next/image` for thumbnails; images served via signed / CDN URLs.
- Prefetch the detail query on row hover for instant detail pages.
- Bundle check with `@next/bundle-analyzer`; target first load JS < 250 KB on list pages.
- **Hosting:** Vercel (simplest), or `next build` + `next start` with PM2 behind Nginx on the same server as the API.
- **Domains:** `admin.<domain>` and `api.<domain>` — same site, so the SameSite=Strict refresh cookie works.
- **Envs:** development → staging → production, each with its own `NEXT_PUBLIC_API_URL`.
- **CI (GitHub Actions):** install → lint → typecheck → unit tests → build → Playwright (on staging) → deploy.
- **Monitoring:** Sentry (errors, with PII scrubbing), Vercel / uptime checks.

---

## 14. Phase-wise Development Plan

Admin phases follow the backend: a module is built in the panel **as soon as its API is ready**, so each
feature works end-to-end (mobile app + admin panel) when its backend phase closes.

### Phase Status

| Phase | Weeks | Scope | Depends on backend | Status |
|---|---|---|---|---|
| **A** | 1–2 | Setup, design system, auth, layout, students, documents, notifications | Phase 2 ✅ | 🟡 **Mostly done** (2026-12-16) |
| **B** | 3–4 | Degrees, programs, admissions | Phase 3 ✅ | ✅ **Done** (2026-12-17) |
| **C** | 5–7 | LMS management, payments | Phase 4 ✅ | ✅ **Done** (2026-12-17; LMS on branch `phase-c-lms`) |
| **D** | 8 | Jobs & placements | Phase 6 | ⬜ |
| **E** | 9–10 | Dashboard, reports, CMS, broadcast, settings, audit logs, (staff & roles) | Phase 7 | ⬜ |
| **F** | 11–12 | Hardening, tests, performance, deployment | Phase 8 | ⬜ |
| — | — | AI module admin views (usage, conversations, templates) | Phase 5 | 🔒 Future |

---

### Phase A — Foundation, Auth, Students 🟡

**Setup**
- [x] Next.js 16 (App Router, TypeScript strict, Tailwind v4, ESLint, `src/`), dev port 3001 — set up by hand (folder name has a space)
- [x] shadcn/ui (`components.json`) + base components (calendar comes with the date-range picker in Phase B)
- [x] Theme tokens (blue / white, light / dark), Inter, next-themes
- [x] English only — translation layer (next-intl, en/hi messages, language switch) removed 2026-12-16; enum values shown via `config/labels.ts`
- [x] TanStack Query provider + devtools, Zustand stores, Axios client + `ApiError`, env validation
- [x] Prettier, ESLint, Vitest + RTL + MSW (17 tests)
- [ ] Husky + lint-staged (needs a git repo), Playwright E2E
- [x] `.env.example`, README (setup, scripts)

**Shell & shared components**
- [x] AppShell: sidebar (collapsible, grouped, mobile sheet), topbar, user menu
- [x] DataTable kit (server-side, column toggle, density), StatusBadge, PageHeader, EmptyState, ErrorState, skeletons, ConfirmDialog, ReasonDialog, StatCard
- [x] DocumentViewer (image / PDF via signed URL)
- [x] FileUpload (presign → PUT → complete, built in Phase B)
- [ ] Breadcrumbs, command palette

**Auth**
- [x] Login, forgot password, reset password
- [x] AuthGuard (refresh on boot), silent refresh with request queue (single refresh per tab + Web Lock across tabs), logout, multi-tab logout, idle timeout
- [x] Account page: change password, sessions list / revoke, logout-all (theme is in the topbar)

**Modules on ready APIs**
- [x] Students list (server-side table, filters in URL) + detail (profile / documents / activity tabs, block / unblock)
- [x] Document verification in student detail (preview, verify, reject with reason)
- [ ] Separate document queue page — **needs a backend endpoint** listing pending documents across students; for now the home page and `/students?verification=pending` serve as the queue
- [x] Notifications bell + page, Socket.IO connection (re-auths on expired token), real-time toasts
- [x] Home page with live counts (students, pending verification, blocked, unread) + "awaiting review" and "newest" lists

**Verified 2026-12-16:** typecheck, lint, production build and unit tests pass; the panel's API calls were replayed against the
running backend (login, cookie refresh + rotation, CSRF refusal, me, students with filters, notifications, sessions,
logout, refresh refused after logout) — all pass. Not yet tested: clicking through the UI in a browser with real student data.

**Exit criteria:** Admin logs in, survives a page reload without re-login, finds a student, previews and
verifies a document — the student gets the notification in the mobile app; logout works in all tabs.
Works in light/dark; tests and E2E pass.

---

### Phase B — Catalog & Admissions ✅

- [x] Degrees: list (status tabs, search), create / edit form (all sections), publish / unpublish / archive, delete (backend guard message shown)
- [x] Programs: same pattern + type, category, skills, placement assistance, linked degree
- [ ] Programs: batches, linked courses — **not in the backend yet**
- [x] Shared: `MoneyInput`, `NumberInput`, `TagsInput`, `FileUpload`, repeatable field arrays (highlights, intakes, curriculum), slug field
- [x] Admissions: status / type / reviewer / date-range filters, search, sort, detail page, status timeline, admin activity
- [ ] Status tabs **with counts** — needs a counts endpoint; a status filter is used instead
- [x] Actions: assign to me / unassign, request documents, approve, reject (reason), mark enrolled — only valid transitions shown; 409 → toast + refetch
- [ ] Assign to another admin — needs an admin-list endpoint; only "assign to me" for now
- [x] CSV export, real-time `admission:submitted` / `admission:updated`
- [x] Student detail → Applications tab; home page "New applications" count

**Verified 2026-12-17:** typecheck, lint, build and 21 unit tests pass; catalog create / update / validation errors / list /
publish / archive / delete and admissions list / filters / export / 404 replayed against the running backend — all pass.
Not yet tested: the admission detail with a real application (the DB has none), uploads to real S3 (bucket CORS must allow
`PUT` from the panel origin), clicking through in a browser.

**Exit criteria:** Student applies from the app → it appears live in the panel → admin approves → student gets the notification instantly.

---

### Phase C — LMS & Payments ✅

- [x] Courses list (status tabs, search) + editor tabs: Details, Curriculum, Quizzes, Learners; publish / unpublish / archive / delete
- [x] Curriculum: add / rename / delete sections, reorder sections and lessons with up / down buttons (no drag-and-drop library)
- [x] Lesson editor side sheet: video (upload / YouTube / Vimeo / URL), article (Markdown text, as the backend stores it), PDF, quiz; attachments, duration, free preview, publish — with the backend's publish rules checked before saving
- [x] Quiz builder: settings (kind, linked quiz lesson, pass mark, time limit, max attempts, shuffle), questions (single / multiple / true-false, marks, explanation), publish, delete, attempts list
- [x] Learners tab: progress, status, source; manual enrolment (student search), remove access, certificate download
- [ ] Student detail → Courses tab — needs a backend endpoint listing one student's enrollments
- [x] Payments list (collected / refunded / net totals, filters in URL, search, CSV export, reconcile), detail with transaction ledger, gateway ids (copy), receipt download
- [x] Offline verification queue (quick filter + home count, proof preview, approve / reject with reason)
- [x] Refund dialog (full / partial, max = refundable), payment link creation from the admission page (installment / full, copy link)
- [x] Student detail → Payments tab; real-time `payment:offline_submitted` / `payment:updated`

Payments go through **Stripe** in the backend (mock gateway in development), not Razorpay.

**LMS verified 2026-12-17:** course create / update / publish rules, sections (add, rename, reorder, delete guard), lessons
(create, publish rules, move section, reorder), quiz create / update keeping ids / publish / attempts, learners, enrolment
validation and cleanup replayed against the running backend — all pass. Not yet tested: manual enrolment with a real
student (the DB has none), video / PDF uploads to real S3, clicking through in a browser.

**Payments verified 2026-12-17:** typecheck, lint, build and unit tests pass; payments list / filters / totals / export / reconcile /
validation and 404 paths replayed against the running backend — all pass. Not yet tested with real payments (the DB has
none): detail, ledger, offline approve / reject, refund, receipt and payment links.

**Exit criteria:** Admin builds a course with a quiz; an offline payment proof from the app is verified in the
panel; a refund in Razorpay test mode shows up in the ledger.

---

### Phase D — Jobs & Placements ⬜

- [ ] Jobs CRUD, applications pipeline per job, resume preview
- [ ] Placements CRUD with offer letter upload, placement stats

---

### Phase E — Dashboard, Reports, CMS & Settings ⬜

- [ ] Dashboard KPIs + charts + date range (replaces the Phase A home page)
- [ ] Reports: revenue, admissions funnel, courses; CSV export
- [ ] Banners (schedule, reorder), pages & FAQs (rich text)
- [ ] Broadcast notifications (segments, channels, preview, recipient count)
- [ ] Settings (grouped tabs, feature flags), audit log viewer with diff
- [ ] (Optional) Staff & roles — switch `can()` to real permissions

---

### Phase F — Hardening & Deployment ⬜

- [ ] Security headers + CSP, DOMPurify on rich text, Sentry with PII scrubbing
- [ ] Accessibility pass (axe, keyboard navigation, focus states)
- [ ] Performance pass (bundle analysis, dynamic imports, prefetching)
- [ ] Full E2E suite for all modules on staging
- [ ] CI/CD (GitHub Actions), staging → production, custom domain `admin.<domain>`
- [ ] Admin user guide (short, with screenshots)

---

## 15. Definition of Done (every screen)

- [ ] Connected to the real API — no dummy buttons, no static data
- [ ] Loading, empty, error and forbidden states
- [ ] Form validation (client + server errors shown on fields)
- [ ] Light + dark mode checked
- [ ] Responsive (desktop, tablet, phone)
- [ ] Keyboard accessible, labels on all inputs
- [ ] Tests written and passing; typecheck + lint clean
- [ ] Sensitive actions confirmed and (backend) audit-logged

---

## 16. Open Questions (need confirmation)

1. **7th admin module** — the requirement lists 6. Assumed *Staff, Roles & Permissions* (backend plan §11 Q2). Confirm, or is it Reports / Jobs?
2. **RBAC** — do we need multiple admin roles at launch, or is "all admins have full access" fine for v1?
3. **Admin 2FA** — required at launch (TOTP / email OTP)? Backend lists it as optional later.
4. **Hosting** — Vercel or self-hosted next to the API?
5. **Partner universities** — do universities need their own login to this panel (a "university" role with access only to their degrees and admissions)?
6. **Export formats** — CSV only, or also Excel / PDF?
7. **Brand assets** — logo, exact brand blue, fonts. Until then the tokens in §6.2 are used.
8. ~~Admin language~~ — **decided 2026-12-16:** English only, no Hindi in the admin panel.
