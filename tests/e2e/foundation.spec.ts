import { expect, test, type Page } from "@playwright/test";

const shells = [
  { path: "/", title: "Production Dashboard", short: "Dashboard", nav: "Dashboard" },
  { path: "/machines", title: "Machine Overview", short: "Machines", nav: "Machines" },
  { path: "/work-orders", title: "Work Order Management", short: "Work Orders", nav: "Work Orders" },
  { path: "/work-orders/WO-102", title: "WO-102 · Chassis", short: "WO-102 · Chassis", nav: "Work Orders" },
  { path: "/alerts", title: "Alerts & Exceptions", short: "Alerts", nav: "Alerts" },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, "page should not scroll horizontally").toBeLessThanOrEqual(clientWidth);
}

function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

for (const shell of shells) {
  test(`route shell ${shell.path} renders one h1, active nav and no overflow`, async ({ page }, testInfo) => {
    const errors = collectConsoleErrors(page);
    await page.goto(shell.path);
    // Below 768px the header shows the short title from the approved mobile frames.
    const mobile = testInfo.project.name.startsWith("mobile");

    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(mobile ? shell.short : shell.title);
    await expect(page.getByRole("main")).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: new RegExp(`^${shell.nav}`) }),
    ).toHaveAttribute("aria-current", "page");
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });
}

test("unknown work-order ID shows the not-found state", async ({ page }) => {
  await page.goto("/work-orders/WO-999");
  await expect(page.getByRole("heading", { level: 1, name: "Page or record not found" })).toBeVisible();
});

test("dev-only component review page is not served in production", async ({ page }) => {
  const response = await page.goto("/dev/components");
  expect(response?.status()).toBe(404);
});

test("skip link is the first focusable element and moves focus to main", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
});

test("no horizontal overflow at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const shell of shells) {
    await page.goto(shell.path);
    await expectNoHorizontalOverflow(page);
  }
});
