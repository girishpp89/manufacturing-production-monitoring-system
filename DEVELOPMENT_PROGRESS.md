# Development Progress — ProdMon OS

Phase protocol: see CLAUDE.md §13. Each phase stops for owner approval.

| Phase | Status |
| --- | --- |
| 0. Audit and plan | ✅ Complete (approved 23 Dec 2026) |
| 1. Scaffold and foundation | ✅ Complete, awaiting approval |
| 2–12 | Not started |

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

### Next: Phase 2 (design tokens and reusable UI)

Token layer from DESIGN.md (with the contrast fixes), type scale, inline Material Symbols SVG icon set, and these primitives: Button, IconButton, inputs, Select, Badge/StatusBadge, Card, KpiCard, ProgressBar, Table + SortHeader, Pagination, Dialog, Drawer/Sheet, ConfirmationDialog, Toast, Skeleton, EmptyState, NoResults, ErrorState. Includes keyboard, focus and contrast tests.
