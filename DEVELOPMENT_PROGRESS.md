# Development Progress — ProdMon OS

Phase protocol: see CLAUDE.md §13. Each phase stops for owner approval.

| Phase | Status |
| --- | --- |
| 0. Audit and plan | ✅ Complete (approved 23 Dec 2026) |
| 1. Scaffold and foundation | ✅ Complete (approved; commit `75f33b7`) |
| 2. Design tokens and reusable UI | ✅ Complete (approved; commit `e116df4`) |
| 3. Responsive app shell and navigation | ✅ Complete (approved; commit `2eac84e`) |
| 4. Data, state and KPI engine | ✅ Complete (approved; commit `7779d9b`) |
| 5. Production dashboard | ✅ Complete (approved 23 Dec 2026) |
| 6. Machine overview and inspection | ✅ Complete (approved 23 Dec 2026) |
| 7. Work orders and update flow | ✅ Complete (approved 23 Dec 2026) |
| 8. Alerts and exception handling | ✅ Complete (approved 23 Dec 2026) |
| 9. System states and accessibility | ✅ Complete (approved 23 Dec 2026) |
| 10. Responsive refinement and Figma fidelity | ✅ Complete (approved 23 Dec 2026) |
| 11. Testing, performance and release candidate | ✅ Complete (approved 23 Dec 2026) |
| 12. Final evidence and submission | ✅ Complete (approved 23 Dec 2026); pushed to GitHub |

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

## Phase 5 — Production dashboard

Status: complete, approved 23 Dec 2026.

### What was built (`/`)

- **Operational snapshot (8 KPI cards)**, exceptions first, all from `computeKpis`:
  - Shortfall (or "units over" when above target)
  - Overdue (IDs plus a Review link)
  - Availability (with a link that opens the first faulted machine's drawer)
  - Rejection (per-plant split)
  - Planned, Actual (including rejects), Achievement, Active (Running · Delayed)

  The phone labels match the mobile frame ("Shortfall", "Rejection Rate"…). The context chip is hidden on phones because the header already shows the context.
- **Recent Work Orders**: the top 4 by urgency (WO-102, WO-106, WO-101, WO-103 by default).
  - From 768px: a table. Priority, line and due time sit under the product name, so no column is cut off.
  - Below 768px: cards with a progress bar.
  - Delayed rows are tinted red and overdue rows amber.
  - Each row has View Details, and the section has View All Orders. Both keep the filters.
- **Priority Alerts**: unacknowledged alerts in scope, most severe and then oldest first; up to 3 are shown, with a "N unacknowledged" chip.
  - Critical alerts have **Acknowledge**, which opens a confirmation dialog stating it does not resolve the M04 fault or WO-102.
  - Confirming updates the dashboard, nav and bell counts (3 → 2), shows a toast and saves the change. M04 stays Fault.
  - The other alerts have View (`/alerts?alert=AL-00x`).
- **Production Floor Machine Status**: an original SVG schematic.
  - One panel per plant, the plant with faults first (Plant B), grouped by line.
  - Each node shows the machine ID, name, related order and condition notes from the JSON, a status icon disc and a status label chip.
  - Idle nodes have a dashed border and no-data nodes a dotted one, so status never relies on colour alone.
  - Nodes are keyboard buttons (Enter/Space) with full accessible names and a visible 2px focus/selection ring.
  - Each panel's layout is computed from its measured width (`utils/floor-layout.ts`): 2 columns from 440px, 1 below. Text stays 11–14px at every width instead of shrinking with the viewBox.
  - Panels sit side by side from 1280px and stacked below. A legend gives the count for each status.
- **Machine inspection drawer** (`components/machines/MachineInspectionDrawer.tsx`, reused in Phase 6), opened through `?machine=M04`:
  - Contents: status, condition notes, last updated, the snapshot shift, the related work order (status/overdue, link), alerts for that machine on the date (link), and a "monitoring only" note. There are no machine controls.
  - A machine outside the plant filter is labelled, not filter-switched. An unknown ID shows "Machine not found".
  - Opening adds a history entry, so Back closes it. Escape or Close returns focus to the node. A shared link opens it directly.
- **Trend**: Recharts grouped columns (planned grey with a 3:1 outline, actual teal).
  - Values printed on the bars, a tooltip, and the selected date marked "(Today)"/"(Selected)" on a second line.
  - Has a screen-reader summary and a **Show data table** toggle. No animation.
- **Plant-Wise Overview**: planned, completed and rejected per plant, with achievement and a progress bar. Respects the scope.
- Everything is derived in one memoised pass per filter or data change, so all panels update together. The static shell shows a sized skeleton until the URL is read.

### Fixes to earlier components

- `KpiCard`: the `<dt>` was nested in an extra `<div>`, making the `<dl>` invalid; the icon now sits inside the `<dt>`. Added a `shortLabel` prop.
- `Dialog`: the focused title no longer shows a focus ring (it is focused programmatically for screen readers and is not interactive).
- Screen-reader-only name suffixes ("View Details for WO-102") had their space inside the hidden span, so names came out as "AcknowledgeAL-001". The space is now outside the span.

### Differences from Figma

- Times use 12-hour plant time and the JSON values (AL-001 11:45 AM, AL-004 5:15 PM), not the mock-up times.
- The alert chip says "3 unacknowledged" (Figma: "3 Active"), so the unacknowledged count isn't confused with the fault count.
- The node subtitle shows JSON condition notes, not the mock-up's "Pressure Fault"/"Nominal".
- The desktop orders table puts priority under the product name instead of in its own column. The Figma table cuts off the Action column at this width.
- The subtitle says "Operational snapshot" without "Live" (the data is not live).
- The planned bar has a thin outline so it reaches 3:1 non-text contrast.

### Links to screens that are still placeholders

- View Details / View All Orders / the overdue Review link (`/work-orders?view=exceptions`) go to the Phase 7 work-order screens.
- The alert View links (`/alerts?alert=…`) go to the Phase 8 Alerts page.
- These routes exist but still show the "Route shell only" note until those phases.

### Files

- New: `src/components/dashboard/{DashboardView,DashboardKpis,RecentWorkOrders,PriorityAlerts,MachineFloor,TrendChart,PlantOverview,DashboardSkeleton}.tsx`, `src/components/machines/MachineInspectionDrawer.tsx`, `src/components/alerts/AcknowledgeAlertDialog.tsx`, `src/hooks/{useQueryParamDrawer,useElementWidth}.ts`, `src/utils/floor-layout.ts`, `src/lib/tokens.ts`, `tests/unit/dashboard.test.tsx`, `tests/e2e/dashboard.spec.ts`.
- Changed: `src/app/page.tsx`, `src/components/ui/{KpiCard,Dialog}.tsx`, `src/lib/{routes,filters}.ts` (`QUERY` params; extra params on filter links), `tests/setup.ts` (ResizeObserver stand-in), `tests/unit/tokens.test.ts` (chart colours match tokens).

### Check results (23 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run lint` / `npm run typecheck` | Pass |
| `npm test` | 153/153 passed (8 files) |
| `npm run build` | Pass |
| `npm run test:e2e` | 68 passed, 22 skipped by design. New dashboard flows in all 3 projects: baseline values; Plant A/B, Shift B, earlier date and Reset; keyboard M04 → drawer → Escape restores focus, Back closes; deep link and unknown machine; AL-001 cancel / confirm 3 → 2, M04 still Fault, persists on reload; 320px overflow and node width. |
| Visual QA (production build) | 1920/1440/1280/1024/768/390/320: no horizontal overflow, no target under 24px (every button/link ≥40px), 0 console errors or warnings. Drawer and acknowledgement dialog checked at 1440 and 390. Fixed during QA: the context chip overflowed on phones, table labels wrapped, chart date labels collided at 320. |
| Source inputs | 13/13 unchanged |

### Known limits

- Floor node text is truncated with "…" when long; the full text is in the accessible name and in the drawer.
- The trend has 3 dates (all the dataset has). Recharts still renders through the client bundle; lazy-loading it can be measured in Phase 11.
- In full-page screenshots the fixed bottom nav appears over content; when scrolling in a real browser, the page keeps 64px of bottom padding so nothing is covered.

### Next: Phase 6 (machine overview and inspection)

- Machines page: summary, search, line/status filters, exception-first cards, reusing the drawer; cross-shift context and return state.

## Phase 6 — Machine overview and inspection

Status: complete, approved 23 Dec 2026.

### What was built (`/machines`)

- **Summary** (`MachineSummary`), scoped by Plant / Shift / Date through `machineStates` + `availability`:
  - From 768px: Availability (4/6, 66.67% available), Running (M01, M02, M06), Idle (M03), Fault (M04 · action required), Maintenance (M05).
  - Below 768px: Availability, Fault, Running and a merged **Maint. & Idle** card (1 Maint. · 1 Idle), as in the mobile frame (decision F9).
  - Machines without a snapshot are counted as "without data", never as Idle.
- **Toolbar**: search by ID or name (case-insensitive), line filter (only lines in the plant scope), status filter, a live "Showing N of M machines" count and a **Clear** action. Clearing never touches the global filters.
  - The list filters are mirrored to the URL (`?q=&line=&status=`) so reload and Back restore them. Typing uses local state first, because inputs read straight from the URL drop keystrokes while `router.replace` is pending.
  - A `line` from another plant (after a plant change) counts as "all lines" instead of producing an unexplained empty list.
- **Cards** (`MachineCard`), exceptions first (Fault, Maintenance, Idle, Running, then no data; ties by ID):
  - ID, name, status badge (icon + text), JSON condition notes, linked order and alerts ("Order WO-102 · Alert AL-001"; acknowledged alerts are marked), plant and line.
  - Fault has a 2px critical border and "Inspect Fault"; Maintenance a warning border.
  - The Inspect button's overlay covers the whole card, so tapping anywhere opens the drawer without nesting interactive elements. Its name includes the machine ("Inspect Fault M04 Hydraulic Press").
  - The card of the open drawer is ringed (`data-selected`).
- **States**: no-results with Clear filters; an empty state if a scope has no machines; a sized skeleton while the URL is read.
- **Inspection** reuses the dashboard drawer (`?machine=`): M04 links WO-102 and AL-001. Cross-shift context is stated (e.g. Shift B snapshot, order from Shift A), never switched. No machine controls.
- **Return state**: drawer → Open WO-102 → Back returns to `/machines?shift=S2&q=press&machine=M04` with the search and drawer restored.

### Bug fixed in shared components (affected the Phase 5 dashboard too)

- Following a link inside an open drawer sometimes bounced straight back (5 of 6 browser runs). When the page unmounted, the `Dialog` cleanup closed the native `<dialog>`, and its late `close` event reached the old handler (still `open=true`), which called `router.back()`.
  - `Dialog` now ignores the `close` event caused by its own cleanup.
  - `useQueryParamDrawer.close()` acts only while the browser is still on the drawer's URL.
  - After the fix the flow passed 24 of 24 repeated runs across the 3 viewports. jsdom does not reproduce the late event, so the regression check is the Playwright test, not a unit test.

### Differences from Figma

- Condition notes come from the JSON ("Scheduled maintenance in progress", "Ready; awaiting work", "Operating normally"), not the mock-up text. The Maintenance and Idle summary context lists machine IDs instead of "M05 scheduled" / "M03 standby".
- Cards show the linked order for every machine (from the JSON snapshot), not only for the fault.
- The line select reads "All Lines" (Figma: "All Production Lines"), which was cut off on phones.
- On phones the line and status filters stay visible under the search (the mobile frame shows only search); filtering is a required feature at every width.
- The drawer keeps the Phase 5 layout rather than the Figma drawer's two-column grid and "View Work Order" button styling; the content (condition, linked order, linked alert, read-only note) is the same.

### Files

- New: `src/components/machines/{MachinesView,MachineSummary,MachineCard,MachinesSkeleton}.tsx`, `src/utils/machines.ts`, `tests/unit/machines.test.tsx`, `tests/e2e/machines.spec.ts`.
- Changed: `src/app/machines/page.tsx` (route shell replaced), `src/components/machines/MachineInspectionDrawer.tsx` (shared `alertsForMachine`), `src/components/ui/Dialog.tsx`, `src/hooks/useQueryParamDrawer.ts`, `COMPONENTS.md`, `README.md`.

### Check results (23 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run lint` / `npm run typecheck` | Pass |
| `npm test` | 166/166 passed (9 files; 13 new machine tests) |
| `npm run build` | Pass |
| `npm run test:e2e` | 86 passed, 22 skipped by design. New in all 3 projects: baseline summary and order; search + line + status, reload, no-results, Clear; Plant B and Shift A rescoping; keyboard Inspect M04 → linked WO-102/AL-001 → Escape restores focus → card tap → Back closes; linked order → Back restores filters and drawer; 320px overflow. |
| Visual QA (production build) | 1920/1440/1280/1024/768/390/320: no horizontal overflow, no target under 24px, 0 console errors or warnings. Drawer and no-results checked at 1440/768/390. Fixed during QA: the line select label was cut off on phones. |
| Source inputs | 13/13 unchanged |

### Known limits

- The work-order and alert links in the drawer still open the Phase 7 and Phase 8 placeholder screens.
- The seed has snapshots for every machine on every date and shift, so the "no data" states are covered by unit tests only.

### Next: Phase 7 (work orders, the critical flow)

- List with summary, search, filters, sorting and pagination; detail page; status update and delay-reason dialog with history and persistence.

## Phase 7 — Work orders and the update flow

Status: complete, approved 23 Dec 2026.

### List (`/work-orders`)

- **Summary** (`WorkOrderSummary`), scoped by Plant / Shift / Date:
  - Overdue / Delayed: a unique union (WO-102, WO-106; "1 Delayed · 1 Running"), so no order is counted twice.
  - Running (WO-101, WO-106), Queued (WO-103), Complete (4, "Target quantity met").
  - A caption explains that overdue is a flag and can overlap Running.
- **Toolbar**: search ID/product (case-insensitive), Status, Priority and Line filters, an **Only overdue & delayed** toggle (also opened by the dashboard's Overdue "Review" link, `?view=exceptions`), and **Clear Filters**, which keeps Plant / Shift / Date and the sort.
- **Sorting**: the table headers (ID, Product, Progress, Priority, Status, Due) sort ascending → descending → back to the default urgency order, with `aria-sort`. Priority uses Urgent > High > Normal; dates and progress compare numerically; ties fall back to urgency. Below 1280px, where cards replace the table, a Sort menu offers the same orders.
- **Pagination**: 6 per page (decision F2), applied after filtering and sorting. Any search, filter or sort change returns to page 1; an out-of-range page clamps to the last one; Previous/Next are disabled at the ends.
- **Layout**: table from 1280px (line under the product, Overdue flag under the due time, so every column fits at 1280); cards below, 2 columns from 768px. Delayed rows are tinted red, overdue rows amber.
- **State in the URL**: `?q=&status=&priority=&line=&view=&sort=&dir=&page=`, mirrored from local state (as on Machines), so reload and Back restore the list. The list query is also remembered for the tab, so the detail page's **Back to Work Orders** link returns to the same filtered, sorted page (with the detail page's Plant / Shift / Date).

### Detail (`/work-orders/[id]`)

- Header: back link, `WO-102 · Chassis`, **Edit Delay Reason** (only while Delayed) and **Update Status**. On phones these sit in a sticky bar above the bottom navigation. For Complete orders Update Status is disabled and says why.
- **Context**: "Context preserved: All Plants · All Shifts · 22 December 2026". An order outside the current filters (e.g. WO-201 on 20 Dec) is labelled, with an explicit **Switch filters to this context** link; filters are never changed silently.
- **Overview**: status and priority, plant/line/operator/shift, progress "20 of 80 units (25%)" with a bar (rejects included), due date with the Overdue flag "as of 6:00 PM demo time".
- **Current Delay Reason** with who recorded it and when; **Related Machines & Alerts** (snapshots that name the order, e.g. M04 Fault with **Inspect M04** opening the shared drawer; AL-001/AL-002 with links); **Operation Sequence**, **Quality Information** (inspected / passed / rejected, result) and **Activity History** (newest first, actor, reason, previous reason), all from the JSON plus saved edits.

### Update Status / Edit Delay Reason dialog

- Prefilled with the order and current status; recorded quantities are shown as not editable.
- Options come from the transition rules: Queued → Running; Running → Delayed or Complete; Delayed → Running. Complete is listed but disabled until the target is met, with the reason in the field hint ("Needs 130 completed units (90 recorded)").
- Delayed requires a reason (trimmed, max 200 characters). Errors are inline, wired with `aria-invalid`/`aria-describedby`, and focus moves to the field.
- Leaving Delayed warns that the reason is cleared and kept in history, and that this does not resolve any machine fault or alert.
- Save: updates shared state, appends an activity entry (Demo supervisor, simulated time 6:00 PM for 22 Dec), saves locally, closes and announces a toast. Lists, summaries, dashboard KPIs and badges update together; quantities never change. A save with nothing changed adds no history ("No changes to save").
- Cancel, Escape and × discard the draft; reopening starts from the saved record. Double submits are ignored.

### Problems found and fixed

- **Dashboard table clipped at 1280–1400px (since Phase 5)**: the Recent Work Orders table was wider than its half-width column and the table wrapper hid the overflow, so View Details was cut off. Page-level overflow checks didn't see it. Fix: Recent Work Orders and Priority Alerts sit side by side only from 1440px (the Figma frame width) and stack below. The `Table` wrapper now scrolls instead of clipping as a safety net, and a new browser test fails if any table is wider than its container at 1280/1366/1440/1920.
- Shared row display (`order-display.tsx`: badges, priority, due text, progress) is now used by both the dashboard and the list, so the two can't drift apart.

### Differences from Figma

- Times, due dates, product names and history come from the JSON (e.g. WO-106 due 5:00 PM; WO-102's history is "Order assigned" 6:00 AM and "Status recorded: Delayed" 2:00 PM), not the mock-up text. "Accepted Units" is labelled "Passed Units" to match the data field.
- The list table puts the line under the product (Figma has a separate column) so all columns fit at 1280px.
- The Complete summary card says "Target quantity met" (Figma: "On schedule", which the data doesn't support).
- Added an Only overdue & delayed toggle, the Sort menu for cards, and the Related Machines & Alerts panel (Figma shows the machine only).
- No unsaved-changes warning on Cancel: the dialog is small and Cancel is explicit; the draft is simply discarded.

### Files

- New: `src/components/work-orders/{WorkOrdersView,WorkOrderSummary,WorkOrderTable,WorkOrderCard,WorkOrdersSkeleton,WorkOrderDetailView,WorkOrderDetailContext,WorkOrderStatusDialog,order-display}.tsx`, `src/utils/work-orders.ts`, `src/lib/list-memory.ts`, `tests/unit/work-orders.test.tsx`, `tests/e2e/work-orders.spec.ts`.
- Changed: `src/app/work-orders/page.tsx` and `[id]/page.tsx` (route shells replaced), `src/components/dashboard/{RecentWorkOrders,DashboardView,DashboardSkeleton}.tsx`, `src/components/layout/PageHeader.tsx` (`back.restoreList`), `src/components/ui/{Badge,Table}.tsx`, `src/lib/status.ts` (operation statuses), `tests/e2e/{foundation,shell}.spec.ts` (detail title; no longer relying on the old placeholder page).

### Check results (23 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run lint` / `npm run typecheck` | Pass |
| `npm test` | 185/185 passed (10 files; 19 new) |
| `npm run build` | Pass |
| `npm run test:e2e` | 108 passed, 24 skipped by design. New in all 3 projects: urgency order and pagination; search + priority → detail (WO-106 Running and Overdue) → Back to Work Orders restores the list; dashboard → WO-102 → blank reason rejected → Escape discards → valid save → history → reload persists → list; WO-106 Running → Delayed with Complete unavailable, then dashboard shows 2 Delayed and actual still 620; WO-103 Queued → Running; dashboard Review → exceptions preset; WO-201 context note and switch; WO-999 not found; 320px detail and dialog. Plus the 1280–1920 table-fit check. |
| Visual QA (production build) | List, WO-102, WO-106 and WO-201 at 1920/1440/1280/1024/768/390/320, dashboard at all 7 widths: no page overflow, no table wider than its container, no target under 24px, 0 console errors or warnings. Dialog checked at 1440/768/390. Fixed during QA: phone sort menu squeezed, delay card stretched, dashboard table clipped. |
| Source inputs | 13/13 unchanged |

### Known limits

- The dataset has at least one order in every Plant / Shift / Date scope, so the list's true-empty state is never reached with the seed data; no-results is covered.
- No reset-demo-data control yet (deferred, needs your approval). To start over, clear the site's local storage.

### Next: Phase 8 (alerts and exception handling)

- Alert list with filters, detail drawer with linked records, acknowledgement confirmation from the Alerts page, already-acknowledged handling.

## Phase 8 — Alerts and exception handling

### What was built (`/alerts`)

- **Summary card**: unacknowledged alerts in the current plant/shift/date, split by severity ("3 (1 Critical · 2 High)" by default), with a note that acknowledging records review and does not resolve the fault or delay.
- **Filters**: Severity and Acknowledgement status, mirrored to the URL (`?severity=&status=`), with a result count, Clear, and a no-results state. 20 and 21 Dec have no alerts, so the true empty state "No alerts in this context" is reachable.
- **List**: unacknowledged first, then severity, then oldest. Acknowledged alerts stay listed. Table from 1440px, cards below (two columns from 768px). Each entry has View Details and Acknowledge, or a disabled "Acknowledged" button with a screen-reader explanation.
- **Detail drawer** (`?alert=AL-001`, side drawer / bottom sheet on phones): message as title, severity and acknowledgement badges, raised time and context, acknowledged time and actor. A "Message & current state" panel reads the recorded data: the machine's latest snapshot status and notes, and the order's status, overdue flag, units and delay reason. Inspect Machine and View Work Order links keep the global filters. An alert from another plant/shift gets a note and an explicit "Switch filters to this context" link. Unknown IDs show "Alert not found".
- **Acknowledgement**: the shared confirmation dialog (also used on the dashboard) opens from the list or the drawer. Cancel/Escape change nothing; Confirm records time and actor once, updates the bell, nav and dashboard counts, announces success and persists. AL-001: 3 → 2, M04 stays Fault, WO-102 stays Delayed.
- Entry points: dashboard Priority Alerts "View", the machine drawer's "View AL-xxx in Alerts", and the bell/nav.
- Removed the unused `RouteShell` placeholder component (no placeholder routes remain).

### Differences from Figma

- Times and messages come from the JSON (AL-001 11:45 AM "Hydraulic press M04 fault detected", AL-002 12:45 PM, AL-004 5:15 PM, AL-003 8:00 AM), not the mock-up text.
- Message and related machine/order share one table column so the table fits; the table appears from 1440px and cards are used below.
- The drawer's impact text is built from recorded machine/order data rather than free text, so nothing is invented.

### Files

- New: `src/components/alerts/{AlertsView,AlertDetailDrawer,AlertsSkeleton}.tsx`, `tests/unit/alerts.test.tsx`, `tests/e2e/alerts.spec.ts`.
- Changed: `src/app/alerts/page.tsx` (placeholder replaced), `src/utils/alerts.ts` (list params, parse/filter, per-severity counts), `src/components/alerts/AcknowledgeAlertDialog.tsx` (comment).
- Removed: `src/components/layout/RouteShell.tsx`.

### Check results (23 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run lint` / `npm run typecheck` | Pass |
| `npm test` | 195/195 passed (11 files; 10 new) |
| `npm run build` | Pass |
| `npm run test:e2e` | 127 passed, 26 skipped by design. New in all 3 projects: list order and summary; AL-001 details → cancel (no change) → confirm → bell 3 → 2, drawer shows actor/time, M04 Fault and WO-102 Delayed → reload persists, then machine and order pages still show Fault/Delayed; filters/no-results/clear and empty 21 Dec; dashboard → AL-002 → order, machine drawer → AL-001 → Inspect Machine; browser Back closes the drawer, out-of-scope switch, AL-999 not found; 320px list, drawer and dialog. Plus the 1440/1920 alerts table-fit check. |
| Visual QA (production build) | `/alerts`, `?alert=AL-001`, `?alert=AL-003` and `?date=2026-12-21` at 1920/1440/1280/1024/768/390/320: no page overflow, no table wider than its container, no target under 24px, 0 console errors. |
| Source inputs | 13/13 unchanged |

### Known limits

- No reset-demo-data control yet (deferred, needs your approval). To undo acknowledgements, clear the site's local storage.
- Acknowledgement cannot be undone in the app (by design: it records a review).

### Next: Phase 9 (system states and accessibility)

- Exercise loading/empty/no-results/error/success/validation states across modules, keyboard and screen-reader review, storage/seed failure recovery, contrast and touch targets.

## Phase 9 — System states and accessibility

### Automated accessibility sweep (new, no extra dependency)

`tests/e2e/support/audit.ts` + `tests/e2e/accessibility.spec.ts` audit 15 screens and overlays in all three viewport projects: dashboard (default and 21 Dec Plant B), machine drawer, machines (and no-results), work orders (and no-results), WO-102 detail, Update Status dialog showing a validation error, work-order not found, alerts (and the empty 21 Dec state), alert drawer, acknowledgement dialog, page not found. Checks:

- Accessible names for every interactive element, dialog and image (Chromium's own accessibility tree via CDP).
- One h1 and no skipped heading levels (in document order: the CDP tree is not in document order, found while testing the audit).
- No duplicate IDs or broken `aria-labelledby` / `aria-describedby` / `aria-controls` references.
- Text contrast of every visible text element, HTML and SVG (AA: 4.5:1, 3:1 for large text; disabled and visually hidden text exempt).
- Targets at least 24×24px (WCAG 2.5.8), inline text links excepted.
- Keyboard sweep of `/`, `/machines`, `/work-orders`, WO-102 and `/alerts`: every Tab stop has a visible 2px indicator and is not hidden behind the sticky header or bottom navigation.
- A self-check plants one defect per check (low-contrast HTML and SVG text, 16px button, unnamed button, skipped heading, duplicate ID, link without a focus ring) and expects each to be reported, so the audit can actually fail.

These are automated checks against WCAG 2.2 AA criteria, not a formal conformance claim. Not covered: a real screen-reader run (NVDA/VoiceOver), and the browser's own 200% zoom (reflow is checked by width instead).

### Problems found and fixed

- **Focus lost after acknowledging.** The Acknowledge button that opened the confirmation becomes a disabled "Acknowledged" button (React reuses the same element), so focus fell to `<body>`. `Dialog` now falls back in order: opener → `returnFocusRef` → a dialog still open underneath → `<main>`. Alerts list: focus goes to the row's View Details. Drawer: to the drawer title. Dashboard (the row disappears): to `<main>`. SVG openers (floor schematic machines) are now recognised too.
- **Duplicate IDs on the Alerts page**: the acknowledged-note ID was rendered by both the table and the cards (one hidden by CSS); now unique per layout.
- **Acknowledging inside the drawer was not announced**: the page's toast sits behind the modal drawer, where it is inert. The drawer's acknowledgement line is now a polite live region.
- `LoadingState` now sets `aria-busy="true"`.

### System states

| State | Where it is shown | How it is verified |
| --- | --- | --- |
| Loading | Route and module skeletons (labelled, static) until client data renders | No-JS browser test: skeleton visible on every module |
| No JavaScript | New `<noscript>` notice explaining why the skeleton stays | Notice present in the served HTML (Playwright parses pages as scripting-enabled, so `<noscript>` itself can't render in the test) |
| Empty | Alerts on 20/21 Dec; dashboard panels per scope | Alerts e2e + audit |
| No results | Machines, work orders, alerts with filters | Existing e2e + audit |
| Not found | Unknown route, WO-999, AL-999, unknown machine | Existing e2e + audit |
| Validation | Update Status without a delay reason | Existing e2e + audit (error wired via `aria-describedby`/`aria-invalid`) |
| Success | Toasts (polite live region), drawer live region | Existing e2e + new unit test |
| Storage blocked | Banner; changes apply for the visit; toast says "Recorded for this visit only"; nothing survives reload | New e2e (localStorage throws) |
| Storage write failure | Banner "couldn't be saved"; dismissible | New e2e (quota error on our key) |
| Saved data unreadable / other version | Banner; original data shown | Existing + new e2e |
| Route error | `app/error.tsx` with Retry | Unit test: Retry re-runs the segment |
| Root/seed error | New `app/global-error.tsx`: names an invalid dataset rather than showing wrong figures, with Retry | Unit test with a real `SeedValidationError` |

Error boundaries are verified by unit tests, not in the browser: the app has no way to throw on purpose, and no hidden switch was added to production.

### Other checks

- Reflow: no horizontal scrolling at 320px and at 640px (1280px at 200% zoom) on the dashboard, machine drawer, machines, work orders, WO-102, alerts and the alert drawer.
- Reduced motion: transitions are removed (`prefers-reduced-motion`).
- Keyboard-only flows: acknowledgement from the list, the drawer and the dashboard; WO-106 Running → Delayed with reason, focus back on Update Status; sortable headers with Enter and Space and `aria-sort`; Tab and Shift+Tab never reach the page behind an open dialog.

### Files

- New: `src/app/global-error.tsx`, `tests/e2e/{accessibility,system-states}.spec.ts`, `tests/e2e/support/audit.ts`, `tests/unit/system-states.test.tsx`.
- Changed: `src/components/ui/{Dialog,ConfirmationDialog}.tsx` (focus fallback), `src/components/alerts/{AlertsView,AlertDetailDrawer,AcknowledgeAlertDialog}.tsx` (return focus, unique IDs, live region), `src/components/feedback/states.tsx` (`aria-busy`), `src/app/layout.tsx` (`<noscript>`), `tests/unit/alerts.test.tsx`.

### Check results (23 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run lint` / `npm run typecheck` | Pass |
| `npm test` | 200/200 passed (12 files; 5 new) |
| `npm run build` | Pass |
| `npm run test:e2e` (3 workers) | 217 passed, 32 skipped by design, 0 failed. New: 15 audits and 5 keyboard sweeps per project, audit self-check, 5 keyboard flows, no-JS, blocked storage, failed write, version mismatch, reflow 320/640, reduced motion. |
| Discrimination | Focus-fallback unit tests fail with the old Dialog logic; audit self-check confirms each check reports planted defects |
| Source inputs | 13/13 unchanged |

On this machine, running the browser suite with the default worker count sometimes crashed Chromium workers (`ERR_INSUFFICIENT_RESOURCES`), an environment limit; with 3 workers the full suite passes.

### Known limits

- After acknowledging inside the drawer, the success toast is hidden behind the drawer until it closes; the drawer shows and announces the result itself.
- No reset-demo-data control yet (still awaiting your approval).
- No manual screen-reader pass; automated checks only.

### Next: Phase 10 (responsive refinement and Figma fidelity)

- Screen-by-screen comparison with the Figma/Stitch frames at 1440/768/390 and the intermediate widths; spacing, typography and alignment fixes; record approved differences.

## Phase 10 — Responsive refinement and Figma fidelity

### Method

- The Figma connector was not available in this session, so the comparison used the 14 frames exported in earlier phases: desktop d1–d9 (dashboard, machines, machine drawer, work orders, WO detail, update modal, alerts, alert drawer, acknowledgement modal), tablet dashboard t1, mobile dashboard m1 and mobile machines m2. There are no tablet/mobile frames for work orders, WO detail or alerts; those were checked for consistency with the frames that exist.
- The app was captured at each frame's exact size and state (production build) and compared screen by screen.

### Changes

| Screen | Change (frame) |
| --- | --- |
| Dashboard, below 1440px | Priority Alerts now come before Recent Work Orders (t1, m1: exception-first). DOM order follows, so keyboard and screen-reader order match the stacked layout; from 1440px CSS places the orders table in the left column as in d1. |
| Dashboard, tablet | Plant A and Plant B side by side (t1). |
| Dashboard, phone | View sits beside the alert text instead of wrapping (m1). |
| KPI cards | Phone values 24px (new `text-kpi-compact` token; m1, m2), tighter padding and a 28px icon chip below 1280px, so titles fit on one line at 768 and 390. |
| Machines and Work Orders summaries | New `tinted` KPI variant: uppercase label in the status colour, tinted Fault/Overdue/Maintenance cards (d2, d4, m2). |
| Work orders, 1440px | Search, filters, exceptions toggle and Clear on one row (d4). |
| Dialogs | Summary labels in uppercase captions (d6, d9), matching the drawers. |
| Phone header | 36px brand tile and tighter Filters button padding so "All Plants · All Shifts · 22 Dec" fits on one line at 390px (m1, m2). It still wraps at 320–360px. |

### Remaining differences (kept on purpose)

- Work-order detail header: Figma puts an outlined Back button beside the title with the context line under it; the app keeps the back link above the title and the context line in the page body. No content or behaviour difference; moving the context into the server-rendered header would make it depend on client state.
- Desktop content uses even 32px margins; d1's content column stops at 1368px while its own header runs to 1408px.
- Recorded earlier and unchanged: work-order table merges product/line (fits at 1280px); dashboard orders table shows priority, line and due under the product; trend chart has a data-table toggle; mobile floor schematic stacks instead of scrolling sideways (F1); phone Machines/Work Orders keep their filters inline (the frames don't show where they go); JSON values instead of mock-up text everywhere.

### Files

- Changed: `src/components/dashboard/{DashboardView,PlantOverview,PriorityAlerts}.tsx`, `src/components/ui/KpiCard.tsx`, `src/app/globals.css` (`--text-kpi-compact`), `src/components/machines/MachineSummary.tsx`, `src/components/work-orders/{WorkOrderSummary,WorkOrdersView,WorkOrderStatusDialog}.tsx`, `src/components/alerts/AcknowledgeAlertDialog.tsx`, `src/components/layout/{PageHeader,GlobalFilters}.tsx`, `tests/e2e/dashboard.spec.ts` (layout regression test).

### Check results (23 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run lint` / `npm run typecheck` | Pass |
| `npm test` | 200/200 passed |
| `npm run build` | Pass |
| `npm run test:e2e` (3 workers) | 217 passed, 32 skipped by design, then the new layout test passed (section order at 390/768/1280/1440, plants two-up at 768, one-line phone header) |
| Visual QA (production build) | Dashboard, machines, work orders (list, WO-102, WO-106, WO-201), alerts (list, drawer, empty, acknowledgement) at 1920/1440/1280/1024/768/390/320: no page overflow, no clipped tables, no target under 24px, 0 console errors |
| Breakpoint edges | 360, 412, 767, 768, 1023, 1024, 1279, 1280, 1366, 1439, 1440 × 7 pages (incl. both drawers): no page overflow or clipped tables, 0 console errors |
| Source inputs | 13/13 unchanged |

### Known limits

- No tablet/mobile frames were available for work orders, WO detail and alerts.
- Figma connector unavailable this session; the comparison relies on the earlier exports.
- No reset-demo-data control yet (still awaiting your approval).

### Next: Phase 11 (testing, performance and release-candidate build)

- Clean production build, full test run, console/network/asset audit, layout-shift check, final screenshot candidates.

---

## Phase 11 — Testing, performance and release-candidate build

### Fixes made in this phase

| Issue found | Fix |
| --- | --- |
| Layout shift (CLS 0.135) on a throttled phone at 390px: before Inter loads, the fallback font is wider, so the header context line ("All Plants · All Shifts · 22 Dec") wrapped to two lines and then jumped back to one. | The line is truncated at 390px and up (`min-[390px]:truncate` in `PageHeader`); below 390px it still wraps, as recorded in Phase 10. CLS is now 0.000 on every route, width and profile measured. |
| The dashboard waited for Recharts (~121 KB gzip, the largest dependency) before rendering, although the trend chart is below the fold at every width. | `TrendChart` is loaded with `next/dynamic` as its own chunk, with a labelled skeleton of the same size (no layout shift). JS needed to render the dashboard: 332 → 214 KB gzip. |
| The first dashboard unit test sometimes passed the 5 s timeout after that change, because jsdom imported the chart chunk lazily. | `tests/unit/dashboard.test.tsx` preloads the chart module in `beforeAll`; 4 full runs in a row passed (200/200). |

### Performance (production build, `next start`, single local runs, Chromium via Playwright)

These are single measurements on one machine against localhost, so treat them as indicative, not as benchmarks. "Throttled" = 4× CPU slowdown + slow-4G network emulation.

| Measure | Result |
| --- | --- |
| JS needed to render (gzip, chunks referenced by the HTML) | `/` 214 KB · `/machines` 206 KB · `/work-orders` 206 KB · `/work-orders/WO-102` 208 KB · `/alerts` 207 KB |
| CSS / fonts | 9 KB CSS; 69 KB self-hosted Inter + JetBrains Mono |
| CLS | 0.000 for all 5 routes × 1440/390 × unthrottled/throttled |
| First Contentful Paint | ~60–110 ms unthrottled; ~850–950 ms throttled |
| Largest Contentful Paint (throttled) | ~2.5–2.7 s; dashboard improved from 3.2 s (1440) / 3.4 s (390) to 2.7 s |
| Network | Only `localhost` contacted; 0 failed requests; 0 console messages on any of the 20 loads |
| After load | Next.js `<Link>` prefetches the other routes' chunks, so total JS transferred is ~340 KB per visit; this is intentional (instant navigation) |

### Release-candidate checks (23 Dec 2026)

| Check | Result |
| --- | --- |
| Clean build (`.next` deleted, `npm run build`) | Pass, no warnings; 25 static pages; `/work-orders/[id]` partial prerender with 16 paths |
| `npm run lint` / `npm run typecheck` | Pass |
| `npm test` | 200/200 passed |
| `npm run test:e2e` (3 workers) | 218 passed, 34 skipped by design, 0 failed |
| Fresh clone (`git clone` of the Phase 10 commit (`084e618`) + this phase's diff, `npm ci`, then lint, typecheck, unit, build, e2e) | `npm ci` OK (479 packages, ~1 min); all checks pass with the same counts as above |
| Console audit of flows at 1440 and 390 (filters/reset, M04 from SVG → WO-102 → edit reason → save, back/forward, alert acknowledgement, AL-004 drawer, work-orders page 2, machine filters, reload) | 0 console errors or warnings, 0 page errors, 0 failed requests |
| Screenshot candidates (dashboard, machines, work orders list/detail/dialog, alerts list/drawer/empty/acknowledgement at 1920/1440/1280/1024/768/390/320; 79 captures) | No page overflow, no clipped tables, no target under 24 px, 0 errors. Kept outside the repo; the final set goes into `screenshots/` in Phase 12. |
| `npm audit` (all and `--omit=dev`) | 0 vulnerabilities |
| Git hygiene | No secrets, tokens, credentials, personal email or build output tracked |
| Source inputs | 13/13 unchanged (SHA-256) |

### Install notes found by the clean clone

- `npm ci` prints `EBADENGINE` warnings on Node 22.14: `hookified@3.3.1` and `hashery@3.0.6` ask for Node ≥ 22.18. Both are dev-only, pulled in by ESLint's cache (`eslint → file-entry-cache → flat-cache → cacheable`). Lint, build and the app all work on 22.14, so `engines` stays at ≥ 22.13; the README recommends 22.18+ for a warning-free install.
- `npm ci` also prints an `ERESOLVE overriding peer dependency` warning: `eslint-config-next@16.5.3` bundles `eslint-plugin-import@2.32.0`, which declares ESLint ≤ 9 as a peer while the project uses ESLint 10. Lint runs cleanly; nothing to change until that plugin updates.
- `npm ls` lists `@emnapi/runtime`, `@img/sharp-wasm32` and `tslib` as extraneous; they come from the lockfile's optional `sharp` entries and appear in a fresh clone too. Harmless.

### Files

- Changed: `src/components/layout/PageHeader.tsx` (truncate context line from 390px), `src/components/dashboard/DashboardView.tsx` (lazy `TrendChart` with skeleton), `tests/unit/dashboard.test.tsx` (preload), `README.md`, `DEVELOPMENT_PROGRESS.md`.

### Known limits

- Performance figures are single local runs, not field data or repeated lab medians.
- The toast is hidden behind a modal drawer when a save fails while the drawer is open; the drawer has its own live region (recorded in Phase 9).
- No reset-demo-data control (still awaiting your decision).
- Figma connector still unavailable; Phase 12 should confirm the editable Figma and prototype links open for an evaluator (you check share permissions in a private window).

### Next: Phase 12 (final evidence and submission)

- Final screenshots into `screenshots/`, README design rationale, rendering/performance summary, test evidence, AI/tool disclosure, known limitations, and a source ZIP or repository checklist (no push/publish without your approval).

---

## Phase 12 — Final evidence and submission preparation

### Delivered

- `screenshots/`: 32 PNGs captured from the production build (Chromium via Playwright, fresh storage per shot): dashboard 1440/768/390/320 plus filtered and chart-table views; machines and inspection (including M04 opened from the SVG with the keyboard); work-order list, no-results, detail at 3 widths, update dialog (desktop and mobile), blank-reason validation, saved reason with history and toast, not-found; alerts at 3 widths, detail drawer, acknowledgement dialog (desktop and mobile), acknowledged state (count 3 → 2), empty context. Every capture: no page overflow, no Next.js dev overlay, 0 console errors.
- `README.md`: design links, screenshot index, design rationale, test evidence, tools/AI/third-party disclosure, known limitations, `npm ci` setup, and a Windows note (below).
- Source ZIP check: the 168 tracked and new files (no `node_modules`, `.next`, `.git`, test output or build info), 5.9 MB. Unpacked elsewhere: `npm ci` (479 packages), `npm run build` and 200/200 unit tests pass.

### Found in this phase

- Vitest fails every file with "failed to find the current suite" when the terminal's working directory uses a lowercase drive letter (`d:\…`): two copies of Vitest get loaded. From `D:\…` everything passes. Setting `root` in `vitest.config.mts` did not help, so the config is unchanged and the README documents the workaround.
- WO-102's "Fabrication / assembly" step shows Paused; that is the JSON value (`status: "Paused"`), not a derived label.

### Check results (23 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run check` (lint, typecheck, unit) | Pass; 200/200 |
| Production build | Unchanged since the Phase 11 run (no source changes in this phase) |
| Playwright | Not rerun (no source changes); Phase 11 result: 218 passed, 34 skipped, 0 failed |
| Personal data scan | No email addresses or secrets in tracked or new files; the owner's name appears only in `CLAUDE.md` |
| Source inputs | 13/13 unchanged |

### Owner actions before submitting

- Open the Figma design and prototype links in a private window to confirm an evaluator can open them (editable design, component variants) — not verified from here.
- Delivery: pushed to https://github.com/girishpp89/manufacturing-production-monitoring-system (`main`) on 23 Dec 2026, at the owner's request. Nothing else has been published or deployed.
- `git archive --format=zip --prefix=prodmon-os/ -o ../prodmon-os-source.zip HEAD` creates the ZIP from the committed tree, after the Phase 12 commit.

### Repository (23 Dec 2026)

- Before the first push, the author and committer email on every commit was changed to the owner's GitHub noreply address, at the owner's request, so the work email isn't published. File contents were unchanged and verified against a backup, which was then deleted. Every commit ID changed, so the IDs in this file are the rewritten ones (Phase 1 `75f33b7` … Phase 10 `084e618`, Phase 11 `3049ead`, Phase 12 `2809877`).
- The GitHub repository already had a one-line starter README; it was merged with the project README kept (no force push).

---

## Post-submission change: demo sign-in (23 Dec 2026)

Requested by the owner after Phase 12: a sign-in page for the Shift Supervisor with dummy credentials shown as a hint, laid out like a supplied reference (illustrated panel left, sign-in card right, with a project-related graphic), and Log out after signing in. CLAUDE.md lists authentication as out of scope, so this is built and labelled as a **demo gate, not security**. The plan was approved before work started.

### Owner decisions

| Question | Decision |
| --- | --- |
| Visual style | Reference layout in ProdMon style: flat teal, solid cards, design-system inputs. The reference's gradient, glass cards and pill inputs are not used (DESIGN.md forbids them). |
| Log out on phones | Account button in the page header (the bottom bar keeps 4 tabs). |
| Session and credentials | `supervisor` / `Shift@2026`; signed in until Log out (7-day cookie). |

### What was built

- `src/lib/auth.ts`: demo account, cookie session, `safeNextPath` (same-origin paths only), full-page `navigateTo` after sign in/out.
- `src/proxy.ts`: signed out → `/login?next=…`; signed in on `/login` → back to `next`.
- Route group `src/app/(console)/` (URLs unchanged) holds the console pages with the navigation layout. The root layout keeps the document, skip link and providers. A console `not-found.tsx` keeps the navigation for `notFound()`; the root one covers unmatched URLs. Shared `NotFoundView`.
- `/login`: `LoginShowcase` (original SVG schematic and three stat cards computed from the seed: availability 4/6, overdue 2, achievement 77.5%, captioned as a demo snapshot), `LoginForm`, `SignedOutNotice`.
- Log out: `LogoutControl` in the sidebar footer, rail and phone header, with one confirmation dialog. `SessionGuard` re-checks on `pageshow` (Back after Log out).
- Six Material Symbols paths added (login, logout, visibility, visibilityOff, person, lock), copied from `@material-symbols/svg-400@0.51.0` (44 icons now).

### Deviations and why

- The reference's "Forgot password", "Change password with a reset key" and "Create account" links are omitted: they would be dead links (CLAUDE.md: no placeholder controls).
- The Sign in button stays enabled and explains missing or wrong input inline, instead of staying disabled until the fields are filled.
- Phone header: the new account button left too little room (the title "Work Orders" wrapped and the filter context was cut off at 390px). The Filters button is now icon-only on phones (count badge and accessible name kept), and the filter context moved to its own full-width row under the title. It now fits on one line from 320px (it used to wrap there); the header is 20px taller on phones. The brand tile is hidden below 360px.

### Also in this change

- `src/app/(console)/work-orders/[id]/page.tsx`: `export const instant = false`, fixing the dev-overlay "URL data outside of Suspense" error (committed separately first).

### Check results (23 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run lint` / `npm run typecheck` | Pass |
| `npm test` | 222/222 passed (22 new in `tests/unit/auth.test.tsx`) |
| `npm run build` | Pass, no warnings; proxy listed; 26 static pages |
| `npm run test:e2e` (2 workers) | 239 passed, 34 skipped by design, 0 failed. The first run had 1 failure: the Phase 10 phone-header test measured the old layout. It was updated to check one untruncated line at 390 and 320px. New `auth.spec.ts` (18) covers deep-link redirect and return, errors, the hint, `/login` while signed in, Log out cancel/confirm, Back after Log out, the 404 status, and audits plus overflow on the sign-in page. The accessibility sweep now includes the Log out dialog. |
| Dev server (`npm run dev`) | `/login` and all console pages at 1440 and 390: 0 console messages, no dev-overlay issues |
| Screenshots | All recaptured signed in, plus 7 sign-in and Log out images (39 in total). No overflow or console errors; the not-found capture logs only its intended 404 document status. |

## Post-submission revision: minimal sign-in page (23 Dec 2026)

Owner feedback on the sign-in page: the left panel had too much on it, the whole page should fit on screen, and the credentials box should become an icon that shows them in a popover, to shorten the form.

- `LoginShowcase` is now minimal: a tagline pill, the headline and one line of subtext, over a faint flat dot grid. Below them is a "product preview" of two overlapping cards that echo the console:
  - an availability card: 4/6 and 66.67%, one status segment per machine grouped by plant, and status counts;
  - an exception card: M04 Hydraulic Press, Fault, Plant B · Line B-L1, linked WO-102.
  All values come from the seed's default context; the stat cards are removed. A first attempt with circular machine nodes on a line looked dated to the owner and was replaced.
- New `DemoCredentialsHint`: a "Demo credentials" text button with an info icon. The popover opens above it on hover or keyboard focus, and stays open when clicked. It closes when the pointer leaves, when focus leaves, on Escape (focus returns to the trigger) or on a second click. It holds the username, password and "Fill in demo credentials". The wrong-credentials message now points to it.
- Further owner requests:
  - The signed-out confirmation hides itself after 5 seconds and drops `?signedOut=1` from the address.
  - The sign-in sheet has large rounded corners (32px from 1024px; 24px top corners on smaller screens) and overlaps the teal panel, as in the owner's reference. This deliberately departs from the 12px card radius; the rest of the console is unchanged.
  - The whole card is narrower: 64rem maximum, with a 26–30rem sign-in sheet.
  - Rounder corners across the app: `--radius-card` 12px → 16px and `--radius-btn` 8px → 12px (buttons, inputs, selects). DESIGN.md is unchanged; this is a recorded owner-approved deviation.
  - Header height: the inline Plant / Shift / Date / Reset row is replaced by a Filters button that opens `FilterDrawer`, a right-hand drawer (bottom sheet on phones) with the same staged Apply / Reset / discard behaviour phones already had. The filter context is shown next to the button from 1024px and on its own line below that. The dashboard header went from about 165px to 97px at 1440px. It was then aligned with the sidebar/rail brand block: from 768px the row is 80px plus a 1px border. The title uses a new `text-header-title` token (22px/28px 600, down from 28px/36px). From 1024px the back link on detail pages is a compact 24px line (WCAG 2.5.8 minimum; 40px or more on touch sizes). Measured: header 81px = brand block 81px on list and detail pages at 1024–1920px. At 768px the row is 80px, plus the filter-context line below it.
  - Every drawer, sheet and dialog animates in and out (shadcn/vaul easing `cubic-bezier(0.32, 0.72, 0, 1)`, 500ms; centred dialogs fade and scale over 200ms). This is CSS only on the native dialog. The owner saw the drawers appear abruptly because Windows "Animation effects" was off, which makes Chrome report `prefers-reduced-motion: reduce`, and the global rule then removed every transition. At the owner's request, dialogs keep the full slide even when reduced motion is requested (a single, user-triggered, non-looping movement); every other transition still respects the setting. Measured in both modes: the side drawer goes from x=1440 to 980 over about 500ms and back; the phone sheet goes from y=844 to 378 and back. Measured in Chromium: the side drawer goes from x=1440 to 980 on open and back to 1439 on close; the phone sheet goes from y=844 to 378 and back. `useRetainedValue` keeps a drawer's content in place while it slides out.
  - Every dropdown is the new themed `Select` (`src/components/ui/Select.tsx`) instead of the browser's native list. That covers the global filters; the alert, machine and work-order list filters; the phone sort menu; Update Status; and the dev component page. It follows the WAI-ARIA select-only combobox pattern. The listbox opens in the top layer (Popover API, with a fixed-position fallback), so it isn't clipped inside drawers and dialogs, and it flips upward near the bottom of the screen. Escape closes only the list, not the surrounding dialog (verified). Tests now pick options through `tests/e2e/support/select.ts` and `tests/unit/select-helpers.ts`. The keyboard-only update test now uses open, type-ahead "d", Enter.
  - The whole app has thin, light-grey scrollbars (`scrollbar-width: thin`, strong-border token thumb, with a WebKit fallback).
- `/login` fits the viewport on desktop (`h-dvh` card capped at 52rem, min 38rem). Measured with no vertical scroll at 1920x1080, 1890x868, 1440x900, 1366x768, 1280x720, 1024x768, 768x1024, 390x844 and 360x740. At 320x640 the page scrolls 90px, which is accepted for that size. No horizontal overflow at any size.

| Check | Result |
| --- | --- |
| `npm run lint` / `npm run typecheck` | Pass |
| `npm test` | 226/226 passed (popover, auto-hide notice and filter-drawer tests) |
| `npm run build` | Pass |
| `npm run test:e2e` (2 workers) | Popover change: 238 passed, 34 skipped, 0 failed. After the filter drawer, animations, radius and scrollbar changes: 243 passed, 30 skipped, 0 failed. The first run had 3 failures (one test in each viewport) where the filter-context text now matches twice; the test now asserts exactly one visible match. The inline-filter tests now use the drawer through a shared helper (`tests/e2e/support/filters.ts`) at every width. |
| Screenshots | Sign-in images recaptured, plus `login-credentials-popover-{desktop-1440,mobile-390}`. All screenshots were then recaptured for the header, radius and scrollbar changes, with `filters-drawer-desktop-1440` and `filters-sheet-mobile-390` added (43 in total). No overflow or console errors. |

## Post-submission revision: first-run walkthrough (24 Dec 2026)

Owner question: how does a supervisor using the console for the first time know what to do? Owner decisions: a welcome dialog with a step-by-step guided tour on the real Dashboard, and a Help button in the header to replay it.

- **When it shows:** the first time the Dashboard opens in a browser, after the demo data has loaded. "Start tour" runs 8 steps. "Not now", Escape or × stores `dismissed`, and the welcome doesn't return. Finishing or skipping stores `done` (localStorage `prodmon-os:onboarding:v1`). If storage fails, an in-memory value keeps it from repeating during the page's lifetime; no error is shown, because the tour isn't critical.
- **Steps:**
  1. What the console is (one shift, exceptions first, fictional data for 22 Dec 2026, edits saved in this browser).
  2. The Filters button.
  3. Operational Snapshot & Exceptions.
  4. Priority Alerts (acknowledging doesn't resolve the fault or delay).
  5. Recent Work Orders (View Details → Update Status / delay reason).
  6. The floor schematic (for example M04 in Fault).
  7. The navigation (and the bell count).
  8. Help.

  The wording uses the real control labels.
- **Highlight:** a modal `<dialog>` makes the page behind inert (shown, not operated). A spotlight box over the target uses the scrim token as its shadow. The step card sits below, above or beside the target, or docks at the bottom when the target is taller than the screen, and always stays on screen. A missing or hidden target falls back to a centred card. The step title takes focus; Escape skips; ←/→ move. Afterwards focus returns to Help.
- **Help** (`?` icon, "Help: take the tour") is in every page header. From another page it opens the Dashboard with the global filters kept, then starts the tour.
- The tour is orientation only: it never changes data, filters or alerts (e2e checks that the alert count is unchanged after a tour).
- **Files:**
  - new: `src/lib/onboarding.ts`; `src/components/onboarding/{TourProvider,WelcomeDialog,TourCard}.tsx`.
  - changed: `PageHeader` (HelpButton), `GlobalFilters` (`data-tour="filters"`), `app/(console)/layout.tsx` (provider), `globals.css` (`.tour-motion`).
  - The `help` icon is from `@material-symbols/svg-400@0.51.0` (45 icons now).
- **Tests:**
  - `tests/unit/onboarding.test.tsx` (10 tests) and `tests/e2e/onboarding.spec.ts` (3 tests × 3 viewports).
  - The Playwright config now seeds the "tour seen" flag, and the specs that reset demo data use `tests/e2e/support/storage.ts` `clearDemoStorage`, which keeps the flag. This keeps the welcome from covering the pages under test.
- **Issues found while building:**
  - On step 1, focus didn't reach the title: the card was `visibility: hidden` until measured, and the closing welcome dialog restored focus afterwards. Now the card is transparent until placed, and the title is focused in a passive effect.
  - In jsdom, focus went back to "Start tour" inside the closed welcome dialog. Openers inside a closed dialog are now skipped.

| Check | Result |
| --- | --- |
| `npm run lint` / `npm run typecheck` | Pass |
| `npm test` (`vitest --maxWorkers=2`, low free memory on this machine) | 236/236 passed |
| `npm run build` | Pass. The first attempt failed with an out-of-memory error at about 0.8 GB free; it passed when re-run unchanged. |
| `npm run test:e2e` (`--workers=1`) | 252 passed, 30 skipped, 0 failed |
| Manual run in Chromium (production build) | Full keyboard tour at 1440, 768, 390 and 320: card always on screen, no horizontal overflow, no console errors, focus back on Help, flag `done`. |
| Screenshots | All recaptured with the flag set, plus `onboarding-welcome-desktop-1440`, `onboarding-step-desktop-1440` and `onboarding-step-mobile-390` (46 in total). Overflow 0; the only error is the intended 404 on WO-999. |
| Source inputs | 13/13 SHA-256 unchanged |

### Follow-up: phone header at narrow widths (24 Dec 2026)

Found while checking the README against the screenshots: at 320px, the Help button added for the tour left too little room, and the header title broke mid-word ("Dashbo / ard"). The overflow tests didn't catch it because nothing spilled sideways.

- Help is hidden below 360px. There the tour's Help step falls back to a centred card, and the first-run welcome still appears.
- The phone brand tile (logo only; the bottom navigation is always visible) now shows from 390px instead of 360px. With the brand tile and all four buttons, the title needs 390px.
- Measured with a Playwright scan at every width from 320 to 420px on Dashboard, Machines, Work Orders, Alerts and WO-102: no title breaks inside a word, and no horizontal overflow.

