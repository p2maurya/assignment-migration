# Bulk Email Sender — SvelteKit Frontend


live link:https://assignment-migration-2.onrender.com

A modern SvelteKit frontend for the Bulk Email Sender platform, talking to the
existing Hono backend (`../assignment`) over its REST API. Built with Svelte 5
runes, TypeScript, and no external UI framework (hand-rolled design system in
`src/app.css`).

## ✨ Features

- **Auth** — Login / Register with client-side validation, session-cookie
  based auth, auto-redirect for guests vs. signed-in users (`AuthGuard`).
- **SMTP Configurations** — Create, edit, delete, test-connection, and
  set-default for multiple SMTP accounts.
- **Send a Campaign** — Excel contact upload with live preview, a lightweight
  rich-text editor (bold/italic/underline/lists/links) with `{{Variable}}`
  placeholder insertion, or an HTML template upload alternative. Supports
  immediate send, batch sending (batch size / email delay / batch delay), and
  scheduling for a future date & time with optional email/browser
  notifications.
- **Dashboard** — Live stats, an active-batch monitor with pause/resume/cancel
  controls, and a preview of upcoming scheduled jobs. Uses the backend's
  smart-polling endpoint so it only polls quickly while a job is actually
  running.
- **Scheduled Jobs** — Full list of scheduled campaigns with cancellation.
- **Reports** — Live log stats, search + status filter + sort, CSV/JSON
  export, and clear-all with a confirmation dialog.

## 🗂️ Project structure

```
src/
├── routes/
│   ├── login/+page.svelte
│   ├── register/+page.svelte
│   ├── dashboard/+page.svelte
│   ├── send/+page.svelte          # main "compose & send" feature
│   ├── scheduled/+page.svelte
│   ├── reports/+page.svelte
│   ├── configs/+page.svelte
│   └── +layout.svelte             # global styles + toast host
├── lib/
│   ├── api.ts                     # single source of truth for every API call
│   ├── types.ts                   # shared TypeScript types
│   ├── stores/
│   │   ├── auth.ts                # current user / auth status store
│   │   └── toast.ts                # toast notification store
│   └── components/
│       ├── Navbar.svelte
│       ├── AuthGuard.svelte        # wraps protected pages, redirects guests
│       ├── ConfirmModal.svelte
│       └── ToastHost.svelte
└── app.css                        # design tokens & shared component styles
```

## 🚀 Getting started

### 1. Start the backend

The backend is untouched and still runs on Bun exactly as before:

```bash
cd ../assignment
bun install
bun run dev   # http://localhost:3000
```

### 2. Start the frontend

```bash
cd frontend
npm install
npm run dev   # http://localhost:5173
```

In development, `vite.config.ts` proxies every backend path (`/auth`,
`/config`, `/send`, `/report`, `/dashboard`, `/scheduled-jobs`,
`/batch-*`, `/parse-excel`, `/provider-info`, etc.) to
`http://localhost:3000`, so session cookies stay same-origin and no CORS
configuration is required.

### 3. Build for production

```bash
npm run build
npm run preview
```

## 🌐 Deploying (separate domains, e.g. Vercel + Render)

If the frontend and backend are deployed on **different domains**, the
backend's session cookie (`sameSite: "lax"`) won't be sent on cross-site
requests — the browser blocks it. Rather than changing the backend, this
app includes a **server-side proxy layer** so the browser only ever talks
to one origin (this frontend), and the frontend forwards requests to the
real backend behind the scenes:

- `src/lib/server/proxy.ts` — the forwarding helper
- `src/routes/**/+server.ts` — one file per backend path (`/auth/*`,
  `/config/*`, `/report/*`, `/send`, `/parse-excel`, `/provider-info`,
  `/batch-*`, `/scheduled-jobs*`, `/dashboard/poll-status`,
  `/dashboard/data`) that calls the helper

**To deploy:**
1. Deploy the backend as-is (e.g. to Render) and note its public URL.
2. Deploy this `frontend/` folder (e.g. to Vercel).
3. In your hosting provider's project settings, set an environment
   variable: `BACKEND_URL=https://your-backend.onrender.com` (no trailing
   slash).
4. Redeploy. The browser now only ever calls your frontend's own domain;
   this server transparently relays everything (including cookies) to the
   backend.

Locally, none of this matters — the Vite dev proxy in `vite.config.ts`
already forwards straight to `http://localhost:3000`.

## 🔌 API client

All backend calls live in `src/lib/api.ts`, grouped by feature:
`authApi`, `configApi`, `sendApi`, `dashboardApi`, `reportApi`. Every function
returns the backend's parsed JSON response and throws an `ApiError` on
non-2xx responses, which pages catch to show a toast.

## 🧵 State management

- `$lib/stores/auth.ts` — holds the current signed-in user; pages call
  `authApi.me()` on mount (via `AuthGuard`) to hydrate it from the session
  cookie.
- `$lib/stores/toast.ts` — simple toast queue used across every page for
  success/error/info feedback.
- Everything else is local component state using Svelte 5 runes (`$state`,
  `$derived`).

## ✅ Notes

- The rich-text editor is a small `contenteditable` implementation (no extra
  dependency) supporting bold/italic/underline/lists/links and
  `{{Variable}}` insertion — enough for the placeholder-driven HTML emails
  this app sends, without pulling in Quill/TipTap.
- Scheduled times are sent to the backend as ISO/UTC strings, matching what
  `schedulerService` expects.
