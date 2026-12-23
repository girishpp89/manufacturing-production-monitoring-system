# Development Progress — ProdMon OS

Phase protocol: see CLAUDE.md §13. Each phase stops for owner approval.

| Phase | Status |
| --- | --- |
| 0. Audit and plan | ✅ Complete (approved 23 Dec 2026) |
| 1. Scaffold and foundation | ✅ Complete (approved; commit `ffc863e`) |
| 2. Design tokens and reusable UI | ✅ Complete (approved; commit `2a3e3aa`) |
| 3. Responsive app shell and navigation | ✅ Complete (approved; commit `9ee6859`) |
| 4. Data, state and KPI engine | ✅ Complete (approved) |
| 5–12 | Not started |

---

## Phase 0 — Audit summary

**Sources**

| Source | Status |
| --- | --- |
| Hiring brief | Inspected |
| PRD | Inspected |
| KPI PDF | Inspected |
| Persona, journey, IA, workflows | Inspected |
| Mermaid diagrams | Inspected |
| DESIGN.md | Inspected |
| Mock JSON | Inspected; all 8 `expectedKpis` scopes reproduced exactly |
| Figma desktop | 8 of 9 frames via MCP. The Alerts list frame failed on the Starter-plan rate limit. |
| Figma tablet and mobile | 9 tablet and 9 mobile frames, supplied as images by the owner |
| Figma prototype interactions | Not inspected (rate limit) |
| Google Stitch | Inaccessible. The mobile frames supplied by the owner were used instead. |

**Not designed:** the mobile filter sheet; the loading, empty, no-results, error and toast states. These will be built from DESIGN.md tokens and logged as deviations.

**Data rules confirmed against the JSON**

- The reference clock is the latest snapshot `observedAt` for the selected date and shift, independent of plant:
  - 22 Dec: 18:00 for All shifts and Shift B; 14:00 for Shift A.
  - 20 and 21 Dec: 22:00.
- All 8 historical orders (20 and 21 Dec) are Delayed with the reason "Remaining quantity carried forward". Those dates have no alerts.

**Design vs JSON (JSON wins, visual structure kept):** these values differ in the designs:

- alert times (AL-001, AL-002, AL-003, AL-004)
- WO due times (WO-101 and WO-103 to WO-108)
- WO lines (WO-104 to WO-107)
- machine condition notes and SVG subtitles
- M04 "last updated" time
- WO-102 activity, operation descriptions and delay-reason sub-text
- alert titles and impact copy

**Contrast check (measured)**

- Idle and muted text `#64748B` on `#F1F5F9` is 4.34:1, which fails AA. Proposed fix: `#475569`.
- Input borders `#E2E8F0` and `#CBD5E1` fail the 3:1 non-text contrast requirement. Proposed fix: `#64748B`.

### Provisional decisions

The owner approved the plan without answering these items individually. They're adopted as defaults, and the owner can change any of them.

| ID | Decision |
| --- | --- |
| D1 | Overdue = `status ≠ Complete && completed < target && dueAt < reference` |
| F1 | Mobile floor schematic uses stacked plant panels (no sideways swipe); chart labels at least 12px |
| F2 | WO page size **6** (so pagination is actually exercised); same pager at every width (F11) |
| F3/F4/F12 | One shared shell; dialogs and drawers open over the real page |
| F5 | No clipped table columns |
| F6 | Alerts include acknowledged items, with a status filter (as in the tablet and mobile frames) |
| F7 | Copy changes: "Live" → "Operational snapshot"; "telemetry" → "condition" |
| F8 | Percentages: half-up to 2 dp, trailing zeros trimmed (76%, 77.5%, 66.67%) |
| F9 | Mobile machines summary merges "Maint. & Idle" (follows the mobile frame) |
| F10 | Tablet: sortable merged column headers. Mobile: "Sort by" control in the filter sheet |
| Delay rule | Leaving Delayed clears the active reason and keeps it in activity history |
| Operations | Show the JSON operation status ("Pending"); no derived "Paused" label |
| Tokens | Idle text `#475569`; input borders `#64748B` |
| URL state | Global filters and drawers live in URL query params |
| Breakpoints | Bottom nav below 768px; rail from 768 to 1279px; sidebar from 1280px |

---

## Phase 1 — Scaffold and engineering foundation

**Objective:** a Next.js App Router foundation with strict TypeScript, Tailwind, ESLint, Vitest and Playwright; route shells; verified checks. No feature UI.

### What was done

- `git init` on branch `main`. Nothing is committed yet; that waits for the owner's request.
- Scaffolded `create-next-app@16.5.3` in a scratchpad folder (this folder wasn't empty), then copied in only the config files and favicon. `docs/` and `data/` are untouched; SHA-256 hashes of all 13 inputs were verified after the build.
- **Versions:**
  - next 16.5.3, react and react-dom 19.3.1, typescript 5.9.3, tailwindcss 4.3.3 (+ `@tailwindcss/turbopack`)
  - eslint 10.17 + eslint-config-next 16.5.3, recharts 3.11.3
  - vitest 5.1.2, @vitejs/plugin-react 6.4, jsdom 29.1.1, Testing Library (react 16.3, dom 10.4, user-event 14.6, jest-dom 8.0), @playwright/test 1.66.1
- **`@types/node` changed from ^20 to ^22.** Vitest 5 requires it as a peer dependency, and it matches the Node 22 runtime. I fixed the conflict properly rather than using `--force`.
- **Node 22.14 is compatible.** The Next docs suggest Node 24.15+ for jsdom 31, but npm installed jsdom 29, which supports Node 22. I checked every installed package's `engines` field.
- **Next 16.5 defaults kept:** `cacheComponents` + `partialPrefetching`. Consequences, taken from the bundled docs:
  - `/work-orders/[id]` uses `generateStaticParams` with the 16 seed IDs, so all are prerendered. Unknown IDs call `notFound()` and return a real HTTP 404, because `dynamicParams` is unavailable under Cache Components.
  - The nav's `usePathname` reader is wrapped in `<Suspense>`, so request-time unknown IDs can't block the layout.
  - The error boundary uses the 16.5 `retry()` API.
  - For later phases: `useSearchParams` readers need `<Suspense>`; localStorage hydration will use `use(browser())` inside `<Suspense>`; routes stay mounted through `<Activity>` (relevant to dialogs).
- `tsconfig`: strict, plus `noUncheckedIndexedAccess`, `noFallthroughCasesInSwitch` and `forceConsistentCasingInFileNames`.
- **Scripts:** dev, build, start, lint, typecheck (`next typegen && tsc --noEmit`), test, test:watch, test:e2e, check.
- **Fonts:** Inter and JetBrains Mono (weight 500) via `next/font/google`, self-hosted at build time. The page HTML contains no `fonts.googleapis`/`fonts.gstatic` references.
- `AGENTS.md` comes from create-next-app and is re-added by `next dev`. It's kept intentionally.

### Files created or modified

- **Config:** `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts` (scaffold default), `eslint.config.mjs`, `vitest.config.mts`, `playwright.config.ts`, `.gitignore`, `next-env.d.ts`, `AGENTS.md`
- **App:** `src/app/{layout,page,loading,error,not-found}.tsx`, `src/app/globals.css` (baseline only), `src/app/favicon.ico`; `src/app/machines/page.tsx`, `src/app/work-orders/page.tsx`, `src/app/work-orders/[id]/page.tsx`, `src/app/alerts/page.tsx`
- **Lib and components:** `src/lib/routes.ts`, `src/lib/seed.ts` (minimal, replaced in Phase 4), `src/components/layout/TemporaryNav.tsx`, `src/components/layout/RouteShell.tsx`
- **Tests:** `tests/setup.ts`, `tests/unit/foundation.test.tsx`, `tests/e2e/foundation.spec.ts`
- **Docs:** `README.md`, `DEVELOPMENT_PROGRESS.md`

### Check results (23 Dec 2026)

| Command | Result |
| --- | --- |
| `npm run lint` | Pass, no warnings |
| `npm run typecheck` | Pass |
| `npm run test` | 6/6 passed (1 file) |
| `npm run build` | Pass. 24 static pages; `/work-orders/[id]` partial-prerendered with 16 static IDs |
| `npx playwright test` | 24/24 passed (desktop-1440, tablet-768, mobile-390, plus a 320px overflow check). Covers one h1, `aria-current` nav, no horizontal overflow, no console errors, skip link, not-found |
| HTTP probe (`next start`) | `/`, `/machines`, `/work-orders`, `/work-orders/WO-102`, `/alerts` → 200. `/work-orders/WO-999` and `/nope` → 404 |
| `npm install` | 0 vulnerabilities |

### Known issues and limits

- The navigation (`TemporaryNav`) and `RouteShell` notes are temporary. Phase 3 replaces them with the real shell.
- `globals.css` holds only baseline tokens. The full token layer comes in Phase 2.
- Not committed to git yet.


---

## Phase 2 — Design tokens and reusable UI

**Objective:** the DESIGN.md token layer, type scale, local icons, and reusable primitives with their states. No screens yet.

### Decisions

- **Tokens:**
  - The Tailwind v4 `@theme` palette is **reset** (`--color-*: initial`), so only semantic tokens can be used. All DESIGN.md values are kept.
  - Contrast fixes, now applied: `idle` text #475569, and a new `border-input` #64748B.
  - Added `critical-hover` #991B1B (destructive hover) and `scrim`. Layout metrics are tokens too (sidebar 240, rail 72, bottom nav 64, drawer 460).
- **Icons:** 38 Material Symbols Outlined paths (Apache-2.0) are copied into `icon-paths.ts` from the official npm package (downloaded to scratchpad only). Every path was checked against SVG path syntax. No runtime icon package or font.
- **Status mapping** (`lib/status.ts`) is the single source of label, tone and icon:
  - Every machine and order status has a distinct icon.
  - Overdue is a separate warning flag shown alongside the status.
  - **Deviation:** the Figma frames colour WO-102's Overdue chip red and WO-106's amber. Overdue is always *warning* here, per CLAUDE.md §8, so it stays distinguishable from Delayed/Fault (red).
  - "Complete" uses teal (`primary-container`) so it's distinct from Running (green), as in the frames.
- **Dialog:**
  - Built on the native `<dialog>` with `showModal()` rather than a library.
  - React state stays the source of truth: the `cancel` event is prevented and routed to `onClose`.
  - Initial focus goes to the title by default, or to Cancel for confirmations.
  - Focus is restored to the opener, with a fallback ref. Page scroll is locked while open.
  - Placement follows the approved frames: centred or 460px side drawer from 768px, **bottom sheet** below 768px.
- **Button loading:** stays focusable at full contrast with `aria-busy`, `aria-disabled` and click suppression. Only `disabled` dims the button.
- **Labels may wrap:** button labels wrap instead of clipping. Dialog footer buttons stack below 360px. This was found during visual QA: "Confirm Acknowledgement" clipped at 390 and 320.
- **Toast:** a persistent polite live region; dismissible; 6s auto-hide, paused on hover or focus; positioned above the 64px mobile nav.
- **Dev-only review page:** `/dev/components` returns 404 in production builds (verified by an e2e test) and isn't linked from navigation.
- **jsdom:** it lacks `HTMLDialogElement.showModal`. `tests/setup.ts` adds a minimal stand-in; real modal behaviour is verified in Chromium.
- **Phase 1 cleanup:** the Phase 1 files (loading, error, not-found, shell, temporary nav, skip link) now use tokens and the shared components. `ToastProvider` is mounted in the root layout.

### Files

- **Added:**
  - `src/components/ui/`: `icon-paths.ts`, `Icon`, `Button` (Button, ButtonLink, IconButton), `FormField`, `inputs` (TextInput, SearchInput, Select, Textarea), `Badge` (Badge, StatusBadge), `Card` (Card, SectionHeader), `KpiCard` (KpiCard, KpiGrid), `ProgressBar`, `Table` (Table, THead, TBody, TR, TH, TD, SortHeader), `Pagination`, `Dialog`, `ConfirmationDialog`
  - `src/components/feedback/`: `states` (Skeleton, LoadingState, EmptyState, NoResults, ErrorState), `ValidationMessage`, `Toast`
  - `src/lib/status.ts`, `src/lib/cx.ts`, `src/types/status.ts`
  - `src/app/dev/components/{page,ComponentReview}.tsx`
  - `tests/unit/{tokens.test.ts,status.test.ts,components.test.tsx}`, `COMPONENTS.md`
- **Modified:** `src/app/globals.css`, `src/app/{layout,loading,error,not-found}.tsx`, `src/app/work-orders/[id]/page.tsx`, `src/components/layout/{RouteShell,TemporaryNav}.tsx`, `tests/setup.ts`, `tests/e2e/foundation.spec.ts`, `README.md`

### Check results (23 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run lint` | Pass, 0 warnings |
| `npm run typecheck` | Pass |
| `npm run test` | **62/62** passed (4 files) |
| `npm run build` | Pass (25 static pages) |
| `npx playwright test` | **27/27** passed (desktop-1440, tablet-768, mobile-390, plus 320 overflow; dev page returns 404 in production) |
| Visual QA (dev server, Chromium) | See below |

**Token contrast** (measured from `globals.css`):

- 24 text pairs meet 4.5:1.
- 6 non-text pairs meet 3:1: input border, focus ring, and the status fills on subtle surfaces.

**Visual QA of `/dev/components` at 1440 / 768 / 390 / 320** (dev server, Chromium):

- No horizontal overflow at any width.
- No interactive target under 40px.
- No console errors. One first-run hydration warning came from Playwright's screenshot caret-hiding style, injected before hydration; a re-run showed 0 errors.
- Modal, drawer and confirmation at 1440 and 390: initial focus correct, Escape closes, focus returns to the opener.
- Found and fixed: the loading button was dimmed to 60% (now full contrast; computed opacity 1), and the confirmation label clipped at 390 and 320 (now wraps or stacks; verified scrollWidth equals clientWidth).

### Known limits

- Components aren't wired to real data yet (Phase 4 and later).
- `TemporaryNav` and `RouteShell` remain until Phase 3 and later.
- Pagination renders every page number. That's fine for this dataset (at most 2 pages); a large dataset would need ellipsis truncation.

## Phase 3 — Responsive app shell and navigation

Status: complete and approved (23 Dec 2026).

### What was done

- **One navigation landmark** (`PrimaryNav`, `<nav aria-label="Primary">`), restyled by CSS: a fixed 64px bottom bar below 768px (full labels, safe-area padding), a 72px rail from 768 to 1279px (short labels "Dash" and "Orders", as in the tablet frame), and a 240px sidebar from 1280px (brand, full labels, "Shift Supervisor" footer). The active link has `aria-current="page"`. Each link's accessible name is its full label, so it stays the same at every width.
- **Alert count** on the Alerts nav item and the header bell. It is the number of unacknowledged alerts in the current Plant / Shift / Date scope, computed from the seed by `countUnacknowledgedAlerts` (`src/utils/alerts.ts`). Default 3; Plant A 1, Plant B 2, Shift A 2, Shift B 1, 20/21 Dec 0, which matches the CLAUDE.md baseline. Phase 4 will feed it from the shared store, so acknowledgements update it.
- **PageHeader**, one component for every page:
  - ≥1280px: title and subtitle on the left; Plant, Shift, Date, Reset Filters and the bell on the right. The filters wrap below the title when the title and subtitle are too long to fit.
  - 768–1279px: the filters wrap under the title, and the bell stays at the top right.
  - Below 768px: brand tile, short title ("Dashboard", "Work Orders"…), a context line ("All Plants · All Shifts · 22 Dec"), a Filters button and the bell. Below 360px the Filters button shows only its icon, and its accessible name stays "Filters".
  - Detail pages pass `back` and `showFilters={false}`. The back link keeps the global filters in its URL.
- **Global filters in the URL** (`?plant=PA&shift=S1&date=2026-12-21`; default values are left out). Parsing, serialising and labels live in `src/lib/filters.ts`, and the `useGlobalFilters` hook is in `src/hooks/`.
  - The date filter offers only the dates the seed has (20–22 Dec).
  - A filter change uses `router.replace`, so it does not add a history entry. Back returns to the previous page with the filters it had.
  - Nav links and the bell carry the filters, so the context is kept between modules. Module-local params (e.g. a future `q`) are preserved on filter changes but not carried to other modules.
  - Invalid values in a shared link are ignored, and the header shows a notice naming them.
- **Mobile Filters sheet** (the shared Dialog, as a bottom sheet). Choices are staged in a draft; Apply commits them, and ×/Escape discards them and returns focus to the Filters button. Reset in the sheet resets the draft only. When filters differ from the default, the button shows how many.
- Reset Filters is disabled when the filters are already at the defaults; its `title` explains why.
- Replaced `TemporaryNav`. `RouteShell` now renders the real `PageHeader` plus `PageBody`, with the honest "Route shell only" note. Loading, error and not-found pages use the same gutters.

### Decisions and differences from Figma

- Filter state lives in the URL, not in React context. Deep links, reloads and back/forward keep the context, and there is no hydration mismatch. The static shell renders the header and nav with disabled filter controls and plain links until the URL is read in the browser (Suspense, as Cache Components requires).
- On mobile, the h1 shows the short title. The full title is in the HTML but hidden below 768px, so there is still exactly one h1.
- The shift select shows "Shift A" / "Shift B". The mobile sheet adds the hours ("Shift A (06:00–14:00)").
- At 1280px, the filters wrap under long titles such as "Alerts & Exceptions". The Figma desktop frame is 1440 wide, where they fit inline.
- The supervisor block in the nav is static text (no sign-in exists). On the rail it is an icon with screen-reader text.
- The mobile bottom nav draws its top divider with an inset shadow, so the bar is exactly 64px.

### Files

- New: `src/components/layout/{PrimaryNav,PageHeader,PageBody,GlobalFilters,BrandMark}.tsx`, `src/hooks/useGlobalFilters.ts`, `src/lib/filters.ts`, `src/utils/{alerts,format}.ts`, `tests/unit/shell.test.tsx`, `tests/e2e/shell.spec.ts`.
- Changed: `src/app/layout.tsx` (nav + main offsets), all route pages (short titles; the detail page uses `back`), `loading/error/not-found.tsx` (gutters), `src/components/layout/RouteShell.tsx`, `src/lib/seed.ts` (typed plants, shifts, dates and alert scope fields), `tests/e2e/foundation.spec.ts` (short title on mobile, accessible-name check).
- Removed: `src/components/layout/TemporaryNav.tsx`.

### Check results (23 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run lint` | Pass (0 problems) |
| `npm run typecheck` | Pass |
| `npm test` | 82/82 passed (5 files; 20 new shell/filter tests) |
| `npm run build` | Pass (25 static pages; `/work-orders/[id]` partial prerender for unknown IDs) |
| `npm run test:e2e` | 45 passed, 21 skipped by design. The 9 breakpoint checks run only in desktop-1440, since they set their own viewport. The mobile-sheet test runs only on mobile, and the inline-bar test only on desktop and tablet. |
| Breakpoint e2e | Bottom bar at 320/390/767; rail at 768/1024/1279; sidebar at 1280/1440/1920. Nav sizes 64/72/240px, main content offset correct, no horizontal overflow. |
| Visual QA (production build, Playwright screenshots) | Checked at 1920/1440/1280/1024/768/390/320: overflow 0, 0 console errors, every interactive target ≥40px, mobile sheet at 390/320. Fixed during QA: rail label "Machines" truncated, Reset wrapping on tablet, date select clipped, mobile context line overlapping the Filters button, sheet footer at 320px. |
| Keyboard | Tab order at 1440: skip link → nav (4) → Plant → Shift → Date → bell (Reset is skipped while disabled). At 390: skip link → nav → Filters → bell. The sheet closes on Escape and focus returns to Filters. |
| Source inputs | 13/13 SHA-256 unchanged |

### Known limits

- The alert count reads the seed's acknowledgement flags until Phase 4 adds the store.
- Before hydration the filter controls are briefly disabled (static shell). There is no layout shift, because the fallback uses the same markup.
- The header is not sticky. The approved frames don't show a sticky header, and the bottom nav is the persistent element on mobile.
- Landscape phone safe areas: only the top and bottom insets are handled. Left/right notch insets are not padded.
- The 200% zoom/reflow check is deferred to Phase 9/10.

## Phase 4 — Data, state and KPI engine

Status: complete and approved (23 Dec 2026), including the four decisions (12-hour plant time, edit timestamp rule, leaving Delayed clears the reason, reset UI deferred).

### What was done

- **Types and validated seed.** `src/types/domain.ts` holds the entity types, named exactly as the JSON fields. `src/lib/validate-dataset.ts` is a hand-written validator with no new dependency. It checks:
  - field types, enums and ISO timestamp format
  - unique IDs, duplicate snapshots per machine/date/shift, and every foreign key (plant, line, shift, machine, work order, alert reference)
  - that each line belongs to its plant
  - rejected ≤ completed, passed + rejected = inspected
  - that Delayed has a reason and Complete has reached its target
  - that `acknowledged` agrees with `acknowledgedAt`

  It reports every issue it finds. `src/lib/seed.ts` loads the seed through it and throws `SeedValidationError` if it fails, which shows the route error page. The JSON file is never written.
- **Demo clock** (`src/utils/time.ts`). The reference time is the latest snapshot `observedAt` for the date (and shift, if one is selected), across all plants. On 22 Dec that gives 18:00 for All Shifts and Shift B, and 14:00 for Shift A. If a date has no snapshot, the end of the shift is used instead, in the dataset's offset. The computer's clock is never used.
- **KPI engine** (`src/utils/kpi.ts`):
  - Scope: `ordersInScope` filters by date, plant and assigned shift.
  - `productionTotals`: planned; actual (including rejects); rejected; good; shortfall (negative when over target). Achievement and rejection are `null` (shown as "N/A") when the denominator is 0.
  - `isOverdue`: not Complete, below target, and `dueAt` strictly before the reference time. Timestamps are compared as offset-aware instants.
  - `machineStates`: the latest snapshot per machine; with a shift selected, that shift's snapshot. Machines are never summed. A machine with no snapshot is "unobserved", not Idle.
  - `availability`: (Running + Idle) ÷ observed machines.
  - `computeKpis`, `productionTrend` (dates up to the selected date, keeping plant and shift; `hasData` separates no data from zero) and `plantSummaries`.
- **Orderings** (`src/utils/sorting.ts`, `src/utils/alerts.ts`):
  - Work orders by urgency: overdue or Delayed first, then priority (Urgent > High > Normal), then due time, then id. Default order: WO-102, WO-106, WO-101, WO-103, then the Complete orders.
  - Column sorts with explicit ranks.
  - Machines with exceptions first: Fault, Maintenance, Idle, Running, then unobserved.
  - Alerts: unacknowledged first, then severity, then oldest first (AL-001, AL-002, AL-004, AL-003, matching the Priority Alerts frame).
  - `paginate` clamps the page number.
- **Transitions** (`src/utils/transitions.ts`):
  - Allowed moves: Queued → Running; Running → Delayed / Complete (Complete only when completed ≥ target); Delayed → Running. Complete is terminal.
  - Delayed needs a reason (trimmed, not blank, at most 200 characters). The reason can be edited while the order stays Delayed.
  - Leaving Delayed clears the active reason and records it as `previousReason` in the history.
  - A save with nothing changed creates no activity entry.
  - `statusOptions` explains blocked choices (e.g. "Needs 100 completed units (80 recorded)").
- **Store and saved edits** (`src/lib/store/`, `src/context/AppDataProvider.tsx`):
  - Only small overrides are stored: order status, delay reason, added activity, and alert acknowledgement. They are applied to the seed by entity ID.
  - The provider uses `useSyncExternalStore`. Server render and hydration use the plain seed, so the first client render matches the HTML; saved edits are read right after.
  - Storage key `prodmon-os:demo-overrides`, recording the schema version and the seed version.
  - Malformed data or a version mismatch: the plain seed is used, with a message. Entries with unknown IDs or rule violations are dropped one by one, with a message.
  - Storage unavailable or a write fails: the change still applies for this visit, and a message says it won't survive reload. Changes made in another tab are followed.
  - Simulated time for an edit is the record date's reference time, or one minute after the record's latest event if that is later. The first WO-102 edit gets 18:00, the next 18:01. The actor is "Demo supervisor".
  - Acknowledging an alert sets only `acknowledged`, `acknowledgedAt` and `acknowledgedBy`. Machines and orders are untouched, and re-acknowledging does nothing. `resetDemoData` exists in the store but has no UI yet: it needs your approval and a confirmation step.
- **Shell wiring.** The nav and bell count now come from the store, so a saved acknowledgement changes them. `StorageNotice` (role=status, dismissible) shows storage problems above the page.

### Decisions to confirm

- **Time display:** 12-hour plant time ("11:45 AM", "22 Dec, 12:30 PM"), used everywhere. The Figma frames mix "11:42 AM" with "12:30".
- **Edit timestamp rule** as above (record date's reference time, or one minute after its latest event). It is deterministic and never earlier than existing history.
- **Leaving Delayed clears the active reason.** The reason stays in the activity history.
- **Reset demo data:** available in the store, but not shown until you approve where it goes.

### Files

- New: `src/types/domain.ts`, `src/lib/validate-dataset.ts`, `src/lib/store/{overrides,data-store}.ts`, `src/context/AppDataProvider.tsx`, `src/components/feedback/StorageNotice.tsx`, `src/utils/{kpi,sorting,pagination,time,transitions}.ts`, `tests/unit/{kpi.test.ts,state.test.tsx}`.
- Changed: `src/lib/seed.ts` (validated loader), `src/utils/{alerts,format}.ts` (scope, ordering, numbers, percentages, IST times), `src/app/layout.tsx` (provider and notice), `PrimaryNav`/`PageHeader` (count from the store), `tests/unit/shell.test.tsx`, `tests/e2e/shell.spec.ts`.

### Check results (23 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run lint` | Pass (0 problems) |
| `npm run typecheck` | Pass |
| `npm test` | 141/141 passed (7 files; 59 new). Includes every `expectedKpis` entry: all plants/shifts, Plant A/B, Shift A/B, and the three trend dates. |
| `npm run build` | Pass (25 static pages) |
| `npm run test:e2e` | 51 passed, 21 skipped by design. New: a saved acknowledgement lowers the count 3 → 2 after reload; unreadable saved data falls back to the seed with a message. No console or hydration errors on the route checks. |
| Source inputs | 13/13 SHA-256 unchanged |

### Known limits

- Screens don't use the engine yet; the dashboard, machines, work orders and alerts are built in Phases 5–8.
- The loading and error preview mechanisms for Phase 9 are not built yet.

### Next: Phase 5 (production dashboard)

- KPI cards, recent orders, priority alerts, the original floor SVG, the trend chart (Recharts, with a table alternative) and the plant overview, all from the Phase 4 selectors and responsive at every width.
