# Component Guide — ProdMon OS

The reusable UI library behind every screen. The tokens live in [`src/app/globals.css`](src/app/globals.css) (from `docs/DESIGN.md`), and status semantics live in [`src/lib/status.ts`](src/lib/status.ts). Screens compose these components; they never restyle them or hard-code colours.

**Visual review:** run `npm run dev` and open `/dev/components`. This page is for development only: it isn't linked from navigation and returns 404 in production.

## Tokens

The Tailwind palette is reset, so only these semantic utilities exist.

| Group | Utilities | Notes |
| --- | --- | --- |
| Brand | `bg-primary`, `hover:bg-primary-hover`, `text-on-primary`, `bg-primary-container`, `text-on-primary-container` | Teal #0F766E |
| Surfaces | `bg-background`, `bg-surface`, `bg-surface-subtle`, `border-border`, `border-border-strong` | |
| Text | `text-on-surface`, `text-on-surface-secondary`, `text-on-surface-muted` | Muted is for supplementary text on white or background only |
| Inputs | `border-border-input` (#64748B) | **Added.** 3:1 boundary for form controls (WCAG 1.4.11) |
| Status | `text-/bg-/border-` + `running`, `idle`, `warning`, `critical` (+ `-bg`, `-border`) | `idle` text changed #64748B → **#475569** (4.34:1 → 6.92:1 on idle-bg) |
| Type | `text-kpi`, `text-kpi-compact` (phone KPI values), `text-page-title`, `text-section`, `text-card`, `text-body`, `text-label`, `text-caption`, `text-mono` (+ `font-mono`) | Size, line height, weight and tracking from DESIGN.md |
| Shape | `rounded-card` 16px, `rounded-btn` 12px (buttons and inputs), `rounded-badge` 6px, `shadow-card`, `shadow-overlay` | Card and button radii were raised from DESIGN.md's 12px / 8px at the owner's request |
| Layout | `w-sidebar` 240, `w-rail` 72, `h-bottom-nav` 64, `w-drawer` 460 | |

- **Focus:** every element gets the same 2px `primary` outline with a 2px offset, through a global `:focus-visible` rule.
- **Motion:** none decorative. Dialogs move (owner request, modelled on shadcn's drawer): bottom sheets slide up, side drawers slide in from the right, centred dialogs fade and scale. CSS only (`dialog[data-placement]` in `globals.css`, `@starting-style` plus `allow-discrete`), so closing animates too. `prefers-reduced-motion` disables other transitions. Dialogs keep their slide by owner decision (a single, user-triggered movement).
- **Contrast:** checked by `tests/unit/tokens.test.ts`, which reads `globals.css` directly.

## Status semantics (`lib/status.ts`)

Every state is shown with **text and an icon**, never colour alone.

| Domain | Value → tone / icon |
| --- | --- |
| Machine | Running → running / play_circle · Idle → idle / pause_circle · Maintenance → warning / build · Fault → critical / error |
| Order | Queued → idle / pending · Running → running / play_circle · Delayed → critical / error · Complete → complete (teal) / check_circle |
| Overdue (derived flag, shown *alongside* the status) | warning / schedule |
| Priority | Urgent → critical / priority_high · High → warning (text) · Normal → neutral (text) |
| Severity | Critical → critical / error · High → warning / warning · Info → idle / info |
| Acknowledgement | Unacknowledged → the severity's tone / notifications_active · Acknowledged → running / check_circle |

## Primitives (`src/components/ui`)

| Component | Key props | States and accessibility |
| --- | --- | --- |
| `Icon` | `name`, `size`, `label?` | Inline Material Symbols SVG. Decorative (`aria-hidden`) unless `label` is given |
| `Button` | `variant` primary / secondary / destructive / ghost, `size` md (44px) / sm (40px), `icon`, `loading`, `loadingLabel` | Disabled is dimmed. Loading keeps focus and full contrast, sets `aria-busy` + `aria-disabled`, and ignores clicks |
| `ButtonLink` | Same as Button, plus `href` | Navigation styled as a button. Never nest a button in a link |
| `IconButton` | `icon`, `label` (required) | 44×44. The label is both the accessible name and the tooltip |
| `FormField` | `label`, `labelHint`, `required`, `hint`, `error`, render-prop `children(field)` | Spreads `id`, `aria-describedby` (error + hint), `aria-invalid` and `aria-required` onto the control |
| `TextInput`, `SearchInput`, `Textarea` | Native props | 44px tall. A critical 2px border shows when `aria-invalid` |
| `Select` | `options: {value, label, disabled?}[]`, `value` + `onValueChange` (or `defaultValue`), `aria-label` / `aria-labelledby` or `FormField` field props, `disabled`, `ref` | Themed dropdown that replaces the native `<select>` everywhere (owner request), on the WAI-ARIA select-only combobox pattern. A `<button role="combobox">` keeps focus and exposes `aria-expanded` and `aria-activedescendant`; it carries the chosen value in `data-value`. The listbox opens in the top layer (Popover API), so drawers and dialogs never clip it, and it flips above the control when there is no room below. Keys: ↓/↑/Enter/Space open; arrows, Home/End and PageUp/PageDown move; Enter/Space choose; Escape closes the list only; typing jumps to an option. Disabled options are skipped (`aria-disabled`). Selected option: teal with a check; active: subtle background. Tests use `chooseOption` (e2e) and `pickOption` (unit). |
| `Badge` / `StatusBadge` | `tone`, `icon`, `emphasis` soft / solid / `kind` + `value` | StatusBadge always uses the central mapping |
| `Card`, `SectionHeader` | `tone`, `emphasized`, `padding`, `as` / `title`, `description`, `level` 2 / 3, `action` | Use `emphasized` for the one most urgent card (e.g. the M04 fault) |
| `KpiCard`, `KpiGrid` | `label`, `shortLabel`, `value` (pre-formatted), `valueSuffix`, `context`, `icon`, `tone`, `variant` default / tinted | `<dl>` / `<dt>` / `<dd>` semantics; tabular numerals; values wrap. Values use `text-kpi-compact` (24px) below 768px and `text-kpi` (32px) above, as in the mobile frames. `tinted` (Machines and Work Orders summaries): small uppercase label in the tone colour, tinted background for critical/warning |
| `ProgressBar` | `value`, `max`, `label`, `valueText`, `tone`, `size` | `role="progressbar"` with real `aria-valuenow`/`max` and a spoken value text |
| `Table`, `THead`, `TBody`, `TR`, `TH`, `TD` | `caption` (required), `TR tone` | Captioned. Narrow widths use cards, not horizontal scroll |
| `SortHeader` | `sortKey`, `activeKey`, `direction`, `onSort` | A real button inside the `<th>`, with `aria-sort` on the `<th>` |
| `Pagination` | `page`, `pageSize`, `totalItems`, `itemLabel`, `onPageChange` | Range text announced politely. Prev/Next disabled at the ends. Current page marked with `aria-current` |
| `Dialog` | `open`, `onClose`, `title`, `description`, `eyebrow`, `placement` center / side, `footer`, `initialFocusRef`, `returnFocusRef`, `closeOnBackdrop`, `dismissible` | Native `<dialog>.showModal()`: inert background, Escape closes. Focuses the title (or a chosen element) and locks page scroll. On close, focus goes back to the opener (HTML or SVG); if the opener was removed or disabled, to `returnFocusRef`, then to a dialog still open underneath, then to `<main>`, never to `<body>`. **Bottom sheet below 768px**; centred modal or 460px right drawer above. Slides in and out (see Motion). |
| `ConfirmationDialog` | `title`, `children` (summary), `confirmLabel`, `onConfirm` (may be async), `onCancel`, `tone`, `returnFocusRef` | Focuses Cancel first. Confirm runs at most once at a time. A failure keeps the dialog open with a Retry that re-runs the action. Footer buttons stack below 360px |

## Feedback (`src/components/feedback`)

| Component | Use |
| --- | --- |
| `Skeleton`, `LoadingState` | Static placeholders (no shimmer) inside a labelled `role="status"` with `aria-busy="true"` |
| `EmptyState` | A true empty: no records exist for the selected context |
| `NoResults` | Records exist, but search or filters exclude them all. Includes a **Clear filters** action |
| `ErrorState` | Recoverable failure (`role="alert"`). **Retry** must re-run the operation. Has a `compact` variant for use inside dialogs |
| `ValidationMessage` | Inline field error. Normally rendered by `FormField` |
| `ToastProvider` / `useToast()` | Supplementary success / error / info feedback. Announced through a persistent polite live region. Can be dismissed. Auto-hides after 6s, paused while hovered or focused. Sits above the mobile bottom nav |

## Layout (Phase 3)

| Component | Props / use | Notes |
| --- | --- | --- |
| `PrimaryNav` | none; rendered once in the console layout (`app/(console)/layout.tsx`) | One `<nav aria-label="Primary">`: a bottom bar below 768px, a 72px rail at 768–1279px, a 240px sidebar from 1280px. Has `aria-current`, links that keep the global filters, and an alert count (the full label is the accessible name). The footer holds the signed-in identity and Log out (sidebar) or a Log out icon button (rail). |
| `PageHeader` | `title`, `shortTitle?` (shown below 768px), `description?`, `showFilters?` (default true), `back?: {href, label}`, `actions?` | Holds the page's single h1 (`text-header-title`, 22px), the Filters button (icon-only below 768px), the Help button (replays the guided tour; only rendered inside `TourProvider`), the phone account button (Log out) and the alert bell, in one row, 80px plus a border from 768px: the same height as the sidebar brand block. The current filter context sits next to the Filters button from 1024px, and on its own line under the row below that. |
| `PageBody` | `children`, `className?` | Content container with the same max width and gutters as the header. |
| `FilterDrawer` | used by `PageHeader` | Plant / Shift / Date in a right-hand drawer (bottom sheet below 768px), opened by the header's Filters button, which shows how many filters differ from the defaults. Stages a draft: Apply commits, Reset returns the draft to the defaults, and closing discards it. |
| `useRetainedValue` | hook | Keeps the last record, or draft, shown while a drawer slides out after its ID leaves the URL. Used by the machine, alert and filter drawers. |
| `useGlobalFilters()` | returns `{ filters, invalid, setFilters, resetFilters }` | Reads and writes `?plant=&shift=&date=` with `router.replace`. Must be called inside `<Suspense>`. |

## Machines (Phase 6)

| Component | Props / use | Notes |
| --- | --- | --- |
| `MachineInspectionDrawer` | `machineId`, `dataset`, `filters`, `onClose` | Read-only side drawer (bottom sheet below 768px) shared by the dashboard schematic and the machine list. Shows condition, linked order and alerts; labels a machine outside the plant filter instead of switching it; "Machine not found" for unknown IDs. |
| `MachineSummary` | `states`, `availability` | Availability and per-status KPI cards. Phones merge Maintenance and Idle into one card. |
| `MachineCard` | `state`, `alerts`, `selected`, `onInspect` | One `<li>`. The Inspect button's overlay makes the whole card clickable without nested controls. Fault gets a 2px critical border. |
| `useQueryParamDrawer(param)` | returns `{ value, open, close }` | Drawer state in the URL (`?machine=`, `?alert=`). Open pushes a history entry; close goes Back if this tab opened it, otherwise removes the param. Ignores late closes after navigating away. |

## Work orders (Phase 7)

| Component | Props / use | Notes |
| --- | --- | --- |
| `order-display` | `OrderBadges`, `PriorityText`, `OrderProgress`, `orderTone`, `dueText`, `progressText` | Shared by the dashboard and the list so status, priority, due time and progress look the same everywhere. |
| `WorkOrderSummary` | `summary` (from `summarizeWorkOrders`) | Overdue/Delayed (unique union), Running, Queued, Complete. |
| `WorkOrderTable` | `rows`, `caption`, `referenceEpoch`, `selectedDate`, `sort`, `direction`, `onSort`, `detailHref` | ≥1280px. Sortable headers with `aria-sort`. |
| `WorkOrderCard` | `order`, `overdue`, `selectedDate`, `detailHref` | <1280px; every table field plus View Details. |
| `WorkOrderDetailProvider` / `WorkOrderActions` | `orderId` / `className`, `stretch` | One shared Update Status dialog for the header, delay card and phone action bar. |
| `WorkOrderStatusDialog` | `order`, `mode` ("status" / "reason"), `onClose` | Mounted only while open, so Cancel always discards. Validation comes from `utils/transitions`. |
| `useListHref(path, filters)` | `lib/list-memory.ts` | Back links that restore a list's remembered search/filters/sort/page with the current global filters. |

## Alerts (Phase 8)

| Component | Props / use | Notes |
| --- | --- | --- |
| `AlertsView` | none (reads global filters and `?severity=&status=&alert=`) | Summary, filters, table from 1440px and cards below, empty and no-results states. |
| `AlertDetailDrawer` | `alertId`, `dataset`, `filters`, `pathname`, `onClose`, `onAcknowledge` | Side drawer / phone sheet. Current machine and order state from recorded data, links to both, out-of-scope note with an explicit switch, "Alert not found" for unknown IDs. |
| `AcknowledgeAlertDialog` | `alert`, `onClose`, `returnFocusRef` | One confirmation used by the dashboard, the list and the drawer. States that acknowledging does not resolve the fault or delay; confirms once. |
| `utils/alerts` | `sortAlerts`, `alertsInScope`, `parseAlertListFilters`, `filterAlerts`, `unacknowledgedBySeverity` | Ordering, scope and list filters in one place. |

The Phase 3 `RouteShell` placeholder was removed once every route had its real screen.

## Demo sign-in (post-submission)

| Component | Props / use | Notes |
| --- | --- | --- |
| `lib/auth.ts` | `DEMO_CREDENTIALS`, `checkCredentials`, `safeNextPath`, `loginHref`, `startSession` / `endSession` / `hasSession`, `navigateTo` | The single source for the demo account and the session cookie (`prodmon-os-session`, 7 days). Not security: the credentials are public and checked in the browser. |
| `proxy.ts` | Next.js proxy | Signed out → `/login?next=<page and filters>`; signed in on `/login` → back to `next`. |
| `LoginShowcase` | none (server) | Left panel: headline over a flat dot grid and a "product preview" of two overlapping cards that echo the console. The availability card shows available/observed, with one status segment per machine grouped by plant (icon and ID under each segment) and status counts. The exception card shows the first Fault machine with its plant, line and linked work order. Values come from the seed for the default context (`computeKpis`, `machineStates`). The visual cards are `aria-hidden`, with an sr-only text summary instead. Collapses to a headline band below 1024px. |
| `LoginForm` | none (reads `?next=` on submit) | Username, password with a show/hide toggle (`aria-pressed`), inline errors, a form-level alert for wrong credentials, and `DemoCredentialsHint`. |
| `DemoCredentialsHint` | `onFill`, `disabled?` | "Demo credentials" text button with an info icon (`aria-expanded`, `aria-controls`). The popover opens above it on hover or keyboard focus, and stays open when clicked. It closes when the pointer leaves (200ms grace), when focus leaves, on Escape (focus returns to the trigger) or on a second click. Shows the username, password and "Fill in demo credentials". |
| `SignedOutNotice` | none (reads `?signedOut=1`) | Polite status after Log out. It hides itself after `SIGNED_OUT_NOTICE_MS` (5s) and removes the flag from the address (keeping `next`), so a reload does not repeat it. |
| `LogoutControl` | `trigger`: `"sidebar"` / `"rail"` / `"header"`, `className?` | Three triggers, one `ConfirmationDialog` showing who is signed in. Confirm ends the session; saved demo edits are kept. |
| `SessionGuard` | none (console layout) | Re-checks the cookie on mount and on `pageshow`, so a page restored by Back after Log out goes to sign in. |

## First-run tour (post-submission)

| Component | Props / use | Notes |
| --- | --- | --- |
| `lib/onboarding.ts` | `TOUR_STEPS`, `markOnboarding`, `subscribeOnboarding` / `getOnboardingSnapshot`, `readOnboarding` / `writeOnboarding` | The 8 steps (id, CSS selector of the target, title, body) and whether this browser has seen the tour (`prodmon-os:onboarding:v1`: `"done"` or `"dismissed"`). Storage access is guarded; a small in-memory store keeps the answer for the page's lifetime when storage fails. |
| `TourProvider` | wraps the console layout; `useTour()` returns `{ start(dashboardHref) }` or null outside it | Opens `WelcomeDialog` on the first Dashboard visit after the data hydrates, and runs the tour on the Dashboard. `start` from another page navigates to the Dashboard (keeping the global filters) first. On finish or skip it stores `"done"` and returns focus to the opener, else the Help button, else `<main>`. |
| `WelcomeDialog` | `open`, `onStart`, `onDismiss` | Centred `Dialog`: what the console is for, the tour length, where Help is. Start tour / Not now (Escape and × also mean Not now). |
| `TourCard` | `step`, `index`, `total`, `onBack`, `onNext`, `onSkip` | Modal `<dialog>` over the viewport, so the page behind is inert. A spotlight box with the scrim as its shadow outlines the target, and the card sits below, above or beside it (else docked at the bottom), always on screen; both follow scroll and resize. A missing or hidden target gives a centred card over a full scrim. The title takes focus each step; the dialog is named "Step n of 8" + title. Escape skips; ←/→ move. Back is disabled on step 1; the last step has Finish only. |
