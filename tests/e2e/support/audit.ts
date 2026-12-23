import type { Page } from "@playwright/test";

// Accessibility audit helpers for the Playwright suite (Phase 9). No extra dependency:
// names and headings come from Chromium's own accessibility tree (CDP), contrast, target
// size and focus visibility are measured from the rendered page. These are automated
// checks against WCAG 2.2 AA criteria, not a formal conformance certification.

const NAMED_ROLES = new Set([
  "button",
  "link",
  "textbox",
  "searchbox",
  "combobox",
  "checkbox",
  "radio",
  "switch",
  "tab",
  "menuitem",
  "slider",
  "spinbutton",
  "listbox",
  "dialog",
  "img",
  "region",
]);

interface AxValue {
  value?: unknown;
}
interface AxNode {
  ignored: boolean;
  role?: AxValue;
  name?: AxValue;
  properties?: { name: string; value: AxValue }[];
}

/** Interactive nodes and headings without an accessible name (from Chromium's AX tree). */
export async function auditAccessibilityTree(page: Page): Promise<string[]> {
  const cdp = await page.context().newCDPSession(page);
  try {
    // Note: getFullAXTree is not in document order, so heading order is checked on the DOM.
    const { nodes } = (await cdp.send("Accessibility.getFullAXTree")) as { nodes: AxNode[] };
    const issues: string[] = [];
    for (const node of nodes) {
      if (node.ignored) continue;
      const role = String(node.role?.value ?? "");
      const name = String(node.name?.value ?? "").trim();
      // Unnamed regions are not landmarks (a <section> without a label); skip those.
      if (NAMED_ROLES.has(role) && role !== "region" && !name) issues.push(`unnamed ${role}`);
      if (role === "heading" && !name) issues.push("empty heading");
    }
    return [...issues, ...(await auditHeadings(page))];
  } finally {
    await cdp.detach();
  }
}

/** One h1 and no skipped levels, over rendered headings in document order (page only, no modal). */
async function auditHeadings(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    if (document.querySelector("dialog[open]")) return [];
    const levels = [...document.querySelectorAll<HTMLElement>("h1, h2, h3, h4, h5, h6, [role='heading']")]
      .filter((heading) => heading.checkVisibility() && !heading.closest("[aria-hidden='true'], [inert]"))
      .map((heading) => Number(heading.getAttribute("aria-level") ?? heading.tagName.slice(1)));
    const issues: string[] = [];
    const h1 = levels.filter((level) => level === 1).length;
    if (h1 !== 1) issues.push(`expected one h1, found ${h1}`);
    levels.forEach((level, index) => {
      const previous = levels[index - 1];
      if (previous !== undefined && level > previous + 1) issues.push(`heading level skips h${previous} → h${level}`);
    });
    return issues;
  });
}

/** DOM-level checks: duplicate IDs, broken ARIA references, unlabeled images. */
export async function auditDom(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const issues: string[] = [];
    const seen = new Map<string, number>();
    document.querySelectorAll("[id]").forEach((element) => seen.set(element.id, (seen.get(element.id) ?? 0) + 1));
    seen.forEach((count, id) => count > 1 && issues.push(`duplicate id "${id}" ×${count}`));
    for (const attribute of ["aria-labelledby", "aria-describedby", "aria-controls"]) {
      document.querySelectorAll(`[${attribute}]`).forEach((element) => {
        for (const ref of (element.getAttribute(attribute) ?? "").split(/\s+/).filter(Boolean)) {
          if (!document.getElementById(ref)) issues.push(`${attribute} → missing #${ref}`);
        }
      });
    }
    document.querySelectorAll("img:not([alt])").forEach(() => issues.push("img without alt"));
    return issues;
  });
}

/**
 * Waits for running transitions/animations to end (e.g. a dialog's 200ms fade-in), so audits
 * measure the settled page, not a half-faded one. Infinite ones (loading pulses) are skipped.
 */
export async function settleAnimations(page: Page): Promise<void> {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  );
}

/** Text contrast for every visible text element (AA: 4.5:1, or 3:1 for large text). */
export async function auditContrast(page: Page): Promise<string[]> {
  // Opacity counts towards contrast below, so measure only after any fade has finished.
  await settleAnimations(page);
  return page.evaluate(() => {
    type Rgba = [number, number, number, number];
    const parse = (value: string): Rgba | null => {
      const match = value.match(/rgba?\(([^)]+)\)/);
      if (!match?.[1]) return null;
      const [r = 0, g = 0, b = 0, a = 1] = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return [r, g, b, a];
    };
    const over = (top: Rgba, bottom: Rgba): Rgba => {
      const a = top[3] + bottom[3] * (1 - top[3]);
      if (a === 0) return [0, 0, 0, 0];
      const mix = (i: 0 | 1 | 2) => (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / a;
      return [mix(0), mix(1), mix(2), a];
    };
    const luminance = ([r, g, b]: Rgba) => {
      const channel = (c: number) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    };
    const ratio = (a: Rgba, b: Rgba) => {
      const [la, lb] = [luminance(a), luminance(b)];
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    };
    const white: Rgba = [255, 255, 255, 1];

    /** Background behind an HTML element: composite of ancestor background colours. */
    const htmlBackground = (element: Element): Rgba | "image" => {
      const layers: Rgba[] = [];
      for (let node: Element | null = element; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.backgroundImage !== "none") return "image";
        const colour = parse(style.backgroundColor);
        if (colour && colour[3] > 0) {
          layers.push(colour);
          if (colour[3] === 1) break;
        }
      }
      return layers.reduceRight<Rgba>((bottom, top) => over(top, bottom), white);
    };

    /**
     * Background behind SVG text: the last opaque filled shape painted before it (document
     * order = paint order) whose box contains the text's centre, else the HTML background.
     * Shapes are found by geometry, not hit-testing, because decorative shapes often have
     * pointer-events: none.
     */
    const svgBackground = (element: SVGGraphicsElement): Rgba | "image" => {
      const svg = element.ownerSVGElement;
      if (!svg) return htmlBackground(element);
      const box = element.getBoundingClientRect();
      const [cx, cy] = [box.x + box.width / 2, box.y + box.height / 2];
      let behind: Rgba | null = null;
      for (const shape of svg.querySelectorAll("rect, circle, ellipse, path, polygon")) {
        if (shape.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_PRECEDING) break;
        const r = shape.getBoundingClientRect();
        if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) continue;
        const style = getComputedStyle(shape);
        const fill = parse(style.fill);
        if (fill && fill[3] === 1 && Number(style.fillOpacity) === 1 && Number(style.opacity) === 1) behind = fill;
      }
      return behind ?? htmlBackground(svg);
    };

    const opacityOf = (element: Element) => {
      let opacity = 1;
      for (let node: Element | null = element; node; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
      return opacity;
    };

    const issues = new Set<string>();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const checked = new Set<Element>();
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      const element = text.parentElement;
      if (!element || checked.has(element) || !text.textContent?.trim()) continue;
      checked.add(element);
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      if (box.width === 0 || box.height === 0 || style.visibility === "hidden") continue;
      // Visually hidden (sr-only) text and disabled controls are exempt (WCAG 1.4.3).
      if (style.position === "absolute" && box.width <= 1 && box.height <= 1) continue;
      if (element.closest(":disabled, [aria-disabled='true'], [aria-hidden='true'] text, noscript, script, style")) continue;
      if (element.closest("[inert]")) continue;

      const isSvg = element instanceof SVGElement;
      const foreground = parse(isSvg ? style.fill : style.color);
      if (!foreground) continue;
      const background = isSvg ? svgBackground(element as unknown as SVGGraphicsElement) : htmlBackground(element);
      if (background === "image") continue;
      const fg: Rgba = [foreground[0], foreground[1], foreground[2], foreground[3] * opacityOf(element)];
      const value = ratio(over(fg, background), background);
      const size = parseFloat(style.fontSize);
      const bold = Number(style.fontWeight) >= 700;
      const required = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
      if (value < required - 0.005) {
        const label = text.textContent.trim().slice(0, 40);
        issues.add(`${value.toFixed(2)}:1 < ${required}:1 "${label}" (${element.tagName.toLowerCase()})`);
      }
    }
    return [...issues];
  });
}

/** Interactive targets smaller than 24×24 CSS px (WCAG 2.5.8), inline text links excepted. */
export async function auditTargetSize(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const issues: string[] = [];
    const selector = "a[href], button, input, select, textarea, [role='button'], [tabindex]:not([tabindex='-1'])";
    document.querySelectorAll<HTMLElement>(selector).forEach((element) => {
      if (element.closest("[inert]")) return;
      const box = element.getBoundingClientRect();
      if (box.width === 0 && box.height === 0) return;
      const style = getComputedStyle(element);
      if (style.visibility === "hidden" || (style.position === "absolute" && box.width <= 1)) return;
      if (element.tagName === "A" && style.display === "inline") return;
      if (box.width < 24 || box.height < 24) {
        const name = element.getAttribute("aria-label") ?? element.textContent?.trim().slice(0, 30) ?? element.tagName;
        issues.push(`${Math.round(box.width)}×${Math.round(box.height)} "${name}"`);
      }
    });
    return issues;
  });
}

/**
 * Tabs through the page and checks each focus stop has a visible indicator (outline or
 * ring) and is not hidden behind sticky UI such as the header or bottom navigation.
 */
export async function auditFocusOrder(page: Page, maxStops = 60): Promise<string[]> {
  const issues: string[] = [];
  await page.locator("body").focus();
  const visited = new Set<string>();
  for (let stop = 0; stop < maxStops; stop++) {
    await page.keyboard.press("Tab");
    const result = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (!element || element === document.body) return null;
      const key = element.outerHTML.slice(0, 160);
      const box = element.getBoundingClientRect();
      const hasRing = (node: Element) => {
        const style = getComputedStyle(node);
        return (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2) || style.boxShadow !== "none";
      };
      let visibleIndicator = hasRing(element);
      // Stretched-overlay cards draw the ring on the card (has-[:focus-visible]).
      for (let node = element.parentElement, depth = 0; !visibleIndicator && node && depth < 4; node = node.parentElement, depth++) {
        visibleIndicator = hasRing(node);
      }
      // Not obscured: the element (or a descendant) is on top at some point inside it.
      const points: [number, number][] = [
        [box.x + box.width / 2, box.y + box.height / 2],
        [box.x + 4, box.y + 4],
        [box.right - 4, box.bottom - 4],
      ];
      const reachable = points.some(([x, y]) => {
        const top = document.elementFromPoint(x, y);
        return !!top && (top === element || element.contains(top) || top.contains(element));
      });
      const label = element.getAttribute("aria-label") ?? element.textContent?.trim().slice(0, 30) ?? element.tagName;
      return { key, visibleIndicator, reachable, label, zero: box.width === 0 || box.height === 0 };
    });
    if (!result) continue;
    if (visited.has(result.key)) break; // wrapped around
    visited.add(result.key);
    if (result.zero) issues.push(`focus on an invisible element "${result.label}"`);
    else if (!result.visibleIndicator) issues.push(`no visible focus indicator on "${result.label}"`);
    else if (!result.reachable) issues.push(`focused element obscured: "${result.label}"`);
  }
  return issues;
}
