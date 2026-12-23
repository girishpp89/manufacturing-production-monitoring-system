import { expect, test, type Page } from "@playwright/test";
import { auditAccessibilityTree, auditContrast, auditDom, auditFocusOrder, auditTargetSize } from "./support/audit";
import { ONBOARDING_SEEN } from "./support/storage";

// Demo sign-in and Log out. These tests start signed out (the config signs every other test in).
// Signed out, but with the first-run tour already seen (its welcome is covered in onboarding.spec.ts).
test.use({ storageState: { cookies: [], origins: [{ origin: "http://localhost:3100", localStorage: [ONBOARDING_SEEN] }] } });

const username = (page: Page) => page.getByRole("textbox", { name: /Username/ });
const password = (page: Page) => page.locator("input[name=password]");

async function signIn(page: Page) {
  await username(page).fill("supervisor");
  await password(page).fill("Shift@2026");
  await page.getByRole("button", { name: "Sign in" }).click();
}

const logoutTrigger = (page: Page) =>
  page.getByRole("button", { name: /^(Log out|Log out \(Shift Supervisor\)|Account: Shift Supervisor)$/ }).filter({ visible: true }).first();

test("a signed-out deep link goes to sign in, then back to the same page and filters", async ({ page }) => {
  await page.goto("/alerts?date=2026-12-21");
  await expect(page).toHaveURL(/\/login\?next=%2Falerts%3Fdate%3D2026-12-21$/);
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
  // No console navigation on the sign-in page.
  await expect(page.getByRole("navigation", { name: "Primary" })).toHaveCount(0);

  await signIn(page);
  await expect(page).toHaveURL(/\/alerts\?date=2026-12-21$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Alerts/);
});

test("empty and wrong credentials are explained and nothing is signed in", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Enter your username.")).toBeVisible();
  await expect(page.getByText("Enter your password.")).toBeVisible();
  await expect(username(page)).toBeFocused();

  await username(page).fill("supervisor");
  await password(page).fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  // (Next.js adds its own empty role="alert" route announcer, so filter by text.)
  await expect(page.getByRole("alert").filter({ hasText: "Username or password is incorrect" })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/machines");
  await expect(page).toHaveURL(/\/login\?next=%2Fmachines$/);
});

test("the demo credentials popover fills the form; /login while signed in goes to the console", async ({ page }) => {
  await page.goto("/login");
  const trigger = page.getByRole("button", { name: "Demo credentials" });
  const hint = page.getByRole("group", { name: "Demo credentials" });
  await expect(hint).toBeHidden();
  // Hover shows it, and it stays open while the pointer moves into it.
  await trigger.hover();
  await expect(hint).toBeVisible();
  await hint.hover();
  await page.waitForTimeout(400);
  await expect(hint).toBeVisible();
  await expect(hint).toContainText("supervisor");
  await expect(hint).toContainText("Shift@2026");
  await hint.getByRole("button", { name: "Fill in demo credentials" }).click();
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Dashboard");

  await page.goto("/login");
  await expect(page).toHaveURL(/\/$/);
});

test("Log out: cancel keeps the session; confirm signs out, keeps demo edits and locks the console", async ({ page }) => {
  await page.goto("/login");
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Dashboard");
  await page.evaluate(() => window.localStorage.setItem("prodmon-os:demo-overrides", '{"marker":true}'));

  await logoutTrigger(page).click();
  const dialog = page.getByRole("dialog", { name: "Log out of ProdMon OS?" });
  await expect(dialog).toContainText("Shift Supervisor");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await page.goto("/machines");
  await expect(page).toHaveURL(/\/machines$/);

  await logoutTrigger(page).click();
  await page.getByRole("dialog", { name: "Log out of ProdMon OS?" }).getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login\?signedOut=1$/);
  const notice = page.getByText("You have signed out. Your demo edits are kept.");
  await expect(notice).toBeVisible();
  expect(await page.evaluate(() => window.localStorage.getItem("prodmon-os:demo-overrides"))).toBe('{"marker":true}');

  // The confirmation hides itself after a few seconds and the flag leaves the address.
  await expect(notice).toBeHidden({ timeout: 8000 });
  await expect(page).toHaveURL(/\/login$/);

  // Back must not show the console again.
  await page.goBack();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/work-orders/WO-102");
  await expect(page).toHaveURL(/\/login\?next=%2Fwork-orders%2FWO-102$/);
});

test("signed in, an unknown work order still returns a real 404", async ({ page }) => {
  await page.goto("/login");
  await signIn(page);
  await expect(page).toHaveURL(/\/$/);
  const response = await page.goto("/work-orders/WO-999");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Page or record not found" })).toBeVisible();
});

test("sign-in page: accessibility audits, keyboard focus and no overflow from 320px", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Enter your username.")).toBeVisible();
  const issues = {
    tree: await auditAccessibilityTree(page),
    dom: await auditDom(page),
    contrast: await auditContrast(page),
    targets: await auditTargetSize(page),
    focus: await auditFocusOrder(page),
  };
  expect(issues).toEqual({ tree: [], dom: [], contrast: [], targets: [], focus: [] });

  // With the credentials popover open (tap/click), the same audits pass.
  await page.getByRole("button", { name: "Demo credentials" }).click();
  await expect(page.getByRole("group", { name: "Demo credentials" })).toBeVisible();
  expect({ contrast: await auditContrast(page), targets: await auditTargetSize(page), dom: await auditDom(page) }).toEqual({ contrast: [], targets: [], dom: [] });

  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `horizontal overflow at ${width}px`).toBe(0);
  }
});
