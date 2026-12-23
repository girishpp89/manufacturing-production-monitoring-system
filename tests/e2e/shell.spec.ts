import { expect, test, type Page } from "@playwright/test";

// Phase 3: responsive shell, navigation forms and URL-backed global filters.

async function navBox(page: Page) {
  const box = await page.getByRole("navigation", { name: "Primary" }).boundingBox();
  if (!box) throw new Error("navigation not rendered");
  return box;
}

async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

test.describe("navigation form per breakpoint", () => {
  const cases = [
    { width: 320, height: 640, form: "bottom", size: 64 },
    { width: 390, height: 844, form: "bottom", size: 64 },
    { width: 767, height: 900, form: "bottom", size: 64 },
    { width: 768, height: 1024, form: "rail", size: 72 },
    { width: 1024, height: 768, form: "rail", size: 72 },
    { width: 1279, height: 900, form: "rail", size: 72 },
    { width: 1280, height: 900, form: "sidebar", size: 240 },
    { width: 1440, height: 1024, form: "sidebar", size: 240 },
    { width: 1920, height: 1080, form: "sidebar", size: 240 },
  ] as const;

  // Viewport sizes are set explicitly, so one browser project is enough.
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "runs once, in desktop-1440");
  });

  for (const c of cases) {
    test(`${c.width}px uses the ${c.form}`, async ({ page }) => {
      await page.setViewportSize({ width: c.width, height: c.height });
      await page.goto("/");
      await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Dashboard" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      const box = await navBox(page);
      if (c.form === "bottom") {
        expect(Math.round(box.width)).toBe(c.width);
        expect(Math.round(box.y + box.height)).toBe(c.height);
        expect(Math.round(box.height)).toBe(c.size);
      } else {
        expect(Math.round(box.x)).toBe(0);
        expect(Math.round(box.width)).toBe(c.size);
        // Main content starts after the fixed nav.
        const main = await page.locator("#main-content > header").boundingBox();
        expect(Math.round(main?.x ?? 0)).toBe(c.size);
      }
      // Filters: inline at ≥768px, sheet button below.
      const inline = page.getByRole("group", { name: "Global filters" });
      const sheetButton = page.getByRole("button", { name: /^Filters/ });
      if (c.form === "bottom") {
        await expect(inline).toBeHidden();
        await expect(sheetButton).toBeVisible();
      } else {
        await expect(inline).toBeVisible();
        await expect(sheetButton).toBeHidden();
      }
      await expectNoHorizontalOverflow(page);
    });
  }
});

test("global filters update the URL, the alert count and survive navigation", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith("mobile"), "inline filter bar is ≥768px; mobile sheet covered below");
  await page.goto("/");
  const bell = page.getByRole("link", { name: /^Alerts, .* in this context$/ });
  await expect(bell).toHaveAccessibleName("Alerts, 3 unacknowledged in this context");

  const filters = page.getByRole("group", { name: "Global filters" });
  await filters.getByRole("combobox", { name: "Plant" }).selectOption("PB");
  await expect(page).toHaveURL(/\/\?plant=PB$/);
  await expect(bell).toHaveAccessibleName("Alerts, 2 unacknowledged in this context");

  await filters.getByRole("combobox", { name: "Shift" }).selectOption("S2");
  await expect(page).toHaveURL(/plant=PB&shift=S2$/);
  await expect(bell).toHaveAccessibleName("Alerts, none unacknowledged in this context");

  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Machines" }).click();
  await expect(page).toHaveURL(/\/machines\?plant=PB&shift=S2$/);
  const machineFilters = page.getByRole("group", { name: "Global filters" });
  await expect(machineFilters.getByRole("combobox", { name: "Plant" })).toHaveValue("PB");

  await machineFilters.getByRole("button", { name: /Reset/ }).click();
  await expect(page).toHaveURL(/\/machines$/);
  await expect(machineFilters.getByRole("button", { name: /Reset/ })).toBeDisabled();

  // Back returns to the dashboard with the filters it had (filter edits do not add history).
  await page.goBack();
  await expect(page).toHaveURL(/\/\?plant=PB&shift=S2$/);
});

test("mobile filter sheet applies staged choices; closing discards them", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "sheet is the <768px pattern");
  await page.goto("/work-orders");
  const header = page.locator("#main-content > header");
  await expect(header.getByText("All Plants · All Shifts · 22 Dec")).toBeVisible();

  await page.getByRole("button", { name: "Filters" }).click();
  let sheet = page.getByRole("dialog", { name: "Filters" });
  await sheet.getByRole("combobox", { name: "Plant" }).selectOption("PA");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/\/work-orders$/);
  await expect(page.getByRole("button", { name: "Filters" })).toBeFocused();

  await page.getByRole("button", { name: "Filters" }).click();
  sheet = page.getByRole("dialog", { name: "Filters" });
  await sheet.getByRole("combobox", { name: "Plant" }).selectOption("PA");
  await sheet.getByRole("combobox", { name: /Shift/ }).selectOption("S1");
  await sheet.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/\/work-orders\?plant=PA&shift=S1$/);
  await expect(header.getByText("Plant A · Shift A · 22 Dec")).toBeVisible();
  await expect(page.getByRole("button", { name: "Filters, 2 changed from default" })).toBeVisible();

  // Bottom nav does not cover the end of the page.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const last = await page.getByText(/^Showing \d+–\d+ of \d+ work orders$/).boundingBox();
  const nav = await navBox(page);
  expect((last?.y ?? 0) + (last?.height ?? 0)).toBeLessThanOrEqual(nav.y);
});

test("invalid filter values in a link are ignored and reported", async ({ page }) => {
  await page.goto("/alerts?plant=PZ&date=2030-01-01");
  await expect(page.getByRole("status").filter({ hasText: "plant=PZ" })).toBeVisible();
});

test("detail header keeps context on the back link and hides filters", async ({ page }) => {
  await page.goto("/work-orders/WO-102?plant=PB");
  await expect(page.getByRole("link", { name: "Back to Work Orders" })).toHaveAttribute("href", "/work-orders?plant=PB");
  await expect(page.getByRole("group", { name: "Global filters" })).toHaveCount(0);
});

// Phase 4: the shell's alert count comes from the shared store (seed + saved local edits).
test.describe("saved demo edits", () => {
  const KEY = "prodmon-os:demo-overrides";

  test("an acknowledgement saved in localStorage lowers the count after reload", async ({ page }) => {
    await page.goto("/");
    const bell = page.getByRole("link", { name: /^Alerts, .* in this context$/ });
    await expect(bell).toHaveAccessibleName("Alerts, 3 unacknowledged in this context");
    await page.evaluate((key) => {
      window.localStorage.setItem(
        key,
        JSON.stringify({
          schemaVersion: 1,
          seedVersion: "1.0",
          workOrders: {},
          alerts: { "AL-001": { acknowledgedAt: "2026-12-22T18:00:00+05:30", acknowledgedBy: "Demo supervisor" } },
        }),
      );
    }, KEY);
    await page.reload();
    await expect(bell).toHaveAccessibleName("Alerts, 2 unacknowledged in this context");
  });

  test("unreadable saved data falls back to the seed with a message", async ({ page }) => {
    await page.goto("/");
    await page.evaluate((key) => window.localStorage.setItem(key, "{broken"), KEY);
    await page.reload();
    await expect(page.getByRole("status").filter({ hasText: "Saved demo changes couldn't be read" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Alerts, .* in this context$/ })).toHaveAccessibleName("Alerts, 3 unacknowledged in this context");
  });
});
