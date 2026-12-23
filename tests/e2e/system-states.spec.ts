import { expect, test, type Page } from "@playwright/test";
import { clearDemoStorage } from "./support/storage";

// Phase 9: system states that can be produced deterministically in the production build:
// no JavaScript (loading skeletons + notice), blocked or failing storage, unreadable saved
// data, 200% zoom reflow and reduced motion. Route and root error boundaries are covered
// by unit tests (they need a thrown render error, which the app never produces on purpose).

const KEY = "prodmon-os:demo-overrides";
const bell = (page: Page) => page.getByRole("link", { name: /^Alerts, .* in this context$/ });
const notice = (page: Page, text: string) => page.getByRole("status").filter({ hasText: text });

async function acknowledgeAl001(page: Page) {
  await page.goto("/alerts?alert=AL-001");
  await page.getByRole("button", { name: "Acknowledge Alert" }).click();
  await page.getByRole("button", { name: "Confirm Acknowledgement" }).click();
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  // Streamed page content needs JavaScript to be swapped in, so the route skeleton stays.
  test("pages show their labelled loading skeleton and explain that JavaScript is needed", async ({ page }) => {
    for (const path of ["/", "/machines", "/work-orders", "/alerts"]) {
      await page.goto(path);
      await expect(page.locator('[role="status"][aria-busy="true"]').filter({ visible: true }).first()).toBeVisible();
      // Playwright stops scripts but still parses the page as scripting-enabled, so <noscript>
      // content never renders here; check the notice is in the served HTML instead.
      const html = await (await page.request.get(path)).text();
      expect(html).toMatch(/<noscript><p[^>]*>ProdMon OS needs JavaScript to load the demo data/);
    }
  });
});

test("blocked storage: changes still apply for the visit, the user is told, and nothing survives reload", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Storage is blocked", "SecurityError");
      },
    });
  });
  await page.goto("/alerts");
  await expect(notice(page, "Browser storage isn't available")).toBeVisible();
  await acknowledgeAl001(page);
  await expect(page.getByRole("list", { name: "Notifications" })).toContainText("Recorded for this visit only");
  await expect(bell(page)).toHaveAccessibleName("Alerts, 2 unacknowledged in this context");
  await page.reload();
  await expect(bell(page)).toHaveAccessibleName("Alerts, 3 unacknowledged in this context");
});

test("a failed write keeps the change for this visit and says it was not saved", async ({ page }) => {
  await page.addInitScript((key) => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name: string, value: string) {
      if (name === key) throw new DOMException("Quota exceeded", "QuotaExceededError");
      return setItem.call(this, name, value);
    };
  }, KEY);
  await page.goto("/alerts");
  await expect(notice(page, "Browser storage isn't available")).toHaveCount(0);
  await acknowledgeAl001(page);
  await expect(notice(page, "couldn't be saved in this browser")).toBeAttached();
  await page.keyboard.press("Escape"); // close the drawer; the page behind it is inert while open
  await expect(notice(page, "couldn't be saved in this browser")).toBeVisible();
  await expect(bell(page)).toHaveAccessibleName("Alerts, 2 unacknowledged in this context");
  await page.getByRole("button", { name: "Dismiss storage message" }).click();
  await expect(notice(page, "couldn't be saved in this browser")).toHaveCount(0);
});

test("saved data from another demo version is ignored with a message", async ({ page }) => {
  await page.goto("/");
  await page.evaluate((key) => {
    window.localStorage.setItem(
      key,
      JSON.stringify({ schemaVersion: 1, seedVersion: "0.9", workOrders: {}, alerts: { "AL-001": { acknowledgedAt: "2026-12-22T18:00:00+05:30", acknowledgedBy: "Demo supervisor" } } }),
    );
  }, KEY);
  await page.reload();
  await expect(notice(page, "different version of the demo data")).toBeVisible();
  await expect(bell(page)).toHaveAccessibleName("Alerts, 3 unacknowledged in this context");
  await clearDemoStorage(page);
});

test("reflow: no horizontal scrolling at 320px and at 640px (1280px at 200% zoom)", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "Sets its own widths; runs once.");
  const paths = ["/", "/?machine=M04", "/machines", "/work-orders", "/work-orders/WO-102", "/alerts", "/alerts?alert=AL-001"];
  for (const width of [320, 640]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of paths) {
      await page.goto(path);
      await expect(page.locator('[role="status"][aria-busy="true"]')).toHaveCount(0);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});

test("reduced motion removes transitions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/alerts");
  const duration = await page.getByRole("button", { name: "View Details for AL-001" }).filter({ visible: true }).evaluate((button) => getComputedStyle(button).transitionDuration);
  expect(parseFloat(duration)).toBeLessThanOrEqual(0.00001);
});
