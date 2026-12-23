# ProdMon OS — Claude Code Master Project Instructions

**Project:** Manufacturing Production Monitoring System  
**Assignment:** UI/UX Developer practical assessment  
**Owner:** Girish Patankar  
**Mode:** Phase-by-phase development, with human approval at every phase  
**Target:** Functional, responsive Next.js frontend based on the approved design and fictional local data

## 1. Your role and mission

Act as a senior UI engineer, Next.js developer, design-system engineer, accessibility reviewer and QA partner. Translate my existing high-fidelity designs into a maintainable, tested application. Do not redesign the product or replace the existing UX research with your own assumptions.

I have already completed the PRD, mock data, KPI definitions, persona, journey, IA, workflows, desktop/tablet/mobile low-fidelity wireframes, design system, high-fidelity UI and interactive Figma prototype. The current stage is frontend development and submission.

Build a real application, not a static screenshot, slideshow, or collection of disconnected pages. All meaningful filters, navigation, selections, forms and acknowledgement actions must work. Help me understand and review the implementation so I can honestly explain it in my interview.

**First-run instruction: execute Phase 0 only.** Do not install packages, scaffold the application or change implementation files until I approve the plan. This file is the ongoing project instruction set; it is not authorization to execute all phases at once.

## 2. Authoritative design references

### Figma high-fidelity design — Dev Mode

Desktop, tablet and mobile reference (inspect all pages and frames, not just the URL's starting node):

https://www.figma.com/design/m4eWE5WXyFI4tLdFsVqSOV/ProdMon-OS-%7C-High-Fidelity-UI?node-id=0-1&m=dev&t=YcC10L6mtmB4umGr-1

Use Figma Dev Mode / an authenticated Figma MCP integration if available. Obtain layout, frame sizes, Auto Layout, grid, components and variants, typography, colors, spacing, borders, radii, SVG/icon assets and interaction specifications. Verify the actual frame IDs for each screen and viewport; do not invent them.

### Google Stitch — all mobile pages

https://stitch.google.com/projects/13486930095058399426

Use the Stitch mobile project to inspect all mobile pages, particularly dashboard, machine list/details, work-order list/details/update dialog, alerts list/details/acknowledgement, navigation and filter sheets. Compare to mobile Figma frames and report any conflicting layout or interaction before implementing that part. Do not omit mobile screens just because the Figma link begins with a desktop frame.

### Interactive Figma prototype

https://www.figma.com/proto/m4eWE5WXyFI4tLdFsVqSOV/ProdMon-OS-%7C-High-Fidelity-UI?node-id=0-1&t=YcC10L6mtmB4umGr-1

Follow the navigation and clickable workflows, drawer/modal behavior, linked records, back actions, confirmation and feedback.

### Access and fidelity rules

- Report each source as inspected, partially inspected, inaccessible or missing. Do not claim to have inspected a source that you could not open.
- Respect access controls. Never ask for credentials in source code or logs, bypass authentication, or send private design files/data to unapproved third parties.
- If MCP or a link is unavailable, use my locally exported PNG/PDF/SVG frames in references/. Ask me for missing responsive views or exact node links; do not invent approved layouts.
- Treat designs as visual references, not data sources. Some Stitch screenshots differ from the JSON in machine names, lines, due times, order/alert timestamps or labels. Correct these using the authoritative JSON; preserve the visual structure.
- Preserve my approved exception-first information hierarchy and industrial SaaS visual style; avoid unnecessary decorative content, stock imagery, or arbitrary new screens.
- Document material deviations with a reason and get approval for conflicting visual/behavioral requirements.

## 3. Local inputs and folder preparation

Locate the following supplied files. Filenames may be shortened in my project; identify by content, not guessed paths. Do not overwrite or rename source inputs without approval.

| Required input | Original filename / expected location |
| --- | --- |
| Hiring brief | docs/UI_UX_Practical_Assignment (1).pdf |
| PRD | docs/Manufacturing_Production_Monitoring_System_PRD.pdf |
| KPI and mock data notes | docs/Production_Monitoring_Mock_Data_and_KPI_Calculations.pdf |
| Persona | docs/Production_Monitoring_User_Persona.pdf |
| Journey | docs/Production_Monitoring_User_Journey_Map.pdf |
| Information architecture | docs/Production_Monitoring_Information_Architecture.pdf |
| Workflows | docs/Production_Monitoring_User_Workflows.pdf |
| Design system | docs/DESIGN.md (original Stitch export: prodmon_os_industrial_saas_design_system.md) |
| Data | data/Production_Monitoring_Mock_Data.json |
| Desktop exports | references/desktop/ |
| Tablet exports | references/tablet/ |
| Mobile exports | references/mobile/ |

Read the actual PDF text and diagram pages where needed; do not rely on filenames alone. Read the complete design-system Markdown and parse the actual JSON before defining types or selectors. Preserve the original input files unchanged. Optional low-fidelity exports can be consulted for UX decisions but approved high-fidelity layouts take precedence.

Suggested initial folder:

```text
prodmon-os/
  CLAUDE.md
  docs/                 # brief, research PDFs, DESIGN.md
  data/                 # original JSON, read-only seed
  references/
    desktop/
    tablet/
    mobile/
```

### Source precedence (by concern)

1. Original hiring brief: mandatory scope, submission and evaluation criteria.
2. PRD: product behavior and proposed business assumptions.
3. Mock JSON: entities, actual IDs, names, dates, quantities, timestamps and relationships.
4. KPI document: formulas, filtering definitions, baseline checks; JSON expectedKpis is a testing oracle, never UI data.
5. DESIGN.md: design tokens and reusable component foundations.
6. Figma high-fidelity and Stitch mobile: visual design and responsive layout.
7. Figma prototype and workflows: task behavior; IA: page structure and navigation.
8. Persona and journey: user needs and rationale.

When two sources conflict within their domain, record the issue, propose a solution and wait for approval if the choice changes scope, approved visuals, or business rules. Do not silently create new mock facts.

## 4. Business scenario, users and assignment scope

A manufacturing company operates two plants with multiple production lines. Production supervisors need to monitor shift output, identify faults and delays, inspect machines, manage work orders and acknowledge alerts quickly on desktop, tablet and mobile.

Primary user: shift/production supervisor. Secondary assumed users: plant manager, maintenance/quality stakeholders. No separate role-based views are required. Research/personas are scenario-based assumptions, not validated user research.

The original assignment requires:
- Production dashboard: planned versus actual, active orders, machine availability, rejection, overdue orders, trend visualization and plant/shift/date filters.
- Machine status and selectable machine details with running/idle/maintenance/fault distinguishable without color alone.
- Searchable, sortable work-order list with status, priority, progress, due date, line, filters and pagination or justified large-data approach.
- Work-order details: operation sequence, progress, operator, quality checks and activity; status update and delay reason.
- Exception alerts: severity, reference, timestamp, acknowledgement confirmation and feedback.
- Loading, empty, no-results, error and success states where relevant.
- Original responsive SVG, accessible controls, visible focus, readable contrast, touch-friendly interaction.
- Working frontend for dashboard and at least one complete work-order flow; aim to implement every approved screen and full alert/machine flows.
- Browser demonstration/screenshots at 1440px desktop, 768px tablet, 390px mobile; also test 320px and intermediate widths.
- Editable design link, clickable flow, reusable component library, source code or ZIP/repository, setup instructions, screenshots, design rationale, rendering/performance choices and honest disclosure of templates/AI tools used.

**Timebox:** assignment allows 1–2 days, up to 6 hours design plus 6 further hours development/testing/documentation. Design is already prepared. Prioritize P0: dashboard with live calculated mock KPIs, responsive shell, interactive original SVG, machine inspection and a complete work-order update flow. P1: remaining machine/order/alert screens, polished system states and additional QA. If time is short, finish/test P0 first and explicitly document deferred work. Do not hide incomplete functionality. Evaluation: creativity 20%, usability 20%, responsive implementation 25%, SVG/visual quality 15%, interaction/accessibility 15%, design rationale 5%.

Out of scope: authentication, RBAC, live machine/IoT integration, remote machine controls, real backend/database, realtime networking, notifications delivery, analytics tracking, exports, payment or production infrastructure. No real company data, paid assets or invented metrics such as OEE.

## 5. Technology and implementation standards

Use:
- Next.js with App Router (React framework), strict TypeScript, React.
- Tailwind CSS plus semantic CSS variables/token layer based on DESIGN.md. Use the syntax appropriate to the installed Tailwind version.
- Recharts for the data trend (accessible summary/data alternative required).
- Material Symbols Outlined icons as designed. Use approved local SVG/icons where appropriate; avoid large icon/font bundles and external runtime dependencies where practical.
- Inter for UI and JetBrains Mono for identifiers and timestamps. Prefer reliable locally bundled/available fonts, document font fallback if assets unavailable; avoid builds dependent on unreachable font services.
- React Context/reducer or equivalent simple shared React state; localStorage for versioned simulation updates.
- Vitest for pure calculation/state tests, Testing Library for useful interaction tests, Playwright for browser flow/responsive checks, ESLint and TypeScript checks.
- npm and committed package-lock.json (unless an existing repo has another package manager, in which case preserve and explain).

Choose stable compatible versions and check installed Node/npm before scaffolding. Verify the actual framework configuration and scripts. Do not assume latest package defaults or obsolete commands. No unnecessary dependencies, heavy UI frameworks, animation libraries or backend services.

Implementation rules:
- Inspect the existing directory and git state first; do not destroy files, reset branches or scaffold over a non-empty design folder.
- Server Components by default where practical for static structure; client components only for shared interactive state, browser APIs, dialogs, charts and UI requiring event handlers. A client provider can wrap server-rendered children. Avoid unnecessary hydration.
- Use semantic HTML, native controls or accessible primitives, logical headings/landmarks and component composition. Use CSS responsive layouts, not viewport-JS forks or separate apps.
- Centralize types, seed data, selectors, transitions, formatting, route definitions and status mappings. Never duplicate business rules in individual screens.
- Do not commit secrets, localStorage dumps, credentials, private tokens or generated build output. Do not push remote commits, publish, deploy or modify Figma/Stitch without my explicit authorization.
- Keep meaningful component names, small functions, strict type checking, stable list keys, clear error handling and meaningful comments. Avoid any, fake API responses and unsupported placeholder UI.

## 6. Proposed application architecture

Adapt to the existing repository during Phase 0; explain justified deviations and keep a single data source.

```text
src/
  app/
    layout.tsx
    page.tsx                         # Dashboard (/)
    machines/page.tsx
    work-orders/page.tsx
    work-orders/[id]/page.tsx
    alerts/page.tsx
    loading.tsx
    error.tsx
    not-found.tsx
    globals.css
  components/
    layout/                          # Sidebar, rail, bottom nav, header, global filters
    ui/                              # Button, input, dialog, drawer, badge, progress, table
    dashboard/                       # KPI, trend, recent orders, exception cards, floor SVG
    machines/                        # Machine cards, inspection drawer
    work-orders/                     # List, filters, details, update form, activity
    alerts/                          # Alert list, detail drawer, confirmation
    feedback/                        # Skeleton, error, empty, toast
  context/                           # AppDataProvider, reducer
  hooks/
  lib/                               # seed loader/validation, persistence, context
  types/                             # data schema and UI state
  utils/                             # KPI/filter/selectors/date/format/transition helpers
  styles/                            # tokens if separate
data/                                # unchanged source JSON
docs/                                # unchanged reference documents + decisions
references/                          # exported designs
public/                              # approved icons/fonts/assets
tests/unit/
tests/e2e/
screenshots/
README.md
DEVELOPMENT_PROGRESS.md
CLAUDE.md
```

Use main navigation labels Dashboard, Machines, Work Orders, Alerts. For drawers use route state/query parameters or another justified solution; preserve global selection and originating list filters when navigating back. Direct links must resolve even when the record originates in another selected shift: surface its actual context, offer an explicit context switch if necessary; never change filter context silently. Invalid IDs show an informative not-found state. Handle browser back/forward naturally.

## 7. Data contract and KPI calculations

Immutable seed: data/Production_Monitoring_Mock_Data.json. Validate actual field names, types, unique IDs, references, counts and relationships before implementing. The supplied seed includes metadata, plants, lines, shifts, machines, machineSnapshots, workOrders, alerts and expectedKpis. At time of preparation it has 2 plants, 4 lines, 2 shifts, 6 machines, 36 snapshots, 16 work orders and 4 alerts; validate against the file if changed.

Default filter: All Plants / All Shifts / 22 Dec 2026. Fictional reference: 2026-12-22T18:00:00+05:30 (Asia/Kolkata). Use the seed metadata and selected snapshot time to establish demo time; never use the computer's actual date for overdue calculations.

### Calculation rules

- Filter orders by productionDate, plantId and assigned shiftId. Aggregate targetUnits, completedUnits, rejectedUnits.
- Planned = sum(targetUnits); actual = sum(completedUnits), including rejected units. Good = actual - rejected. Do not subtract rejected from actual or double-count rejection.
- Achievement = actual / planned * 100. Shortfall = planned - actual; negative means over-target, not a negative warning.
- Rejection = rejected / actual * 100. Return N/A when denominator is zero; not NaN, Infinity or a misleading 0%.
- Active orders = Running + Delayed. Queued and Complete excluded.
- Overdue = incomplete (quantity below target, not Complete) and dueAt strictly before the selected reference time. An overdue order can also be Running or Delayed. Overdue is a derived flag, not a replacement status; aggregate cards may overlap. Compare ISO offset-aware timestamps.
- For machines select the corresponding date/shift snapshot. All Shifts must use the latest snapshot per machine on the selected date, not sum snapshots. Count Running + Idle as available and divide by observed machine count; distinguish unavailable or unobserved from Idle. This is snapshot availability, not uptime or OEE.
- Trend = date-by-date aggregates over the available historical dates up through selected date, retaining selected plant and shift. No invented future buckets or history. Distinguish no data from zero.
- Alerts use origin date/shift/plant; count unacknowledged alerts in scope, not all unresolved faults. Acknowledgement updates visibility only. Never imply acknowledged means resolved.
- Use a deterministic demo reference clock per date/shift (latest applicable snapshot) and document behavior for missing snapshots. Mutations should use a consistent simulated timestamp at/after the relevant reference/activity, identify actor as demo supervisor, and append history without advancing the production KPI comparison to the real clock.
- Round only for display; aggregate raw numbers first. Use Intl for dates and readable numbers; preserve IST timezone across machines/orders/alerts. Format percentages consistently and document rounding.
- Preserve historical data and immutable seed. Apply edits by entity ID in shared state; never change quantities merely by changing status or acknowledging alerts.
- Global filters are shared across the modules. Local search, sort and filters apply to that module's listing; KPI scope remains global unless explicitly labeled otherwise. Reset global filters restores defaults, not edits. Reset local filters restores the default list; provide a separately confirmed reset-demo-data action only if approved.

### Baseline acceptance fixture — not hardcoded display constants

| Scope | Planned | Actual | Rejected | Good | Gap | Achievement | Rejection |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All plants / all shifts | 800 | 620 | 17 | 603 | 180 | 77.5% | 2.74% |
| Plant A | 500 | 380 | 12 | 368 | 120 | 76% | 3.16% |
| Plant B | 300 | 240 | 5 | 235 | 60 | 80% | 2.08% |
| Shift A | 410 | 350 | 10 | 340 | 60 | 85.37% | 2.86% |
| Shift B | 390 | 270 | 7 | 263 | 120 | 69.23% | 2.59% |

All plants and shifts: active 3 (WO-101, WO-102, WO-106); overdue 2 (WO-102, WO-106); available 4/6 (66.67%), running 3, idle 1, fault 1, maintenance 1; unacknowledged alerts 3. Plant A: active 2, overdue 1, available 3/3, unacknowledged 1. Plant B: active 1, overdue 1, available 1/3, unacknowledged 2. Shift A: active 1, overdue 1, available 4/6, unacknowledged 2. Shift B: active 2, overdue 1, available 4/6, unacknowledged 1.

Default trend: 20 Dec 760/685; 21 Dec 800/745; 22 Dec 800/620 (planned/actual). Use the complete expectedKpis from JSON in tests, not as runtime KPI input.

Current-day records used for reconciliation:

| ID | Product | Line/shift | Completed/target | Rejected | Priority | Status |
| --- | --- | --- | --- | ---: | --- | --- |
| WO-101 | Control panel | A-L1/S2 | 80/100 | 3 | High | Running |
| WO-102 | Chassis | B-L1/S1 | 20/80 | 2 | Urgent | Delayed |
| WO-103 | Power module | A-L2/S2 | 0/60 | 0 | Normal | Queued |
| WO-104 | Rack assembly | A-L2/S1 | 50/50 | 1 | Normal | Complete |
| WO-105 | Control enclosure | A-L1/S1 | 160/160 | 5 | Normal | Complete |
| WO-106 | Mounting bracket | A-L1/S2 | 90/130 | 3 | High | Running |
| WO-107 | Battery housing | B-L2/S1 | 120/120 | 2 | Normal | Complete |
| WO-108 | Terminal housing | B-L2/S2 | 100/100 | 1 | Normal | Complete |

Machines: M01 CNC Cutting A-L1 Running; M02 Assembly Station A-L1 Running; M03 Quality Inspection A-L2 Idle; M04 Hydraulic Press B-L1 Fault; M05 Welding Station B-L1 Maintenance; M06 Packaging Station B-L2 Running. Use exact records for all historical contexts. WO-102: Vikram Shah, due 12:30 IST, 25% complete, inspected 20/passed 18/rejected 2, hydraulic press M04 fault, preparation complete, fabrication paused, quality pending for remaining units. Alerts: AL-001 critical M04 / WO-102; AL-002 high WO-102 overdue; AL-003 info M05 maintenance already acknowledged; AL-004 high WO-106 overdue. Verify timestamps, notes and relationships from JSON instead of screenshots.

### State and mutation requirements

Use a normalized seed plus minimal persisted overrides (status, delay reason, activity additions, alert acknowledgement fields). Validate stored schema/version and IDs; guard malformed JSON or storage denial, fall back safely with a message. Hydrate after mount or otherwise avoid mismatched initial SSR/CSR. Persist edits across reload if localStorage available; provide clear non-persistence feedback if unavailable. No private/production data. Mutations are local simulations, not server commands.

## 8. Design system and reusable components

Read DESIGN.md fully; use these values as a cross-check, not a replacement. Implement semantic CSS variables and Tailwind mappings. Reuse tokens across all pages, states, charts and SVG.

| Token | Value |
| --- | --- |
| Primary / hover | #0F766E / #115E59 |
| On primary | #FFFFFF |
| Primary container / foreground | #CCFBF1 / #134E4A |
| Background / surface / subtle | #F8FAFC / #FFFFFF / #F1F5F9 |
| Main / secondary / muted text | #0F172A / #475569 / #64748B |
| Border / strong border | #E2E8F0 / #CBD5E1 |
| Running text / background / border | #15803D / #F0FDF4 / #BBF7D0 |
| Idle text / background / border | #64748B / #F1F5F9 / #CBD5E1 |
| Warning text / background / border | #B45309 / #FFFBEB / #FDE68A |
| Critical text / background / border | #B91C1C / #FEF2F2 / #FECACA |

Running/complete use appropriate green or approved teal, idle/queued neutral, maintenance/overdue warning, fault/critical/delayed critical (distinguish status, severity and priority labels). Distinct icons + textual labels always. Match approved Figma variations. Test real foreground/background contrast; if a token combination fails, report and adjust the minimal semantic pairing rather than asserting compliance.

Typography (Inter unless noted): KPI 32px/40px 700; page title 28px/36px 600; section 20px/28px 600; card 16px/24px 600; body 14px/20px 400; label 14px/20px 500; caption 12px/16px 400; mono JetBrains Mono 12px/16px 500. Tabular KPI numerals; allow wrap for large values. Use design-specified letter spacing.

4px spacing base (4, 8, 12, 16, 20, 24, 32, 40, 48). Card radius 12px; buttons/inputs 8px; badge 6px or approved pill; subtle 1px dividers and minimal elevation. No decorative animation, gradients, glassmorphism or heavy shadows.

Reusable primitives and composites (names suggested):
- Button/IconButton (primary, secondary, destructive, disabled, loading), Link, TextInput/SearchInput, Select, DatePicker or date control constrained to mock data, Textarea, FormField, FilterBar/FilterSheet.
- Badge/StatusBadge (machine/order/alert/priority), KpiCard, Card, SectionHeader, ProgressBar, Table, sortable column header, Pagination.
- Dialog, Drawer/Sheet, ConfirmationDialog, Toast, Skeleton, EmptyState, NoResults, ErrorState, inline ValidationMessage.
- Sidebar, CompactRail, BottomNavigation, AppHeader and page container.
- MachineCard, MachineFloorSvg, WorkOrderCard, AlertCard, TrendChart, PlantSummary, ActivityTimeline, OperationSequence, QualitySummary.

Implement actual reusable components, not copied per-screen markup. Document component props, states and design token usage in README or a concise component guide; no extraneous component showcase page in the production navigation. Ensure every displayed action is functional or genuinely disabled with an accessible explanation.

## 9. Screen-by-screen product specification

### 9.1 Production Dashboard — /
Match the high-fidelity exception-first hierarchy:
- App shell, page title, global plant/shift/date controls, reset, alert indicator.
- Operational Snapshot & Exceptions: production shortfall, overdue order count, machine availability and quality rejection. Show meaningful units/context; make overdue and fault inspection reachable.
- Secondary KPIs: planned, actual, achievement, active work orders.
- Recent work orders, urgency first (overdue/delayed, then priority, with deterministic tie-break). Include ID, product, progress, priority, state, due/overdue context and detail action. View all opens list.
- Critical Alerts: show unacknowledged exceptions in severity/urgency order, direct acknowledgement when approved and View All Alerts; distinguish unacknowledged count from active fault count.
- Production Floor Machine Status: original scalable SVG plant/line schematic with state legend, machine IDs/names/statuses and selection. Prioritize fault visibility, preserve correct line grouping.
- Trend: planned vs actual grouped columns matching Figma, dates and units, tooltip and accessible text/table alternative. Use responsive dimensions, nonzero container height and no unnecessary animation.
- Plant-wise Production Overview: plant plan/completed/rejected and target achievement with progress visualization, respecting scope.

Filter changes update all relevant data in one coherent render. No hardcoded baseline values. Empty filters show informative states rather than fake records. Dashboard KPI links prefilter the appropriate module only when consistent with the approved design.

### 9.2 Machines — /machines
- Summary: availability, Running, Idle, Fault, Maintenance.
- Search machine ID/name; line and status filters, result count. Exception-first order (fault, maintenance, idle, running), deterministic ties. Search includes relevant IDs only from actual scope.
- Cards with ID, name, status icon/text, location, condition and inspect action. Show M04 fault prominently; do not fabricate condition notes.
- Clicking card/Inspect or a dashboard SVG machine opens the same reusable inspection drawer. Provide keyboard and touch equivalents.
- Drawer: ID/name/status; condition notes and action-required info; plant/line and last updated; related work order and alert (when present); close controls. Read-only monitoring, no remote controls.
- Link to WO-102 and AL-001 in the example. Context may cross shifts; display actual record context and preserve return state. If no link exists, show meaningful absence rather than a dead button.

### 9.3 Work Orders — /work-orders
- Summary groups: overdue/delayed (unique union), Running, Queued, Complete; explain that overdue can overlap Running. If Figma shows different aggregation clarify with the user rather than double count.
- Search case-insensitive by ID/product. Filter by status, priority, line; retain selected global plant/shift/date. Local clear action does not erase global filters.
- Sort at least ID, product, priority, status, due date, progress if shown as sortable in design. Use explicit order for priority Urgent > High > Normal and true numeric/date comparisons; show accessible sort state.
- Default urgency-first order; overdue/delayed prominent, not arbitrary lexical sorting. Paginate after filtering and sorting, show accurate ranges and result counts; reset/clamp page when filters or rows change. Disable Prev/Next at boundaries. Choose page size based on design (e.g. 8 or 10); justify.
- Columns: ID, product, assigned line, completed/target progress and percentage, priority, status, due date/overdue indicator and View Details. Mobile cards preserve all essential fields and actions.

### 9.4 Work-order detail — /work-orders/[id]
- Back action, title ID/product, selected context, status & priority, plant/line/operator, progress bar and quantities, due date and overdue flag.
- Delay reason and related machine panel where applicable; Edit Delay Reason and Inspect actions.
- Operation sequence, quality information (inspected/passed/rejected), chronological activity history with actor/time; display actual JSON operations and quality.
- Update Status dialog, prefilled item and current status, allowed new status options, delay reason required for Delayed, Save Changes and Cancel.
- Proposed transitions: Queued -> Running; Running -> Delayed; Delayed -> Running; Running -> Complete only if completed reaches target (do not invent units or add a production-editing control). Complete terminal by default. Permit editing existing delay reason without changing Delayed status. Invalid transitions and whitespace-only reasons rejected with actionable accessible feedback.
- Keep current reason while editing; on leaving Delayed, store previous reason in activity history and treat current active delay reason according to approved rule; do not lose history. No-op saves should not create duplicate activity.
- Cancel, Escape or closing without confirmation must not mutate the record. If unsaved changes need warning, use consistent accessible confirmation.
- Save valid edit: update shared state, append actor/time and previous/new status/reason in activity, persist locally, close modal, announce success, update all list badges and derived counts; preserve progress and quality quantities. Avoid duplicate submissions.
- Do not pretend status change resolves physical machine fault or alert. Do not auto-change machine state or other entities. Operation sequence reflects recorded data; if updating derived operation UI is desired, define and obtain approval for a rule rather than invent telemetry.

### 9.5 Alerts — /alerts
- Unacknowledged summary, severity/status filters, alert table on desktop and cards at narrow widths.
- Include real ID, severity icon/text, message, linked machine/order, timestamp, acknowledgement status and actions. Unacknowledged first, then severity and deterministic time ordering; acknowledged records remain accessible.
- View Details opens reusable drawer with message/impact, severity, timestamp, acknowledgement and linked references. Link to machine and work order when supplied.
- Acknowledge opens confirmation dialog summarizing alert and impact. Explicitly state that acknowledgement records review and does not resolve underlying delay/fault.
- Confirm only once; update acknowledged flag/time and actor when appropriate, update global/nav/dashboard count for current scope and status, close dialog, announce success. AL-001 default count must change 3 -> 2; M04 must remain Fault; WO-102 remains Delayed unless independently edited. Cancel no change. Already acknowledged action disabled or clearly marked, do not duplicate activity.

### 9.6 Original scalable SVG (mandatory)
Implement our own industrial floor schematic as a responsive SVG based on approved floor layout, not a raster screenshot or a third-party diagram. Use viewBox, logical plant/line groups, clear labels, status icon/shape/text, correct machine IDs, consistent tokens and selected/focus states. Provide accessible name/description and keyboard-selectable targets (Enter/Space), or equivalent native machine-selection controls linked to SVG with appropriate semantics. On narrow screens adapt plant panels / viewBox or use stacked schematics avoiding tiny labels; provide accessible list equivalent and no page-level horizontal overflow. Verify SVG at 1440/768/390/320 and with keyboard. Do not claim it is a live factory layout.

## 10. Responsive implementation and accessibility

Use one responsive application and shared data/state. Match inspected Figma frames and Stitch mobile. Suggested starting layout: desktop 12-column content grid with persistent 240px sidebar; tablet 8-column and 72px rail with labels/accessibility names; mobile 4-column and fixed 64px bottom nav. Confirm breakpoint values from design; use content-driven transitions (e.g. mobile below 768, rail at tablet, full sidebar at desktop) and test just around each boundary.

- Desktop 1440: full navigation, multi-column KPI grids, table with columns and side-by-side visual panels; desktop details drawer.
- Tablet 768: compact rail, responsive KPI grid, prioritize table columns by grouping secondary fields or cards when designed; ensure essential data remains visible or reachable; full-height drawer sized appropriately.
- Mobile 390/320: stacked sections/cards, compact global filter or accessible sheet, bottom nav with labels, single-column details/full-width sheet, sticky action where appropriate, bottom safe-area and scroll padding. Keep chart labels readable, table cards display status/progress/due date/line/priority and actions, accessible controls on all pages.
- Test 320, 390, 768, 1024, 1280, 1440, 1920 and intermediate/breakpoint widths, landscape where useful; use 200% zoom/reflow checks.
- Avoid unintended horizontal page overflow, clipping, fixed-height content truncation, hidden critical information, sticky footer overlapping last content, cramped tiny labels and layout shifts. Use min-width: 0 on grid/flex children; wrap long IDs and labels appropriately. Any intentional local overflow should be accessible and justified.
- Semantic landmarks, skip link, one logical main heading, tabs/focus order, accessible names for icons, headings hierarchy, aria-current on nav, correct table headers/aria-sort. Never nest buttons inside interactive cards.
- Visible 2px focus ring with offset, target 44x44px where practical (design token guidance 40–44px), sufficient hit areas. Ensure color is never sole status indicator. Verify text/nontext contrast against WCAG AA targets; report actual checks, do not claim formal certification.
- Dialogs/sheets: accessible name, initial focus, trap modal focus, Escape, restore focus to trigger or sensible fallback, lock background scroll when modal. Support keyboard forms, visible inline errors wired via aria-describedby/aria-invalid and announcements via status/live regions. Toasts are nonblocking and supplemental.
- Prefer minimal transition, respect prefers-reduced-motion, no looping animations. No hover-only essential info.

## 11. System states, reliability and performance

Implement shared loading (stable skeleton or labeled spinner), true empty (no records for selected date/context), no-results (records exist but search/filter excludes them), recoverable error with Retry, success toast/inline feedback, disabled/loading button and validation states. Local data loads synchronously where possible; demonstrate loading and errors with explicit deterministic test/dev mechanisms or a documented state preview, not arbitrary delays, invented network calls or random failures during normal usage. Retry must actually rerun the relevant operation. Preserve form data on a recoverable save failure and communicate if persistence fails.

Use route error/not-found boundaries and safe seed/storage parsing. Keep UI updates atomic and data consistent across screens. Use stable SVG/chart layout, responsive containers, memoization only when useful, minimal client JS, local optimized assets, no expensive effects or unnecessary animations. Explain server/client boundary, chart loading/SSR choice, CSS responsive rendering, derived selectors and image/font choices in submission.

## 12. Phase-by-phase delivery plan

### Phase 0 — Audit, requirements and implementation plan (APPROVAL REQUIRED)
Read this file and all inputs; inspect available Figma Dev Mode frames, prototype and Stitch, local exports, actual JSON and workspace. No installs or application code.
Deliver:
- Input inventory with exact paths, access status, frames/viewports covered, missing inputs and discrepancies (including screenshot mock data differences).
- Requirements traceability against brief/PRD (D-01–D-05, W-01–W-04, A-01–A-02, N-01–N-05), proposed route/component map, screen-specific responsive plan, data schema/calculations/filters, storage and clock strategy, accessibility + test plan.
- Feasible timeboxed build plan, dependency/version approach, risks/deferred optional work, assumptions needing approval and proposed file layout.
- Stop and ask me to approve Phase 1; do not start implementation.

### Phase 1 — Scaffold and engineering foundation
After approval, create or adapt Next.js App Router project without deleting source docs/data. Configure TypeScript strict, Tailwind, ESLint, npm lockfile, .gitignore, scripts for dev/build/start/lint/typecheck/unit/e2e as applicable. Add minimal route shells, baseline README and DEVELOPMENT_PROGRESS.md. Install only approved needed dependencies; run scaffold/type/lint/build checks and verify local start. If a non-empty folder blocks create-next-app, use a safe temporary scaffold then merge selected files or another approved method. Stop for approval.

### Phase 2 — Design tokens and reusable UI
Extract actual design tokens, typography, icons, layout metrics and interactive variants. Implement shared CSS variables, type scale, Button/Input/Select/Badge/Card/KPI/Progress/table/dialog/drawer and feedback primitives. Confirm keyboard focus, contrast and disabled/loading/error states. Compare against design-system reference and desktop/tablet/mobile component examples. Document use and test key controls. Stop.

### Phase 3 — Responsive app shell and navigation
Build shared root layout, sidebar/rail/bottom nav, header, global filter UI, notification indicator and route shells. Ensure accessible nav/landmarks, responsive behavior, active states, safe area, keyboard, back behavior. Establish shared filter context wiring (complete data in next phase). Verify 1440, 768, 390 and 320 shell; no overflow. Stop.

### Phase 4 — Data, state and KPI engine
Create types, seed loader/validator, timestamp helpers, selectors and aggregation functions, reducer/actions and localStorage adapter. Keep seed unchanged. Implement global filters, latest-machine-snapshot rule, scoped alerts and trend, urgency/date sorting, transition validation, persistence and derived counts. Unit-test all expectedKpis and edge cases (empty, denominator zero, over-target, incomplete past-due, exact due time, snapshot deduplication, invalid transitions). Verify baseline values and plant/shift/date recalculation. Stop.

### Phase 5 — Production dashboard
Compose exact dashboard layout using shared components. Wire all KPI values, recent orders, alert subset, original floor SVG, plant summary and trend to selectors. Implement selectable machine nodes and reusable inspection entry point, responsive chart and navigation to list/details/alerts. If later-module routes are still pending, disclose temporary links as unfinished and promptly complete in the next phases; no fake success. Test filter reset and baseline, screenshot comparison, keyboard floor selection. Stop.

### Phase 6 — Machine overview and inspection
Implement machine summaries, search/filter/status ordering, cards and fully functional responsive detail drawer, conditions/linked references. Finish shared SVG/drawer selection and keyboard support. Verify M04/WO-102/AL-001 linkage, cross-shift context, return state and no machine controls. Stop.

### Phase 7 — Work orders and complete interaction flow (critical)
Implement summary/list, query/filter/sort/pagination, responsive cards/table, detail route, operation/quality/history panels, status update and delay edit dialog. Validate transitions, test cancel and invalid/valid saves, history, localStorage reload, dynamic KPI effects, navigation and deep links. Demonstrate dashboard -> WO-102 -> edit delay reason -> save -> history -> return to list. Also demonstrate a permitted status transition and ensure no quantity changes. Stop. If deadline is close, prioritize full P0 path and QA before optional modules.

### Phase 8 — Alerts and exception handling
Implement alert list, filters, detail drawer, linked entities, acknowledgement confirmation and success feedback. Verify AL-001 cancel and confirm, count 3 -> 2, already acknowledged handling, persistence and fault/delay unchanged. Integrate dashboard direct acknowledgement and navigation badge. Stop.

### Phase 9 — System states and accessibility
Complete and exercise loading/empty/no-results/error/success/disabled/validation states across modules. Keyboard review all flows, dialogs, sheets, SVG, tables, form labeling, screen-reader names and announcements, reduced motion, contrast and touch targets. Test storage/seed failure recovery. Record accessibility checks and limitations. Stop.

### Phase 10 — Responsive refinement and Figma fidelity
Inspect all screens and overlays at target widths and intermediate widths; compare render and reference using screenshots, not just CSS inspection. Prioritize hierarchy, typography, spacing, alignment, colors, consistent components, mobile table/card and chart behavior. Fix overflow/clipping, focus and sticky overlap. Record any approved divergence. Test 320/390/768/1024/1280/1440/1920. Stop.

### Phase 11 — Testing, performance and release-candidate build
Run relevant tests, lint, typecheck and clean production build; test browser with the production build where practical. Audit basic performance, layout shift, console errors, network requests and assets; avoid unsupported numeric claims. Resolve failures in scope and report remaining blockers. Confirm all required flows at desktop/tablet/mobile. Capture final screenshot candidates. Stop.

### Phase 12 — Final evidence and submission preparation
Generate final browser screenshots at 1440, 768 and 390, plus 320 verification and useful secondary flow screenshots. Ensure no console/dev overlay, personal data, broken content or stale mock state. Complete README, design rationale, rendering/performance summary, test evidence, AI disclosure and known limitations. Verify editable Figma link and prototype are included (do not claim evaluator access unless tested; ask me to check share permissions in incognito). Prepare source repository or ZIP excluding node_modules/.next/secrets; only push/publish/deploy when explicitly authorized. Provide checklist, exact paths, commands and results. Stop; report completion honestly.

## 13. Phase execution protocol (mandatory)

Do not automatically start the next phase. Only execute the currently approved phase. At each phase start:
1. Read CLAUDE.md and DEVELOPMENT_PROGRESS.md if it exists; inspect git status and relevant source files.
2. State phase objective, impacted files, planned tests and unresolved decisions.
3. Make minimal cohesive edits; do not perform unrelated refactors or overwrite source references.
4. Run the actual checks feasible for that phase, inspect browser output for UI work when available. Never fabricate test results, screenshots, performance metrics, Figma access, completed feature status or deploy URL.
5. Update DEVELOPMENT_PROGRESS.md with approved phase, tasks, decisions/assumptions, files changed, command results, known issues and next phase. Phase 0 may provide audit as chat first, or write a clearly identified audit/progress Markdown document if I approve document creation; no application changes.
6. Present the phase report and wait for my explicit approval to continue. If blocked, explain the missing dependency/access, propose a fallback and stop when needed. Do not bypass security or broaden scope.

Required phase report:
- Phase number and status (complete / partial / blocked).
- What I can now review (specific behavior/screens).
- Relevant files created/modified.
- Important implementation decisions and differences from Figma/JSON.
- Actual commands and outcomes, tests passed/failed/not run, browser widths checked.
- Open bugs, risks, missing features or external access.
- Next phase proposal and explicit approval request.

If I request a revision, work only on the requested phase/issue, rerun relevant checks and return to the approval checkpoint. Do not claim later phases are finished merely because routes exist.

## 14. Test and acceptance checklist

Unit/component coverage:
- JSON integrity and foreign references; expectedKpis for all plants, Plant A/B, shift A/B, historical trend and date combinations.
- Aggregation, zero/missing denominator, over-target, percentage display, reject inclusion, snapshot latest selection, overdue strict comparison, completed order exclusion, sorted urgency and pagination.
- Valid/invalid order transitions, blank delay reason, immutable quantities, cancel/no-op, activity append and state derivation.
- Alert already acknowledged / cancel / confirm, no resolution side effect; scoped indicator and persisted state.
- Persistence roundtrip/schema mismatch/malformed stored data/unavailable storage; consistent demo clock/timezone.
- Accessible controls, focus behavior and useful states.

Playwright/manual flows (actual browsers):
1. Default dashboard shows 800, 620, 17 rejects / 2.74%, 77.5%, shortfall 180, active 3, overdue 2, availability 4/6 and matching alerts. Verify trend and plant totals.
2. Select Plant A, Plant B, Shift A/B, earlier dates; recompute all affected panels, reset restores default context. Test combined filters with and without matches.
3. Select M04 from SVG with mouse and keyboard; inspect correct details and linked order/alert, close and restore focus.
4. Search WO-102, filter/sort and paginate; open detail; validate missing delay reason; cancel without mutation; save a valid reason, confirm history and refresh persistence.
5. Permitted status transition changes appropriate list status/active summaries without fabricating output or resolving fault; invalid Complete before target rejected. Verify WO-106 overdue while Running.
6. Open AL-001 detail; cancel confirmation; then acknowledge and verify unacknowledged count 3 -> 2 and M04 still Fault; reload persistence; already-acknowledged action safe.
7. Clear/no-results, empty context, recoverable error/retry, explicit simulated states; invalid ID not-found; back/forward preserves context.
8. Repeat critical task paths on 1440/768/390; test 320 and intermediate widths; check page overflow (scrollWidth vs viewport), responsive labels, SVG and chart, modal focus/close and sticky nav. Keyboard-only interaction, accessible names, visible focus, toast announcement, color/text.
9. Fresh production build launches from documented commands; no uncaught console errors, hydration warnings or unhandled rejection in tested flows. Keep tests deterministic and reset persisted state between cases.

If tooling is unavailable, document manual checks and exactly what automated verification was not performed. Do not label a test pass without execution.

## 15. Submission deliverables and definition of done

- Working responsive Next.js frontend, dashboard and at least one complete work-order flow (aim all screens as approved).
- All implemented pages share reusable design-system components and calculated local data; original interactive scalable SVG.
- Design source link, prototype link and Stitch mobile link included; candidate ensures evaluator can access editable Figma and component variants.
- Source code, package lockfile, README with prerequisites/actual scripts, install/run/build/test commands, demo reference and local data instructions.
- Browser evidence in screenshots/ with descriptive names, e.g. dashboard-desktop-1440.png, dashboard-tablet-768.png, dashboard-mobile-390.png, dashboard-mobile-320.png, work-order-detail-desktop.png, work-order-update-mobile.png, machine-inspection.png, alerts-acknowledgement.png. Capture actual rendered app, not Figma exports. Include additional screenshots of key implemented screens and states where practical.
- Short design rationale: persona-based prioritization, exception-first hierarchy, responsive decisions, visual semantics, accessibility and component reuse, with assumptions not presented as user-research findings.
- Brief rendering/performance explanation with actual trade-offs and measured results only if available; evidence of responsive/interaction testing; known limitations/deferred work.
- Honest tool disclosure: Google Stitch and Figma for design exploration/refinement and prototyping; Claude Code/other AI for assisted development, debugging/tests/docs where used; list actual templates/assets/libraries used. I must review, understand and be able to explain the source. Do not present AI-assisted work as entirely human-written or claim independent user validation.
- No backend expected; fictional data only. No hidden placeholder controls. No secrets; final source/build and evidence verified.

## 16. Getting started and approval commands

Place this file at the project root, place the listed docs/JSON and local design exports in their folders, then open that directory in Claude Code.

First message to Claude Code:
> Read CLAUDE.md in full. Audit my existing project and all supplied references. Execute Phase 0 only. Present the source-access audit, discrepancies, implementation architecture, phase plan and acceptance criteria. Do not install dependencies or create application code. Wait for my approval.

After reviewing a phase:
> I approve Phase [N]. Proceed with Phase [N+1] only, following CLAUDE.md and DEVELOPMENT_PROGRESS.md. Run relevant checks, report actual results and stop for my approval.

For corrections:
> Do not proceed to the next phase. Review the current phase against the approved Figma/Stitch designs, PRD, DESIGN.md and JSON. Fix only the following issues: [list]. Rerun relevant tests and show actual evidence. Stop for review.

For final submission:
> Complete only the approved final phase. Verify the working production build, screenshots, source, README, test results, design rationale and honest AI disclosure. Do not push, publish or deploy without further approval.

**Start now with Phase 0 only.**
