import { expect, test, type Page } from "@playwright/test";
import { chooseOption } from "./support/select";
import { clearDemoStorage } from "./support/storage";

// Phase 8: alert list, detail drawer and acknowledgement on the production build
// (CLAUDE.md §14 flow 6, plus deep links, filters and responsive checks).

/** Alert entries rendered at this width: table rows from 1440px, cards below. */
const entries = (page: Page) => page.locator("[data-alert-id]").filter({ visible: true });
const entryIds = (page: Page) => entries(page).evaluateAll((items) => items.map((item) => item.getAttribute("data-alert-id")));
const entry = (page: Page, id: string) => page.locator(`[data-alert-id="${id}"]`).filter({ visible: true });
const bell = (page: Page) => page.getByRole("link", { name: /^Alerts, .* in this context$/ });

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/alerts");
  await clearDemoStorage(page, { session: true });
  await page.reload();
});

test("list: summary, exception-first order, acknowledged alert kept and no overflow", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const summary = page.getByRole("region", { name: /Alert summary/ });
  await expect(summary).toContainText("(1 Critical · 2 High)");
  await expect.poll(() => entryIds(page)).toEqual(["AL-001", "AL-002", "AL-004", "AL-003"]);
  await expect(entry(page, "AL-003").getByRole("button", { name: "Acknowledged" })).toBeDisabled();
  await expectNoHorizontalOverflow(page);
});

test("AL-001: details, cancel changes nothing, confirm 3 → 2, fault and delay unchanged, persists", async ({ page }) => {
  await expect(bell(page)).toHaveAccessibleName("Alerts, 3 unacknowledged in this context");

  await entry(page, "AL-001").getByRole("button", { name: "View Details for AL-001" }).click();
  await expect(page).toHaveURL(/\/alerts\?alert=AL-001$/);
  const drawer = page.getByRole("dialog", { name: "Hydraulic press M04 fault detected" });
  await expect(drawer).toContainText("M04 (Hydraulic Press): Fault");
  await expect(drawer).toContainText("WO-102 (Chassis): Delayed");

  await drawer.getByRole("button", { name: "Acknowledge Alert" }).click();
  const confirm = page.getByRole("dialog", { name: "Acknowledge AL-001?" });
  await expect(confirm).toContainText("does not resolve");
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await expect(confirm).toBeHidden();
  await expect(bell(page)).toHaveAccessibleName("Alerts, 3 unacknowledged in this context");

  await drawer.getByRole("button", { name: "Acknowledge Alert" }).click();
  await page.getByRole("button", { name: "Confirm Acknowledgement" }).click();
  await expect(page.getByRole("list", { name: "Notifications" })).toContainText("AL-001 acknowledged");
  await expect(bell(page)).toHaveAccessibleName("Alerts, 2 unacknowledged in this context");
  await expect(drawer).toContainText("Acknowledged 22 Dec, 6:00 PM by Demo supervisor");
  await expect(drawer.getByRole("button", { name: "Acknowledged" })).toBeDisabled();
  // Acknowledgement records review only: the fault and the delay are still there.
  await expect(drawer).toContainText("M04 (Hydraulic Press): Fault");
  await expect(drawer).toContainText("WO-102 (Chassis): Delayed");

  await drawer.getByRole("button", { name: "Close" }).first().click();
  await expect(page).toHaveURL(/\/alerts$/);
  await page.reload();
  await expect(bell(page)).toHaveAccessibleName("Alerts, 2 unacknowledged in this context");
  await expect.poll(() => entryIds(page)).toEqual(["AL-002", "AL-004", "AL-001", "AL-003"]);
  await expect(entry(page, "AL-001").getByRole("button", { name: "Acknowledged" })).toBeDisabled();

  await page.goto("/machines?machine=M04");
  await expect(page.getByRole("dialog", { name: "Hydraulic Press" })).toContainText("Fault");
  await page.goto("/work-orders/WO-102");
  await expect(page.getByRole("region", { name: "Order overview" })).toContainText("Delayed");
});

test("filters mirror the URL, show no-results and clear; empty date has a true empty state", async ({ page }) => {
  await chooseOption(page.getByRole("combobox", { name: "Severity" }), "High");
  await expect.poll(() => entryIds(page)).toEqual(["AL-002", "AL-004"]);
  await chooseOption(page.getByRole("combobox", { name: "Acknowledgement status" }), "acknowledged");
  await expect(page.getByText("No alerts match")).toBeVisible();
  await expect(page).toHaveURL(/severity=High&status=acknowledged/);
  await page.getByRole("button", { name: "Clear filters" }).first().click();
  await expect.poll(() => entryIds(page)).toHaveLength(4);

  await page.goto("/alerts?date=2026-12-21");
  await expect(page.getByText("No alerts in this context")).toBeVisible();
});

test("drawer links open the machine and order; deep links from the dashboard and machine drawer", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "View AL-002 details" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/alerts\?alert=AL-002$/);
  const drawer = page.getByRole("dialog", { name: /WO-102/ });
  await expect(drawer).toBeVisible();
  await drawer.getByRole("link", { name: "View Work Order" }).click();
  await expect(page).toHaveURL(/\/work-orders\/WO-102$/);

  await page.goto("/machines?machine=M04");
  await page.getByRole("link", { name: /View AL-001 in Alerts/ }).click();
  await expect(page).toHaveURL(/\/alerts\?alert=AL-001$/);
  const al001 = page.getByRole("dialog", { name: "Hydraulic press M04 fault detected" });
  await al001.getByRole("link", { name: "Inspect Machine" }).click();
  await expect(page).toHaveURL(/\/machines\?machine=M04$/);
  await expect(page.getByRole("dialog", { name: "Hydraulic Press" })).toBeVisible();
});

test("browser back closes the drawer; out-of-scope and unknown alerts are explained", async ({ page }) => {
  await entry(page, "AL-004").getByRole("button", { name: "View Details for AL-004" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/alerts$/);
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.goto("/alerts?plant=PA&alert=AL-001");
  await page.getByRole("link", { name: "Switch filters to this context" }).click();
  await expect(page).toHaveURL(/plant=PB/);
  await expect(page.getByRole("dialog", { name: "Hydraulic press M04 fault detected" })).toBeVisible();

  await page.goto("/alerts?alert=AL-999");
  await expect(page.getByRole("dialog", { name: "Alert not found" })).toBeVisible();
});

test("list, drawer and confirmation fit at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/alerts");
  await expectNoHorizontalOverflow(page);
  await page.goto("/alerts?alert=AL-001");
  await page.getByRole("button", { name: "Acknowledge Alert" }).click();
  await expect(page.getByRole("dialog", { name: "Acknowledge AL-001?" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("alerts table fits its container from 1440px", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "Width-specific check; runs once.");
  for (const width of [1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/alerts");
    await expect(page.locator("main table").first()).toBeVisible();
    const excess = await page.locator("main table").first().evaluate((table) => table.parentElement!.scrollWidth - table.parentElement!.clientWidth);
    expect(excess, `/alerts at ${width}px`).toBeLessThanOrEqual(1);
  }
});
