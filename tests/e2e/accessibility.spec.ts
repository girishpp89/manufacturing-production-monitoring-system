import { expect, test, type Page } from "@playwright/test";
import { chooseOption } from "./support/select";
import { auditAccessibilityTree, auditContrast, auditDom, auditFocusOrder, auditTargetSize } from "./support/audit";
import { clearDemoStorage } from "./support/storage";

// Phase 9: automated accessibility sweep of every screen, drawer and dialog in all three
// viewport projects (names, headings, ARIA references, contrast, target size, focus).

interface Scenario {
  name: string;
  path: string;
  /** Opens an overlay after load. */
  open?: (page: Page) => Promise<void>;
}

const visibleButton = (page: Page, name: string) => page.getByRole("button", { name }).filter({ visible: true }).first();

const SCENARIOS: Scenario[] = [
  { name: "dashboard", path: "/" },
  { name: "dashboard, 21 Dec Plant B", path: "/?plant=PB&date=2026-12-21" },
  { name: "machine drawer", path: "/?machine=M04" },
  { name: "machines", path: "/machines" },
  { name: "machines, no results", path: "/machines?q=zzz" },
  { name: "work orders", path: "/work-orders" },
  { name: "work orders, no results", path: "/work-orders?q=zzz" },
  { name: "work-order detail", path: "/work-orders/WO-102" },
  {
    name: "update status dialog with error",
    path: "/work-orders/WO-106",
    open: async (page) => {
      await visibleButton(page, "Update Status").click();
      const dialog = page.getByRole("dialog", { name: "Update Work Order Status" });
      await chooseOption(dialog.getByRole("combobox", { name: "New Status" }), "Delayed");
      await dialog.getByRole("button", { name: "Save Changes" }).click();
      await expect(dialog.getByText(/reason/i).first()).toBeVisible();
    },
  },
  { name: "work order not found", path: "/work-orders/WO-999" },
  { name: "alerts", path: "/alerts" },
  { name: "alerts, empty date", path: "/alerts?date=2026-12-21" },
  { name: "alert drawer", path: "/alerts?alert=AL-001" },
  {
    name: "acknowledge dialog",
    path: "/alerts?alert=AL-001",
    open: async (page) => {
      await page.getByRole("button", { name: "Acknowledge Alert" }).click();
      await expect(page.getByRole("dialog", { name: "Acknowledge AL-001?" })).toBeVisible();
    },
  },
  { name: "page not found", path: "/does-not-exist" },
  {
    name: "log out dialog",
    path: "/",
    open: async (page) => {
      // Sidebar (≥1280px), rail (768–1279px) or the phone header's account button.
      await page.getByRole("button", { name: /^(Log out|Log out \(Shift Supervisor\)|Account: Shift Supervisor)$/ }).filter({ visible: true }).first().click();
      await expect(page.getByRole("dialog", { name: "Log out of ProdMon OS?" })).toBeVisible();
    },
  },
];

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await clearDemoStorage(page);
});

for (const scenario of SCENARIOS) {
  test(`audit: ${scenario.name}`, async ({ page }) => {
    await page.goto(scenario.path);
    await expect(page.locator("main h1, dialog[open] h2").first()).toBeVisible();
    // Wait for client views (Suspense) to replace their skeletons.
    await expect(page.locator('[role="status"][aria-busy="true"]')).toHaveCount(0);
    await scenario.open?.(page);

    const issues = {
      tree: await auditAccessibilityTree(page),
      dom: await auditDom(page),
      contrast: await auditContrast(page),
      targets: await auditTargetSize(page),
    };
    expect(issues).toEqual({ tree: [], dom: [], contrast: [], targets: [] });
  });
}

for (const path of ["/", "/machines", "/work-orders", "/work-orders/WO-102", "/alerts"]) {
  test(`keyboard: every focus stop on ${path} is visible and not obscured`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('[role="status"][aria-busy="true"]')).toHaveCount(0);
    expect(await auditFocusOrder(page)).toEqual([]);
  });
}

// The audits must be able to fail: plant known defects and expect each check to report them.
test("audit self-check: planted defects are reported", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "Checks the checker; runs once.");
  await page.goto("/machines");
  await expect(page.locator('[role="status"][aria-busy="true"]')).toHaveCount(0);
  await page.evaluate(() => {
    const main = document.querySelector("main")!;
    main.insertAdjacentHTML(
      "afterbegin",
      `<div id="planted">
         <p style="color:#cbd5e1;background:#fff">Low contrast text</p>
         <button style="width:16px;height:16px;padding:0"></button>
         <a href="#x" style="display:inline-block;outline:none" onfocus="this.style.outline='none'">No ring</a>
         <span id="dup"></span><span id="dup"></span>
         <svg width="120" height="30"><rect width="120" height="30" style="fill:#0F766E"></rect><text x="4" y="20" style="fill:#115E59;font-size:12px">SVG low</text></svg>
       </div>`,
    );
    main.insertAdjacentHTML("beforeend", "<h6>Skipped level</h6>");
    const style = document.createElement("style");
    style.textContent = "#planted a:focus-visible{outline:none!important;box-shadow:none!important}";
    document.head.append(style);
  });

  expect(await auditContrast(page)).toEqual(expect.arrayContaining([expect.stringContaining('"Low contrast text"'), expect.stringContaining('"SVG low"')]));
  expect(await auditTargetSize(page)).toEqual(expect.arrayContaining([expect.stringMatching(/^16×16/)]));
  expect(await auditDom(page)).toContain('duplicate id "dup" ×2');
  const tree = await auditAccessibilityTree(page);
  expect(tree).toContain("unnamed button");
  expect(tree.some((issue) => issue.startsWith("heading level skips"))).toBe(true);
  expect(await auditFocusOrder(page, 8)).toEqual(expect.arrayContaining([expect.stringContaining("No ring")]));
});

/**
 * Tabs `count` times and checks focus never reaches page content behind the modal. A native
 * modal <dialog> lets Tab pass to the browser's own UI (activeElement is then <body>) before
 * coming back; that is expected and is not content behind the dialog.
 */
async function focusStaysInDialog(page: Page, count: number, key = "Tab") {
  for (let i = 0; i < count; i++) {
    await page.keyboard.press(key);
    const inside = await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest("dialog[open]"));
    if (!inside) return false;
  }
  return true;
}

test.describe("keyboard-only flows", () => {
  test("acknowledge from the Alerts list: focus is trapped, then returns to the row's View Details", async ({ page }) => {
    await page.goto("/alerts");
    await page.getByRole("button", { name: "Acknowledge AL-001" }).filter({ visible: true }).focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Acknowledge AL-001?" });
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    expect(await focusStaysInDialog(page, 6)).toBe(true);
    expect(await focusStaysInDialog(page, 6, "Shift+Tab")).toBe(true);
    await dialog.getByRole("button", { name: "Confirm Acknowledgement" }).focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "View Details for AL-001" }).filter({ visible: true })).toBeFocused();
  });

  test("acknowledge inside the drawer: focus returns to the drawer, not the page", async ({ page }) => {
    await page.goto("/alerts?alert=AL-002");
    const drawer = page.getByRole("dialog", { name: "WO-102 is overdue" });
    await drawer.getByRole("button", { name: "Acknowledge Alert" }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Confirm Acknowledgement" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: "Acknowledge AL-002?" })).toBeHidden();
    await expect(drawer.getByRole("heading", { name: "WO-102 is overdue" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
  });

  test("acknowledge on the dashboard: the alert leaves the list and focus moves to main, not <body>", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Acknowledge AL-001" }).filter({ visible: true }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Confirm Acknowledgement" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("update a work order with the keyboard only; focus returns to Update Status", async ({ page }) => {
    await page.goto("/work-orders/WO-106");
    const trigger = page.getByRole("button", { name: "Update Status" }).filter({ visible: true }).first();
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Update Work Order Status" });
    // Keyboard-only selection in the themed select: open, type-ahead to "Delayed", Enter.
    const status = dialog.getByRole("combobox", { name: "New Status" });
    await status.focus();
    await page.keyboard.press("ArrowDown");
    await expect(status).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("d");
    await page.keyboard.press("Enter");
    await expect(status).toHaveAttribute("data-value", "Delayed");
    await expect(status).toBeFocused();
    await dialog.getByRole("textbox", { name: /Delay Reason/ }).focus();
    await page.keyboard.type("Fixture change-over overran");
    await dialog.getByRole("button", { name: "Save Changes" }).focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("list", { name: "Notifications" })).toContainText("WO-106 is now Delayed");
    await expect(trigger).toBeFocused();
  });

  test("sortable headers work from the keyboard and expose aria-sort", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "The table is shown from 1280px.");
    await page.goto("/work-orders");
    const header = page.getByRole("columnheader", { name: /Due/ });
    await header.getByRole("button").focus();
    await page.keyboard.press("Enter");
    await expect(header).toHaveAttribute("aria-sort", "ascending");
    await page.keyboard.press("Space");
    await expect(header).toHaveAttribute("aria-sort", "descending");
  });
});
