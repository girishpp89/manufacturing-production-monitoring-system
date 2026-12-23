import { expect, test, type Page } from "@playwright/test";
import { auditAccessibilityTree, auditContrast, auditDom, auditTargetSize } from "./support/audit";
import { ONBOARDING_SEEN } from "./support/storage";
import { ONBOARDING_STORAGE_KEY, TOUR_STEPS } from "../../src/lib/onboarding";

// First-run welcome and guided tour. Signed in (the config's session cookie) but, unlike
// every other spec, without the "tour seen" flag in localStorage.
test.use({
  storageState: {
    cookies: [
      { name: "prodmon-os-session", value: "demo-supervisor-v1", domain: "localhost", path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" },
    ],
    origins: [],
  },
});

const welcome = (page: Page) => page.getByRole("dialog", { name: "Welcome to ProdMon OS" });
const card = (page: Page) => page.locator("[data-tour-card]");
const help = (page: Page) => page.locator('[data-tour="help"]').filter({ visible: true });

/** Card and spotlight geometry for the current step, plus page overflow. */
async function stepGeometry(page: Page) {
  return page.evaluate(() => {
    const rect = (selector: string) => document.querySelector(selector)?.getBoundingClientRect() ?? null;
    const box = rect("[data-tour-card]");
    const spot = rect("[data-tour-spotlight]");
    return {
      cardInView: !!box && box.left >= 0 && box.top >= 0 && box.right <= window.innerWidth + 0.5 && box.bottom <= window.innerHeight + 0.5,
      spotlight: !!spot,
      spotlightVisible: !!spot && spot.bottom > 0 && spot.top < window.innerHeight,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
}

test("first visit: welcome, keyboard tour through every step, focus back on Help, no repeat", async ({ page }) => {
  await page.goto("/");
  await expect(welcome(page)).toBeVisible();
  expect({ tree: await auditAccessibilityTree(page), dom: await auditDom(page), contrast: await auditContrast(page) }).toEqual({
    tree: [],
    dom: [],
    contrast: [],
  });

  await welcome(page).getByRole("button", { name: "Start tour" }).click();
  await expect(welcome(page)).toBeHidden();

  for (const [index, step] of TOUR_STEPS.entries()) {
    await expect(card(page).getByText(`Step ${index + 1} of ${TOUR_STEPS.length}`)).toBeVisible();
    await expect(card(page).getByRole("heading", { name: step.title })).toBeFocused();
    // Let the scroll and the card's glide settle before measuring.
    await page.waitForTimeout(700);
    const geometry = await stepGeometry(page);
    expect(geometry.cardInView, `${step.id}: card on screen`).toBe(true);
    expect(geometry.overflow, `${step.id}: no horizontal overflow`).toBe(0);
    if (step.target) {
      expect(geometry.spotlight, `${step.id}: target highlighted`).toBe(true);
      expect(geometry.spotlightVisible, `${step.id}: target in view`).toBe(true);
    }
    if (index === 1) {
      expect({ contrast: await auditContrast(page), targets: await auditTargetSize(page) }).toEqual({ contrast: [], targets: [] });
    }
    await page.keyboard.press("ArrowRight");
  }

  await expect(card(page)).toHaveCount(0);
  await expect(help(page)).toBeFocused();
  expect(await page.evaluate((key) => window.localStorage.getItem(key), ONBOARDING_STORAGE_KEY)).toBe("done");

  // The page behind is usable again, and the welcome doesn't return.
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(welcome(page)).toBeHidden();
});

test("Not now dismisses the welcome for good; Escape skips a running tour", async ({ page }) => {
  await page.goto("/");
  await welcome(page).getByRole("button", { name: "Not now" }).click();
  await expect(welcome(page)).toBeHidden();
  await page.reload();
  await expect(help(page)).toBeEnabled();
  await page.waitForTimeout(500);
  await expect(welcome(page)).toBeHidden();
  expect(await page.evaluate((key) => window.localStorage.getItem(key), ONBOARDING_STORAGE_KEY)).toBe("dismissed");

  await help(page).click();
  await expect(card(page).getByText("Step 1 of 8")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(card(page).getByText("Step 2 of 8")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card(page)).toHaveCount(0);
  await expect(help(page)).toBeFocused();
  // The tour changed nothing: same filters, same counts.
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "Alerts, 3 unacknowledged in this context" })).toBeVisible();
});

test.describe("tour seen", () => {
  test.use({
    storageState: {
      cookies: [
        { name: "prodmon-os-session", value: "demo-supervisor-v1", domain: "localhost", path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" },
      ],
      origins: [{ origin: "http://localhost:3100", localStorage: [ONBOARDING_SEEN] }],
    },
  });

  test("Help on Machines opens the tour on the Dashboard with the global filters kept", async ({ page }) => {
    await page.goto("/machines?plant=PB");
    await expect(welcome(page)).toBeHidden();
    await help(page).click();
    await expect(page).toHaveURL(/\/\?plant=PB$/);
    await expect(card(page).getByText("Step 1 of 8")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Dashboard/);
  });
});
