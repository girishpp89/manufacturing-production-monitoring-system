// Hex values of the design tokens that must be passed as plain colours (chart libraries
// write SVG presentation attributes, where CSS variables are not reliable).
// tests/unit/tokens.test.ts checks these against src/app/globals.css.
export const chartColors = {
  /** Actual units: --color-primary */
  actual: "#0f766e",
  /** Planned units: --color-border-strong fill with --color-border-input outline (3:1 edge). */
  planned: "#cbd5e1",
  plannedStroke: "#64748b",
  /** Gridlines: --color-border */
  grid: "#e2e8f0",
  /** Axis and value labels: --color-on-surface-secondary */
  text: "#475569",
  /** Emphasised label: --color-on-surface */
  strongText: "#0f172a",
} as const;
