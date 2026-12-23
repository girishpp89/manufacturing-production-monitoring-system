# Development Progress — ProdMon OS

Phase protocol: see CLAUDE.md §13. Each phase stops for owner approval.

| Phase | Status |
| --- | --- |
| 0. Audit and plan | ✅ Complete (approved 23 Dec 2026) |
| 1. Scaffold and foundation | ✅ Complete (approved; commit `ffc863e`) |
| 2. Design tokens and reusable UI | ✅ Complete, awaiting approval |
| 3–12 | Not started |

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
- Phase 2 isn't committed yet; that waits for the owner.

### Next: Phase 3 (responsive app shell and navigation)

- Sidebar (≥1280), 72px rail (768–1279) and 64px bottom nav (<768), with `aria-current` and alert badges.
- App header with global Plant / Shift / Date / Reset controls (inline on desktop and tablet, Filters sheet on mobile) and a notification indicator.
- Safe-area handling; check the shell at 1440 / 1024 / 768 / 390 / 320.
