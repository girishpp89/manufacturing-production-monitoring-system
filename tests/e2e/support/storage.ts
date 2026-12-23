import type { Page } from "@playwright/test";
import { ONBOARDING_STORAGE_KEY } from "../../../src/lib/onboarding";

/** localStorage entry that marks the first-run tour as seen (set for every test in playwright.config.ts). */
export const ONBOARDING_SEEN = { name: ONBOARDING_STORAGE_KEY, value: "done" };

/**
 * Fresh demo data: clears local edits (and sessionStorage list memory when asked) but keeps
 * the "tour seen" flag, so the welcome dialog doesn't cover the page under test.
 * tests/e2e/onboarding.spec.ts covers the first-run welcome itself.
 */
export async function clearDemoStorage(page: Page, { session = false } = {}) {
  await page.evaluate(
    ({ keep, session }) => {
      for (const key of Object.keys(window.localStorage)) {
        if (key !== keep) window.localStorage.removeItem(key);
      }
      if (session) window.sessionStorage.clear();
    },
    { keep: ONBOARDING_STORAGE_KEY, session },
  );
}
