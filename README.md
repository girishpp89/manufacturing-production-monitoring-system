# ProdMon OS — Manufacturing Production Monitoring

A responsive frontend for production supervisors. It covers plant KPIs, machine status, work orders and alerts, built on **fictional local data**, with no backend.

> **Status:** submission candidate (Phase 12). Added afterwards at the owner's request: a demo sign-in, a first-run guided tour, global filters in a drawer, themed dropdowns, and sliding drawers and sheets. All four modules are complete: the dashboard (`/`), machines (`/machines`), work orders (`/work-orders`, `/work-orders/[id]`, with the status update and delay-reason flow) and alerts (`/alerts`, with details and acknowledgement). See [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md) and the [component guide](COMPONENTS.md).

## Prerequisites

- Node.js **22.13 or later** (developed on 22.14.0). With Node below 22.18, `npm ci` prints `EBADENGINE` warnings for two ESLint cache dependencies (`hookified`, `hashery`); they're dev-only and lint still works, but Node 22.18+ installs without warnings.
- npm 10 or later

## Setup and scripts

```bash
npm ci                          # install exact versions from package-lock.json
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

**Windows note:** if `npm test` reports *"Vitest failed to find the current suite"* for every file, the terminal opened the project with a lowercase drive letter (e.g. `d:\...`, which VS Code's terminal sometimes does). Vitest then loads two copies of itself. `cd` into the project with an uppercase drive letter (`cd D:\...`) and run it again.

## Demo sign-in

The app opens on a sign-in page for the Shift Supervisor. Use the demo account shown on that page:

| Username | Password |
| --- | --- |
| `supervisor` | `Shift@2026` |

- Hover, focus or tap **Demo credentials** (info icon) under the Sign in button to see them in a popover; "Fill in demo credentials" there fills both fields.
- A link to any page while signed out (for example `/alerts?date=2026-12-21`) opens sign-in first, then returns to that exact page and filters.
- **Log out**: the sidebar footer (desktop), the icon at the bottom of the rail (tablet), or the account button in the page header (phones). Logging out keeps your saved demo edits.
- You stay signed in for 7 days or until you log out (cookie `prodmon-os-session`).
- **This is a demo gate, not security.** The credentials are public, checked in the browser, and the session is a plain cookie that a Next.js proxy checks before each page. There is no user database, password storage or server-side session.

## First-run tour

The first time the Dashboard opens in a browser, a welcome dialog offers an 8-step guided tour for a new Shift Supervisor. The tour covers the filters, the exception KPIs, Priority Alerts, Recent Work Orders, the floor schematic and the navigation. Each step highlights the real part of the page and explains what to do there.

- **Not now**, Escape or × closes the welcome; it doesn't come back. **Help** (the `?` button in every page header) replays the tour any time. From another page it opens the Dashboard first, keeping the global filters.
- In the tour: **Next** / **Back** or the arrow keys move between steps. **Skip tour** or Escape ends it, and focus returns to Help.
- The tour is orientation only: it never changes data, filters or alert state.
- Whether the tour was seen is stored in this browser under the localStorage key `prodmon-os:onboarding:v1`; delete it to see the welcome again.

## Demo data

- The seed is `data/Production_Monitoring_Mock_Data.json`. The app treats it as read-only and never modifies it.
- Demo reference time: **22 Dec 2026, 18:00 IST** (Asia/Kolkata). Default filter: All Plants / All Shifts / 22 Dec 2026.
- All plants, people, orders and alerts are fictional.
- Status updates and alert acknowledgements are saved in this browser's localStorage, under the key `prodmon-os:demo-overrides`. Clear that key (or site data) to return to the original demo data. If storage is blocked, changes last only for the current visit, and a message says so.
- "Now" for overdue checks is the latest machine snapshot for the selected date and shift (22 Dec: 18:00, or 14:00 for Shift A), never the computer's clock.

## Stack

Next.js 16.5 (App Router, Cache Components) · React 19.3 · TypeScript 5.9 (strict) · Tailwind CSS 4.3 · Recharts 3 · Vitest 5 + Testing Library · Playwright.

The Inter and JetBrains Mono fonts are self-hosted through `next/font`: they're downloaded at build time, so the browser never requests them from Google.

Icons are 45 [Material Symbols](https://github.com/google/material-design-icons) Outlined paths (Apache License 2.0, © Google). They were copied from `@material-symbols/svg-400@0.51.0` into `src/components/ui/icon-paths.ts`, so the app has no icon font or runtime icon package.

## Project layout

```text
data/        unchanged source JSON (read-only seed)
docs/        brief, PRD, research PDFs, DESIGN.md (unchanged inputs)
src/app/     routes: /, /machines, /work-orders, /work-orders/[id], /alerts, plus loading/error/not-found
src/proxy.ts demo sign-in check before each page
src/components/  ui/ primitives (incl. Select, Dialog), feedback/ states and toast, layout/ navigation,
             page header, filter drawer; dashboard/, machines/, work-orders/, alerts/ screens;
             auth/ sign-in; onboarding/ welcome dialog and guided tour
src/context/ AppDataProvider (seed + saved local edits, shared by every screen)
src/hooks/   useGlobalFilters (URL-backed Plant / Shift / Date), useQueryParamDrawer, useRetainedValue, useElementWidth
src/lib/     routes.ts, filters.ts, seed.ts + validate-dataset.ts, store/ (overrides, localStorage store), status.ts,
             auth.ts (demo sign-in), onboarding.ts (tour steps), list-memory.ts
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

## Design links

| Source | Link |
| --- | --- |
| Figma high-fidelity design (desktop, tablet, mobile; Dev Mode) | https://www.figma.com/design/m4eWE5WXyFI4tLdFsVqSOV/ProdMon-OS-%7C-High-Fidelity-UI?node-id=0-1&m=dev |
| Figma interactive prototype | https://www.figma.com/proto/m4eWE5WXyFI4tLdFsVqSOV/ProdMon-OS-%7C-High-Fidelity-UI?node-id=0-1 |
| Google Stitch mobile exploration | https://stitch.google.com/projects/13486930095058399426 |

Design system: [docs/DESIGN.md](docs/DESIGN.md) (tokens) and [COMPONENTS.md](COMPONENTS.md) (how the code implements them).

## Screenshots

All images in [`screenshots/`](screenshots/) are captured from the running production build (`next start`, Chromium via Playwright), with fresh browser storage, so they show the original demo data unless the name says otherwise. They are not Figma exports.

| Area | Files |
| --- | --- |
| Sign-in | `login-{desktop-1440,tablet-768,mobile-390,mobile-320}`, `login-error-desktop-1440` (wrong password), `login-credentials-popover-{desktop-1440,mobile-390}`, `logout-confirm-desktop-1440`, `logout-confirm-mobile-390` |
| First-run tour | `onboarding-welcome-desktop-1440`, `onboarding-step-desktop-1440` (Priority Alerts highlighted), `onboarding-step-mobile-390` (Filters button highlighted) |
| Global filters | `filters-drawer-desktop-1440` (right-hand drawer), `filters-sheet-mobile-390` (bottom sheet) |
| Dashboard | `dashboard-desktop-1440`, `dashboard-tablet-768`, `dashboard-mobile-390`, `dashboard-mobile-320`, `dashboard-plant-b-desktop-1440` (filtered), `dashboard-trend-table-desktop-1440` (chart data table) |
| Machines | `machines-{desktop-1440,tablet-768,mobile-390}`, `machine-inspection-desktop-1440`, `machine-inspection-mobile-390`, `machine-inspection-from-floor-svg-desktop-1440` (M04 opened from the schematic with the keyboard) |
| Work orders | `work-orders-{desktop-1440,tablet-768,mobile-390}`, `work-orders-no-results-desktop-1440`, `work-order-detail-{desktop-1440,tablet-768,mobile-390}`, `work-order-update-desktop-1440`, `work-order-update-mobile-390`, `work-order-update-validation-mobile-390` (blank reason rejected), `work-order-saved-history-desktop-1440` (saved reason, history entry, toast), `work-order-not-found-desktop-1440` |
| Alerts | `alerts-{desktop-1440,tablet-768,mobile-390}`, `alert-detail-desktop-1440`, `alerts-acknowledgement-desktop-1440`, `alerts-acknowledgement-mobile-390`, `alerts-acknowledged-desktop-1440` (count 3 → 2, AL-001 kept and marked), `alerts-empty-context-mobile-390` (21 Dec has no alerts) |

## Design rationale

The persona, journey and workflows in `docs/` are scenario-based assumptions written for this assignment, not findings from user research.

- **Who it is for.** The main user is a shift supervisor who checks the floor between other tasks, often on a tablet or phone. The questions they need answered fast are "what is behind, what is broken, and what needs me now?", so every screen starts with exceptions.
- **Exception-first hierarchy.** The dashboard opens with shortfall, overdue orders, machine availability and rejection, before the plain totals. Lists sort by urgency by default: overdue and delayed orders, then priority; faults, then maintenance, then idle machines; unacknowledged alerts, then severity. Below 1440px, alerts move above the orders table, matching the tablet and phone frames.
- **Honest numbers.** All figures are calculated from the JSON for the selected plant, shift and date. Nothing is hard-coded, and the JSON's `expectedKpis` are used only as a test oracle. "Now" is the demo reference time, not the computer's clock. Rejection shows N/A when nothing was produced. Availability is a snapshot count, not uptime or OEE. Overdue is a flag that can sit next to Running. Acknowledging an alert records review; it never resolves the fault or changes the order.
- **Status you can read without colour.** Every machine, order, priority and alert state has an icon and a text label as well as a colour. In the floor schematic, idle machines have a dashed border too.
- **Original SVG schematic.** The floor view is a hand-built SVG of plants, lines and machines using the design tokens. Each machine can be selected with the mouse, touch or keyboard (Enter/Space) and opens the same inspection drawer as the Machines page. On phones the plants stack instead of shrinking the labels.
- **Responsive by layout, not by device.** One app and one set of components: a bottom navigation bar below 768px, an icon rail from 768px, the full sidebar from 1280px. Tables become cards where columns would be cut off. Checked at 320–1920px with no sideways page scrolling.
- **Context that survives.** Plant, shift and date filters, list filters and open drawers live in the URL. Back and forward, reload and shared links all restore the same view. A link to a record from another shift shows that record's own context and offers an explicit switch; it never changes your filters silently.
- **Accessibility.** Landmarks and a skip link; one heading structure per page; a visible 2px focus ring; focus is trapped in dialogs and returned when they close; form errors are linked to their fields; results are announced through live regions; every control is at least 24px and standard buttons are 44px tall (small ones 40px); motion is reduced when the system asks, except that drawers, sheets and dialogs keep their short slide or fade (owner decision: without it they appeared abruptly). Two token pairs failed WCAG AA contrast, so they were adjusted: idle text uses `#475569` and input borders use `#64748B`. These are automated and manual checks, not a formal certification.
- **Owner-approved departures from DESIGN.md.** Cards use a 16px radius and buttons and inputs 12px (DESIGN.md: 12px and 8px). The sign-in sheet uses 32px corners. Dropdowns are a themed listbox instead of the browser's native list.
- **Reuse.** Every screen is built from the same primitives (button, badge, KPI card, dialog, drawer, table, states) and from central selectors for KPIs, sorting, transitions and formatting. Business rules are not repeated in screens.

## Test evidence

Lint, typecheck, unit, build and browser results are from the latest full run (24 Dec 2026), after the guided tour was added. The fresh-clone check was done in Phases 11–12. Details and history are in [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md).

| Check | Result |
| --- | --- |
| `npm run lint`, `npm run typecheck` | Pass |
| `npm test` (Vitest: KPIs against all `expectedKpis`, overdue, snapshots, transitions, persistence, components, demo sign-in, first-run tour) | 236/236 passed |
| `npm run build` | Pass, no warnings |
| `npm run test:e2e` (Playwright: desktop 1440, tablet 768, mobile 390, plus 320px checks; flows, accessibility audits, keyboard sweeps, system states) | 252 passed, 30 skipped by design (checks that only apply at certain widths, or that set their own widths and run once), 0 failed. A later run had one intermittent failure: a contrast audit measured a dialog mid-fade. The audit now waits for animations; the affected specs re-ran with 104 passed, 0 failed. |
| Fresh `git clone` + `npm ci` + all of the above | Pass |
| Visual and console checks at 320, 390, 768, 1024, 1280, 1440, 1920 and breakpoint edges | No page overflow, no clipped tables, no console errors |

## Security

This is a frontend demo: there is no backend, no database, no external API and no real data, so there is no server-side data to steal. No penetration test or formal security audit has been done.

Basic checks run on 24 Dec 2026:

- `npm audit` (all and production-only dependencies): 0 vulnerabilities.
- No raw HTML injection (`dangerouslySetInnerHTML`, `innerHTML`) and no string evaluation (`eval`, `new Function`) in `src/`.
- No secrets or `.env` files in the repository; the app makes no calls to outside servers.
- The sign-in redirect (`?next=`) accepts only in-app paths. `?next=//evil.example` goes to `/`.
- Demo edits stored in the browser are validated when read. Malformed or tampered data falls back to the seed (covered by unit tests).

Not included, and needed for production:

- Real authentication and server-side sessions. The demo sign-in is a gate, not security (see [Demo sign-in](#demo-sign-in)).
- HTTP security headers (Content-Security-Policy, frame-ancestors, nosniff, Referrer-Policy, HSTS). They were left out for this mock-data demo.
- Rate limiting, and a security review or penetration test.

## Tools, AI and third-party disclosure

- **Design:** Google Stitch for early mobile exploration; Figma for the high-fidelity design, component variants and the interactive prototype.
- **AI assistance:** Claude Code (Anthropic) was used throughout development, under my direction and review, phase by phase: planning, scaffolding, implementation, tests, debugging, accessibility and performance checks, and documentation. I reviewed each phase before it was accepted and can explain the source. The code is AI-assisted, not solely hand-written.
- **Scaffold:** `create-next-app` (Next.js App Router template), then adapted.
- **Libraries:** Next.js, React, Recharts (runtime); Tailwind CSS, TypeScript, ESLint, Vitest, Testing Library, jsdom and Playwright (development). Versions are in `package.json` and `package-lock.json`.
- **Assets:** Inter and JetBrains Mono (SIL Open Font License), self-hosted through `next/font`; 45 Material Symbols Outlined icon paths (Apache License 2.0). No stock images or paid assets.
- **Data:** all plants, people, orders, machines and alerts are fictional. No user research was carried out; the persona and journey are assumptions.

## Known limitations and deferred work

- No backend, real authentication, roles, real-time data or machine control (out of scope). The sign-in is a demo gate only (see Demo sign-in). Edits are local simulations saved in this browser only.
- There is no in-app "reset demo data" control; clear the `prodmon-os:demo-overrides` localStorage key instead.
- Some designed values differ in the app because the JSON wins: alert times, due times, lines, condition notes and copy. A few layouts differ on purpose (for example, the phone floor schematic stacks plants). See [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md) Phases 0 and 10.
- No tablet or phone frames existed for work orders, work-order detail or alerts; those screens follow the patterns of the frames that do exist.
- During development, the Figma prototype interactions could not be inspected through the Figma connector (plan rate limit), and the Google Stitch project was not accessible. Layout and behaviour followed the Figma frames, the tablet and mobile frames exported as images, and the workflow documents.
- Performance figures are single local runs, not field data.
- If saving fails while a drawer is open, the toast sits behind the drawer; the drawer announces the result itself.
