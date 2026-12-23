import { expect, test, type Page } from "@playwright/test";
import { chooseOption } from "./support/select";
import { clearDemoStorage } from "./support/storage";

// Phase 6: machine overview and inspection on the production build (CLAUDE.md §14 flow 3, §9.2).

const cards = (page: Page) => page.locator("li[data-machine-id]");
const summary = (page: Page) => page.locator('dl[aria-label="Machine summary"]');

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/machines");
  await clearDemoStorage(page);
  await page.reload();
});

test("summary and cards follow the baseline, exceptions first", async ({ page }, testInfo) => {
  await expect(summary(page)).toContainText("4/6");
  await expect(summary(page)).toContainText("66.67% available");
  await expect(summary(page)).toContainText("M04 · action required");
  if (testInfo.project.name.startsWith("mobile")) {
    await expect(summary(page)).toContainText("1 Maint. · 1 Idle");
  } else {
    await expect(summary(page).getByText("M01, M02, M06")).toBeVisible();
  }
  await expect(page.getByText("Showing 6 of 6 machines")).toBeVisible();
  await expect(cards(page)).toHaveCount(6);
  const ids = await cards(page).evaluateAll((items) => items.map((li) => li.getAttribute("data-machine-id")));
  expect(ids).toEqual(["M04", "M05", "M03", "M01", "M02", "M06"]);
  await expect(cards(page).first()).toContainText("Order WO-102 · Alert AL-001");
  await expectNoHorizontalOverflow(page);
});

test("search, line and status filters combine, survive reload and clear", async ({ page }) => {
  await page.getByRole("searchbox", { name: "Search by machine ID or name" }).fill("station");
  await expect(page.getByText("Showing 3 of 6 machines")).toBeVisible();
  await chooseOption(page.getByRole("combobox", { name: "Production line" }), "B-L1");
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).first()).toHaveAttribute("data-machine-id", "M05");
  await expect(page).toHaveURL(/q=station/);
  await expect(page).toHaveURL(/line=B-L1/);

  await page.reload();
  await expect(cards(page)).toHaveCount(1);

  await chooseOption(page.getByRole("combobox", { name: "Machine status" }), "Running");
  await expect(page.getByText("No machines match")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(cards(page)).toHaveCount(6);
  await expect(page).toHaveURL(/\/machines$/);
});

test("global filters rescope the list (Plant B, Shift A)", async ({ page }) => {
  await page.goto("/machines?plant=PB");
  await expect(summary(page)).toContainText("1/3");
  await expect(cards(page)).toHaveCount(3);
  await page.goto("/machines?shift=S1");
  // Shift A snapshot: M03 was Running at 2 PM.
  await expect(page.locator('li[data-machine-id="M03"]')).toContainText("Running");
});

test("M04 inspection from a card: keyboard, linked records, focus return and Back", async ({ page }) => {
  const inspect = page.getByRole("button", { name: "Inspect Fault M04 Hydraulic Press" });
  await inspect.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/machines\?machine=M04$/);

  const drawer = page.getByRole("dialog", { name: "Hydraulic Press" });
  await expect(drawer).toContainText("Hydraulic pressure fault; inspection required");
  await expect(drawer.getByRole("link", { name: /Open WO-102/ })).toBeVisible();
  await expect(drawer.getByRole("link", { name: /View AL-001 in Alerts/ })).toBeVisible();
  await expect(drawer.getByRole("button", { name: /start|stop|restart|reset/i })).toHaveCount(0);

  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(page).toHaveURL(/\/machines$/);
  await expect(inspect).toBeFocused();

  // Tapping anywhere on the card opens the same drawer; Back closes it.
  await page.locator('li[data-machine-id="M04"]').click({ position: { x: 24, y: 24 } });
  await expect(drawer).toBeVisible();
  await page.goBack();
  await expect(drawer).toBeHidden();
  await expect(page).toHaveURL(/\/machines$/);
});

test("following a linked order and going Back restores the list filters and the drawer", async ({ page }) => {
  await page.goto("/machines?shift=S2&q=press");
  await page.getByRole("button", { name: "Inspect Fault M04 Hydraulic Press" }).click();
  const drawer = page.getByRole("dialog", { name: "Hydraulic Press" });
  // Cross-shift context is stated, not switched: the order WO-102 belongs to Shift A.
  await expect(drawer).toContainText("Shift A");
  await drawer.getByRole("link", { name: /Open WO-102/ }).click();
  await expect(page).toHaveURL(/\/work-orders\/WO-102\?shift=S2$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/machines\?shift=S2&q=press&machine=M04$/);
  await expect(drawer).toBeVisible();
  await expect(page.getByRole("searchbox", { name: "Search by machine ID or name" })).toHaveValue("press");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/machines\?shift=S2&q=press$/);
});

test("no horizontal overflow at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.reload();
  await expect(cards(page)).toHaveCount(6);
  await expectNoHorizontalOverflow(page);
});
