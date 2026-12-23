# ProdMon OS — Manufacturing Production Monitoring

A responsive frontend for production supervisors. It covers plant KPIs, machine status, work orders and alerts, built on **fictional local data**, with no backend.

> **Status:** Phase 11 (testing, performance and release-candidate build) done; all four modules are complete: the dashboard (`/`), machines (`/machines`), work orders (`/work-orders`, `/work-orders/[id]`, with the status update and delay-reason flow) and alerts (`/alerts`, with details and acknowledgement). See [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md) and the [component guide](COMPONENTS.md).

## Prerequisites

- Node.js **22.13 or later** (developed on 22.14.0). With Node below 22.18, `npm ci` prints `EBADENGINE` warnings for two ESLint cache dependencies (`hookified`, `hashery`); they're dev-only and lint still works, but Node 22.18+ installs without warnings.
- npm 10 or later

## Setup and scripts

```bash
npm install                     # install exact versions from package-lock.json
npm run dev                     # development server at http://localhost:3000
npm run build && npm run start  # production build and server
```

| Script | Purpose |
| --- | --- |
| `npm run lint` | ESLint (Next.js core-web-vitals and TypeScript rules) |
| `npm run typecheck` | `next typegen` (route types), then `tsc --noEmit` (strict) |
| `npm run test` | Vitest unit and component tests (`tests/unit`) |
| `npm run test:e2e` | Playwright browser tests (`tests/e2e`) against the **production build**. Run `npm run build` first. The first run needs `npx playwright install chromium`. |
| `npm run check` | Runs lint, typecheck and unit tests together |

## Demo data

- The seed is `data/Production_Monitoring_Mock_Data.json`. The app treats it as read-only and never modifies it.
- Demo reference time: **22 Dec 2026, 18:00 IST** (Asia/Kolkata). Default filter: All Plants / All Shifts / 22 Dec 2026.
- All plants, people, orders and alerts are fictional.
- Status updates and alert acknowledgements are saved in this browser's localStorage, under the key `prodmon-os:demo-overrides`. Clear that key (or site data) to return to the original demo data. If storage is blocked, changes last only for the current visit, and a message says so.
- "Now" for overdue checks is the latest machine snapshot for the selected date and shift (22 Dec: 18:00, or 14:00 for Shift A), never the computer's clock.

## Stack

Next.js 16.5 (App Router, Cache Components) · React 19.3 · TypeScript 5.9 (strict) · Tailwind CSS 4.3 · Recharts 3 · Vitest 5 + Testing Library · Playwright.

The Inter and JetBrains Mono fonts are self-hosted through `next/font`: they're downloaded at build time, so the browser never requests them from Google.

Icons are 38 [Material Symbols](https://github.com/google/material-design-icons) Outlined paths (Apache License 2.0, © Google). They were copied from `@material-symbols/svg-400@0.51.0` into `src/components/ui/icon-paths.ts`, so the app has no icon font or runtime icon package.

## Project layout

```text
data/        unchanged source JSON (read-only seed)
docs/        brief, PRD, research PDFs, DESIGN.md (unchanged inputs)
src/app/     routes: /, /machines, /work-orders, /work-orders/[id], /alerts, plus loading/error/not-found
src/components/  ui/ primitives, feedback/ states and toast, layout/ navigation, page header, filters
src/context/ AppDataProvider (seed + saved local edits, shared by every screen)
src/hooks/   useGlobalFilters (URL-backed Plant / Shift / Date)
src/lib/     routes.ts, filters.ts, seed.ts + validate-dataset.ts, store/ (overrides, localStorage store), status.ts
src/types/   domain.ts (entities), status.ts
src/utils/   kpi.ts, time.ts (demo clock), transitions.ts, sorting.ts, pagination.ts, alerts.ts, format.ts
tests/unit/  Vitest
tests/e2e/   Playwright (desktop 1440, tablet 768, mobile 390, plus a 320px check)
```

## Rendering and performance

- Pages are server-rendered shells (header, skeleton) with client views inside `Suspense`; the data is local, so there are no API calls.
- The trend chart (Recharts, the largest dependency) loads as a separate chunk behind a same-size skeleton, so the KPIs, alerts, orders and floor schematic don't wait for it.
- Fonts are self-hosted with `next/font`; the phone header line is truncated so the font swap causes no layout shift.
- Measured locally in Phase 11 (single runs, production build): CLS 0.000 on all routes, 206–214 KB gzip of JS to render a route, only localhost requests. Details in [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md).

The design rationale, screenshots and AI/tool disclosure are added in Phase 12.
