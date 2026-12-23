import { expect, test, type Page } from "@playwright/test";

// Phase 5: production dashboard on the production build (CLAUDE.md §14 flows 1–3, 6).

const kpiGrid = (page: Page) => page.locator('dl[aria-label="Operational snapshot"]');
/** The <dd> of the KPI whose <dt> contains the given (full or short) label. */
const kpi = (page: Page, label: string) => kpiGrid(page).locator("div", { has: page.locator("dt", { hasText: label }) }).locator("dd");

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => {
  // Fresh demo data for every test (persisted edits live in localStorage).
  await page.goto("/");
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
});

test("default dashboard shows the baseline KPIs, orders, alerts, trend and plants", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name.startsWith("mobile");
  await expect(kpi(page, mobile ? "Shortfall" : "Production Shortfall")).toContainText("180");
  await expect(kpi(page, "Overdue Orders")).toContainText("WO-102, WO-106");
  await expect(kpi(page, mobile ? "Availability" : "Machine Availability")).toContainText("4/6");
  await expect(kpi(page, mobile ? "Rejection Rate" : "Quality Rejection")).toContainText("2.74%");
  await expect(kpi(page, mobile ? "Rejection Rate" : "Quality Rejection")).toContainText("17 rejected");
  await expect(kpi(page, mobile ? "Planned" : "Planned Production")).toContainText("800");
  await expect(kpi(page, mobile ? "Actual" : "Actual Production")).toContainText("620");
  await expect(kpi(page, mobile ? "Achievement" : "Target Achievement")).toContainText("77.5%");
  await expect(kpi(page, mobile ? "Active Orders" : "Active Work Orders")).toContainText("3");

  const alerts = page.getByRole("region", { name: "Priority Alerts" });
  await expect(alerts.getByText("3 unacknowledged")).toBeVisible();

  const plants = page.getByRole("region", { name: "Plant-Wise Production Overview" });
  await expect(plants).toContainText("76% achieved");
  await expect(plants).toContainText("80% achieved");

  await page.getByRole("button", { name: "Show data table" }).click();
  const trend = page.getByRole("table", { name: /Planned vs actual units by date/ });
  await expect(trend.getByRole("row")).toHaveText([/Date/, /20 Dec 2026\s*760\s*685/, /21 Dec 2026\s*800\s*745/, /22 Dec 2026\s*800\s*620/]);
  await expectNoHorizontalOverflow(page);
});

test("filters recompute every panel together and Reset restores the defaults", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith("mobile"), "inline filters ≥768px; the mobile sheet is covered in shell.spec");
  const filters = page.getByRole("group", { name: "Global filters" });

  await filters.getByRole("combobox", { name: "Plant" }).selectOption("PA");
  await expect(kpi(page, "Production Shortfall")).toContainText("120");
  await expect(kpi(page, "Machine Availability")).toContainText("3/3");
  await expect(kpi(page, "Target Achievement")).toContainText("76%");
  await expect(page.getByRole("region", { name: "Priority Alerts" }).getByText("1 unacknowledged")).toBeVisible();

  await filters.getByRole("combobox", { name: "Plant" }).selectOption("PB");
  await filters.getByRole("combobox", { name: "Shift" }).selectOption("S1");
  await expect(kpi(page, "Planned Production")).toContainText("200");

  await filters.getByRole("combobox", { name: "Plant" }).selectOption("");
  await filters.getByRole("combobox", { name: "Shift" }).selectOption("S2");
  await expect(kpi(page, "Target Achievement")).toContainText("69.23%");

  await filters.getByRole("combobox", { name: "Production date" }).selectOption("2026-12-21");
  await expect(page.getByRole("region", { name: "Production Trend: Planned vs. Actual" })).toContainText("20 Dec–21 Dec 2026");

  await filters.getByRole("button", { name: /Reset/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(kpi(page, "Target Achievement")).toContainText("77.5%");
});

test("M04 can be inspected from the floor schematic with the keyboard", async ({ page }) => {
  const node = page.locator('[data-machine-id="M04"]');
  await node.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\?machine=M04$/);

  const drawer = page.getByRole("dialog", { name: "Hydraulic Press" });
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText("Hydraulic pressure fault; inspection required");
  await expect(drawer.getByRole("link", { name: /Open WO-102/ })).toBeVisible();
  await expect(drawer.getByRole("link", { name: /View AL-001 in Alerts/ })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(page).toHaveURL(/\/$/);
  await expect(node).toBeFocused();

  // Mouse/touch open, then browser Back closes it.
  await node.click();
  await expect(drawer).toBeVisible();
  await page.goBack();
  await expect(drawer).toBeHidden();
});

test("a shared ?machine= link opens the drawer; an unknown ID explains itself", async ({ page }) => {
  await page.goto("/?machine=M03");
  await expect(page.getByRole("dialog", { name: "Quality Inspection" })).toContainText("Ready; awaiting work");
  await page.getByRole("button", { name: "Close" }).last().click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/?machine=M99");
  await expect(page.getByRole("dialog", { name: "Machine not found" })).toBeVisible();
});

test("acknowledging AL-001: cancel changes nothing, confirm drops the count 3 → 2 and persists", async ({ page }) => {
  const bell = page.getByRole("link", { name: /^Alerts, .* in this context$/ });
  await page.getByRole("button", { name: "Acknowledge AL-001" }).click();
  const dialog = page.getByRole("dialog", { name: "Acknowledge AL-001?" });
  await expect(dialog).toContainText("does not resolve the M04 fault");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(bell).toHaveAccessibleName("Alerts, 3 unacknowledged in this context");

  await page.getByRole("button", { name: "Acknowledge AL-001" }).click();
  await page.getByRole("button", { name: "Confirm Acknowledgement" }).click();
  await expect(page.getByRole("list", { name: "Notifications" })).toContainText("AL-001 acknowledged");
  await expect(bell).toHaveAccessibleName("Alerts, 2 unacknowledged in this context");
  await expect(page.locator('[data-machine-id="M04"]')).toHaveAccessibleName(/M04 Hydraulic Press, Fault/);

  await page.reload();
  await expect(bell).toHaveAccessibleName("Alerts, 2 unacknowledged in this context");
  await expect(page.getByRole("button", { name: "Acknowledge AL-001" })).toHaveCount(0);
});

test("no horizontal overflow at 320px and floor nodes stay readable", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.reload();
  await expect(page.locator('[data-machine-id="M04"]')).toBeVisible();
  await expectNoHorizontalOverflow(page);
  const box = await page.locator('[data-machine-id="M04"]').boundingBox();
  // Single-column schematic: the node spans most of the panel instead of shrinking.
  expect(box?.width ?? 0).toBeGreaterThan(220);
});

// Phase 10: section order and density follow the Figma frames at each width.
test("layout follows the frames: alerts before orders when stacked, plants two-up on tablet", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "Sets its own widths; runs once.");
  const box = async (name: string) => (await page.getByRole("region", { name }).boundingBox())!;
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    expect((await box("Priority Alerts")).y, `${width}px`).toBeLessThan((await box("Recent Work Orders")).y);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const [orders, alerts] = [await box("Recent Work Orders"), await box("Priority Alerts")];
  expect(orders.x).toBeLessThan(alerts.x);
  expect(Math.abs(orders.y - alerts.y)).toBeLessThan(2);

  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto("/");
  const plants = page.getByRole("region", { name: "Plant-Wise Production Overview" }).getByRole("listitem");
  const [a, b] = [(await plants.nth(0).boundingBox())!, (await plants.nth(1).boundingBox())!];
  expect(Math.abs(a.y - b.y)).toBeLessThan(2);

  // Phone header: the filter context is one full, untruncated line (own row under the title
  // since the account button was added), at 390px as in the mobile frames and down to 320px.
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    const context = page.locator("header p").filter({ hasText: "All Shifts" }).filter({ visible: true });
    const line = await context.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        textHeight: el.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom),
        clipped: el.scrollWidth > el.clientWidth,
      };
    });
    expect(line, `${width}px`).toEqual({ textHeight: 16, clipped: false });
  }
});
