// Measures WCAG 2.x contrast for the semantic token pairings the UI actually uses,
// reading values straight from src/app/globals.css so the CSS stays the single source.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
const tokens = new Map<string, string>();
for (const match of css.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-f]{6})\b/gi)) {
  tokens.set(match[1]!, match[2]!.toLowerCase());
}

function hex(name: string): string {
  const value = tokens.get(name);
  if (!value) throw new Error(`Missing token --color-${name}`);
  return value;
}

function luminance(color: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// [foreground, background] text pairings (WCAG 1.4.3: 4.5:1 for body-size text).
const textPairs: Array<[string, string]> = [
  ["on-surface", "background"],
  ["on-surface", "surface"],
  ["on-surface-secondary", "surface"],
  ["on-surface-secondary", "surface-subtle"],
  ["on-surface-muted", "surface"],
  ["on-surface-muted", "background"],
  ["on-primary", "primary"],
  ["on-primary", "primary-hover"],
  ["primary", "surface"],
  ["primary", "background"],
  ["on-primary-container", "primary-container"],
  ["running", "running-bg"],
  ["running", "surface"],
  ["idle", "idle-bg"],
  ["idle", "surface"],
  ["warning", "warning-bg"],
  ["warning", "surface"],
  ["critical", "critical-bg"],
  ["critical", "surface"],
  ["white", "critical"],
  ["white", "critical-hover"],
  ["white", "running"],
  ["white", "warning"],
  ["white", "idle"],
];

// Non-text pairings that identify a component or state (WCAG 1.4.11: 3:1).
const nonTextPairs: Array<[string, string]> = [
  ["border-input", "surface"], // form-control boundary
  ["primary", "surface"], // focus ring
  ["primary", "surface-subtle"], // focus ring on subtle surfaces / progress fill
  ["running", "surface-subtle"],
  ["warning", "surface-subtle"],
  ["critical", "surface-subtle"],
];

describe("design token contrast (measured from globals.css)", () => {
  it.each(textPairs)("text %s on %s meets 4.5:1", (fg, bg) => {
    expect(contrast(hex(fg), hex(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(nonTextPairs)("non-text %s on %s meets 3:1", (fg, bg) => {
    expect(contrast(hex(fg), hex(bg))).toBeGreaterThanOrEqual(3);
  });

  it("documents why the DESIGN.md idle value was adjusted", () => {
    // Original DESIGN.md idle text #64748B on idle-bg fails 4.5:1; the token now uses #475569.
    expect(contrast("#64748b", hex("idle-bg"))).toBeLessThan(4.5);
    expect(hex("idle")).toBe("#475569");
  });

  it("keeps the DESIGN.md brand and status values unchanged", () => {
    expect(hex("primary")).toBe("#0f766e");
    expect(hex("running")).toBe("#15803d");
    expect(hex("warning")).toBe("#b45309");
    expect(hex("critical")).toBe("#b91c1c");
    expect(hex("background")).toBe("#f8fafc");
  });
});

describe("chart colour constants mirror the tokens", () => {
  it("matches globals.css", async () => {
    const { chartColors } = await import("@/lib/tokens");
    expect(chartColors.actual).toBe(hex("primary"));
    expect(chartColors.planned).toBe(hex("border-strong"));
    expect(chartColors.plannedStroke).toBe(hex("border-input"));
    expect(chartColors.grid).toBe(hex("border"));
    expect(chartColors.text).toBe(hex("on-surface-secondary"));
    expect(chartColors.strongText).toBe(hex("on-surface"));
    // Planned bar outline and actual bar both reach 3:1 against the card surface.
    expect(contrast(chartColors.plannedStroke, hex("surface"))).toBeGreaterThanOrEqual(3);
    expect(contrast(chartColors.actual, hex("surface"))).toBeGreaterThanOrEqual(3);
  });
});
