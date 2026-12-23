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
| Shape | `rounded-card` 12px, `rounded-btn` 8px, `rounded-badge` 6px, `shadow-card`, `shadow-overlay` | |
| Layout | `w-sidebar` 240, `w-rail` 72, `h-bottom-nav` 64, `w-drawer` 460 | |

- **Focus:** every element gets the same 2px `primary` outline with a 2px offset, through a global `:focus-visible` rule.
- **Motion:** none decorative. `prefers-reduced-motion` disables transitions.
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
| `TextInput`, `SearchInput`, `Select`, `Textarea` | Native props | 44px tall. A native `<select>` is used for keyboard and touch. A critical 2px border shows when `aria-invalid` |
| `Badge` / `StatusBadge` | `tone`, `icon`, `emphasis` soft / solid / `kind` + `value` | StatusBadge always uses the central mapping |
| `Card`, `SectionHeader` | `tone`, `emphasized`, `padding`, `as` / `title`, `description`, `level` 2 / 3, `action` | Use `emphasized` for the one most urgent card (e.g. the M04 fault) |
| `KpiCard`, `KpiGrid` | `label`, `shortLabel`, `value` (pre-formatted), `valueSuffix`, `context`, `icon`, `tone`, `variant` default / tinted | `<dl>` / `<dt>` / `<dd>` semantics; tabular numerals; values wrap. Values use `text-kpi-compact` (24px) below 768px and `text-kpi` (32px) above, as in the mobile frames. `tinted` (Machines and Work Orders summaries): small uppercase label in the tone colour, tinted background for critical/warning |
| `ProgressBar` | `value`, `max`, `label`, `valueText`, `tone`, `size` | `role="progressbar"` with real `aria-valuenow`/`max` and a spoken value text |
| `Table`, `THead`, `TBody`, `TR`, `TH`, `TD` | `caption` (required), `TR tone` | Captioned. Narrow widths use cards, not horizontal scroll |
| `SortHeader` | `sortKey`, `activeKey`, `direction`, `onSort` | A real button inside the `<th>`, with `aria-sort` on the `<th>` |
| `Pagination` | `page`, `pageSize`, `totalItems`, `itemLabel`, `onPageChange` | Range text announced politely. Prev/Next disabled at the ends. Current page marked with `aria-current` |
| `Dialog` | `open`, `onClose`, `title`, `description`, `eyebrow`, `placement` center / side, `footer`, `initialFocusRef`, `returnFocusRef`, `closeOnBackdrop`, `dismissible` | Native `<dialog>.showModal()`: inert background, Escape closes. Focuses the title (or a chosen element) and locks page scroll. On close, focus goes back to the opener (HTML or SVG); if the opener was removed or disabled, to `returnFocusRef`, then to a dialog still open underneath, then to `<main>`, never to `<body>`. **Bottom sheet below 768px**; centred modal or 460px right drawer above |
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
| `PageHeader` | `title`, `shortTitle?` (shown below 768px), `description?`, `showFilters?` (default true), `back?: {href, label}`, `actions?` | Holds the page's single h1, the global filters (inline from 768px, an icon-only Filters sheet button below), the phone account button (Log out) and the alert bell. On phones the filter context is its own full-width row under the title. |
| `PageBody` | `children`, `className?` | Content container with the same max width and gutters as the header. |
| `GlobalFilterBar` / `MobileFilterSheet` | used by `PageHeader` | Native selects with screen-reader-only labels. The sheet stages a draft: Apply commits, close discards. |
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
| `LoginShowcase` | none (server) | Left panel: original SVG floor schematic and stat cards computed from the seed for the default context with the dashboard's selectors (`computeKpis`, `machineStates`). Collapses to a headline band below 1024px. |
| `LoginForm` | none (reads `?next=` on submit) | Username, password with a show/hide toggle (`aria-pressed`), inline errors, a form-level alert for wrong credentials, and the demo-credentials hint with "Fill in demo credentials". |
| `SignedOutNotice` | none (reads `?signedOut=1`) | Polite status after Log out. |
| `LogoutControl` | `trigger`: `"sidebar"` / `"rail"` / `"header"`, `className?` | Three triggers, one `ConfirmationDialog` showing who is signed in. Confirm ends the session; saved demo edits are kept. |
| `SessionGuard` | none (console layout) | Re-checks the cookie on mount and on `pageshow`, so a page restored by Back after Log out goes to sign in. |
