---
name: "ProdMon OS — Industrial SaaS"
description: "A clean, reliable, data-driven light-mode design system built for manufacturing production supervisors operating ProdMon OS across desktop (1440px), tablet (768px), and mobile (390px/320px). It pre..."
---

# ProdMon OS — Industrial SaaS Design System

A clean, reliable, data-driven light-mode design system built for manufacturing production supervisors operating ProdMon OS across desktop (1440px), tablet (768px), and mobile (390px/320px). It preserves the approved ProdMon OS information architecture and exception-first hierarchy while introducing high-clarity teal primary actions and WCAG AA semantic status tokens.

## Colors

```yaml
colors:
  light:
    primary: "#0F766E"
    primary-hover: "#115E59"
    on-primary: "#FFFFFF"
    primary-container: "#CCFBF1"
    on-primary-container: "#134E4A"
    background: "#F8FAFC"
    on-background: "#0F172A"
    surface: "#FFFFFF"
    surface-subtle: "#F1F5F9"
    on-surface: "#0F172A"
    on-surface-secondary: "#475569"
    on-surface-muted: "#64748B"
    border: "#E2E8F0"
    border-strong: "#CBD5E1"
    running: "#15803D"
    running-bg: "#F0FDF4"
    running-border: "#BBF7D0"
    idle: "#64748B"
    idle-bg: "#F1F5F9"
    idle-border: "#CBD5E1"
    warning: "#B45309"
    warning-bg: "#FFFBEB"
    warning-border: "#FDE68A"
    critical: "#B91C1C"
    critical-bg: "#FEF2F2"
    critical-border: "#FECACA"
```

## Typography

Inter is used across all UI headings, body copy, labels, and KPI numerals (`font-variant-numeric: tabular-nums`), paired with JetBrains Mono for machine IDs (`M01`–`M06`), work order IDs (`WO-101`–`WO-106`), alert IDs (`AL-001`–`AL-004`), and timestamps.

```yaml
typography:
  kpi-value:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  page-heading:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.3px
  section-heading:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.1px
  card-heading:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  caption-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Built on a strict 4px-based spacing system across responsive grids:
- **Desktop (1440px):** 12-column content grid with a persistent `240px` left sidebar.
- **Tablet (768px):** 8-column content grid with a collapsed `72px` icon rail.
- **Mobile (390px / 320px):** 4-column content grid with a fixed `64px` bottom navigation bar.

```yaml
spacing:
  1: 4px
  2: 8px
  3: 12px
  4: 16px
  5: 20px
  6: 24px
  8: 32px
  10: 40px
  12: 48px
```

## Shapes & Elevation

- **Card radius:** `12px` (`rounded-card`)
- **Button & Input radius:** `8px` (`rounded-btn`)
- **Badge / Pill radius:** `6px` (`rounded-badge`) or `9999px` (`rounded-full`)
- **Elevation:** Subtle `1px solid #E2E8F0` borders with minimal shadow (`0 1px 2px 0 rgba(15, 23, 42, 0.05)`) on cards and overlays. No gradients, glassmorphism, or decorative animations.

```yaml
rounded:
  badge: 6px
  btn: 8px
  card: 12px
  full: 9999px
```

## Accessibility & Do's and Don'ts

- **Do:** Pair every status color (`#15803D`, `#64748B`, `#B45309`, `#B91C1C`) with a distinct Material Symbols Outlined icon and explicit text label.
- **Do:** Keep `2px` visible keyboard focus rings (`focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2`) and touch-friendly `40px–44px` minimum interactive targets.
- **Don't:** Use decorative gradients, glassmorphism, heavy drop shadows, or looping animations.
