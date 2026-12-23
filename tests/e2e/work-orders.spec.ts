import { expect, test, type Page } from "@playwright/test";
import { chooseOption } from "./support/select";
import { clearDemoStorage } from "./support/storage";

// Phase 7: work-order list, detail and the status-update flow on the production build
// (CLAUDE.md §14 flows 4–5, 7).

/** Visible buttons only: the header holds the actions from 768px, a bottom bar below. */
const visibleButton = (page: Page, name: string) => page.getByRole("button", { name }).filter({ visible: true }).first();
const rows = (page: Page) => page.locator("[data-order-id]").filter({ visible: true });
const rowIds = (page: Page) => rows(page).evaluateAll((items) => items.map((item) => item.getAttribute("data-order-id")));

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/work-orders");
  await clearDemoStorage(page, { session: true });
  await page.reload();
});

test("list: urgency order, summary, pagination and no overflow", async ({ page }) => {
  await expect(page.locator('dl[aria-label="Work order summary"]')).toContainText("1 Delayed · 1 Running");
  await expect.poll(() => rowIds(page)).toEqual(["WO-102", "WO-106", "WO-101", "WO-103", "WO-104", "WO-105"]);
  await expect(page.getByText("Showing 1–6 of 8 work orders")).toBeVisible();
  await page.getByRole("button", { name: "Page 2" }).click();
  await expect.poll(() => rowIds(page)).toEqual(["WO-107", "WO-108"]);
  await expect(page.getByRole("button", { name: "Next" })).toBeDisabled();
  await expectNoHorizontalOverflow(page);
});

test("search, filter and sort; detail and Back to Work Orders restore the list", async ({ page }) => {
  await page.getByRole("searchbox", { name: "Search by work order ID or product" }).fill("wo-10");
  await chooseOption(page.getByRole("combobox", { name: "Priority" }), "High");
  await expect.poll(() => rowIds(page)).toEqual(["WO-106", "WO-101"]);
  await expect(page).toHaveURL(/q=wo-10/);

  await page.getByRole("link", { name: "View Details for WO-106" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/work-orders\/WO-106$/);
  // Running and overdue at the same time (overdue is a flag, not a status).
  const overview = page.getByRole("region", { name: "Order overview" });
  await expect(overview).toContainText("Running");
  await expect(overview).toContainText("Overdue");

  await page.getByRole("link", { name: "Back to Work Orders" }).click();
  await expect(page).toHaveURL(/\/work-orders\?q=wo-10&priority=High$/);
  await expect.poll(() => rowIds(page)).toEqual(["WO-106", "WO-101"]);
  await expect(page.getByRole("searchbox", { name: "Search by work order ID or product" })).toHaveValue("wo-10");
});

test("dashboard → WO-102 → edit delay reason (validated, cancel, save) → history → persists → list", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "View Details for WO-102" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/work-orders\/WO-102$/);
  const delay = page.getByRole("region", { name: "Current Delay Reason" });
  await expect(delay).toContainText("Hydraulic press M04 fault");

  // Blank reason is rejected with an accessible error.
  await visibleButton(page, "Edit Delay Reason").click();
  const dialog = page.getByRole("dialog", { name: "Edit Delay Reason" });
  const reason = dialog.getByRole("textbox", { name: /Delay Reason/ });
  await expect(reason).toBeFocused();
  await reason.fill("   ");
  await dialog.getByRole("button", { name: "Save Changes" }).click();
  await expect(reason).toHaveAttribute("aria-invalid", "true");
  await expect(dialog).toContainText("Enter a delay reason");

  // Escape discards the draft.
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(delay).toContainText("Hydraulic press M04 fault");

  // Valid save.
  await visibleButton(page, "Edit Delay Reason").click();
  await reason.fill("Awaiting hydraulic seal kit for M04");
  await dialog.getByRole("button", { name: "Save Changes" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("list", { name: "Notifications" })).toContainText("WO-102 delay reason updated");
  await expect(delay).toContainText("Awaiting hydraulic seal kit for M04");
  const latest = page.getByRole("region", { name: /Activity History/ }).locator("li").first();
  await expect(latest).toContainText("Delay reason updated");
  await expect(latest).toContainText("Previous reason: Hydraulic press M04 fault");
  await expect(page.getByRole("region", { name: "Order overview" })).toContainText("20 of 80 units (25%)");

  await page.reload();
  await expect(delay).toContainText("Awaiting hydraulic seal kit for M04");

  await page.getByRole("link", { name: "Back to Work Orders" }).click();
  await expect(page).toHaveURL(/\/work-orders$/);
  await expect(rows(page).first()).toContainText("Delayed");
});

test("permitted transitions update every listing; Complete before target is unavailable", async ({ page }) => {
  await page.goto("/work-orders/WO-106");
  await visibleButton(page, "Update Status").click();
  const dialog = page.getByRole("dialog", { name: "Update Work Order Status" });
  const status = dialog.getByRole("combobox", { name: /New Status/ });
  await status.click();
  await expect(page.getByRole("option", { name: "Complete (unavailable)" })).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible(); // Escape closes the list, not the dialog
  await expect(dialog).toContainText("Needs 130 completed units (90 recorded)");
  await chooseOption(status, "Delayed");
  await dialog.getByRole("textbox", { name: /Delay Reason/ }).fill("Die change on A-L1");
  await dialog.getByRole("button", { name: "Save Changes" }).click();
  await expect(page.getByRole("region", { name: "Current Delay Reason" })).toContainText("Die change on A-L1");
  await expect(page.getByRole("region", { name: "Order overview" })).toContainText("90 of 130 units");

  await page.goto("/work-orders");
  await expect(page.locator('dl[aria-label="Work order summary"]')).toContainText("2 Delayed");
  await page.goto("/");
  const active = page.locator('dl[aria-label="Operational snapshot"]');
  await expect(active).toContainText("1 Running · 2 Delayed");
  await expect(active).toContainText("620"); // actual output unchanged

  // Queued → Running on WO-103.
  await page.goto("/work-orders/WO-103");
  await visibleButton(page, "Update Status").click();
  await chooseOption(page.getByRole("combobox", { name: /New Status/ }), "Running");
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page.getByRole("region", { name: "Order overview" })).toContainText("Running");
  await expect(page.getByRole("region", { name: "Order overview" })).toContainText("0 of 60 units");
});

test("dashboard overdue link opens the exceptions preset", async ({ page }) => {
  await page.goto("/");
  await page.locator('dl[aria-label="Operational snapshot"]').getByRole("link", { name: /Review/ }).click();
  await expect(page).toHaveURL(/\/work-orders\?view=exceptions$/);
  await expect.poll(() => rowIds(page)).toEqual(["WO-102", "WO-106"]);
  await expect(page.getByText("Overdue & delayed only")).toBeVisible();
});

test("an order outside the filters is labelled with an explicit switch; unknown IDs are not found", async ({ page }) => {
  await page.goto("/work-orders/WO-201");
  const note = page.getByRole("note");
  await expect(note).toContainText("WO-201 belongs to Plant A · Shift A · 20 December 2026");
  await note.getByRole("link", { name: "Switch filters to this context" }).click();
  await expect(page).toHaveURL(/\/work-orders\/WO-201\?plant=PA&shift=S1&date=2026-12-20$/);
  await expect(page.getByRole("note")).toHaveCount(0);

  await page.goto("/work-orders/WO-999");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/not found/i);
});

test("detail and dialog fit at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/work-orders/WO-102");
  await expectNoHorizontalOverflow(page);
  await visibleButton(page, "Update Status").click();
  await expect(page.getByRole("dialog", { name: "Update Work Order Status" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("desktop tables fit their containers from 1280px (no clipped or scrolling columns)", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "Width-specific check; runs once.");
  for (const width of [1280, 1366, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/work-orders"]) {
      await page.goto(path);
      await expect(page.locator("main table").first()).toBeVisible();
      const tooWide = await page.evaluate(() =>
        [...document.querySelectorAll("main table")]
          .filter((table) => table.getClientRects().length > 0)
          .map((table) => table.parentElement!.scrollWidth - table.parentElement!.clientWidth)
          .filter((excess) => excess > 1),
      );
      expect(tooWide, `${path} at ${width}px`).toEqual([]);
    }
  }
});
