import { expect, type Locator } from "@playwright/test";

/**
 * Chooses an option of the themed Select (components/ui/Select.tsx) by its value, the way a
 * user does: open the list, click the option. Replaces Playwright's selectOption, which
 * only works on native <select> elements.
 */
export async function chooseOption(combobox: Locator, value: string) {
  await combobox.click();
  await expect(combobox).toHaveAttribute("aria-expanded", "true");
  const listId = await combobox.getAttribute("aria-controls");
  await combobox.page().locator(`[id="${listId}"] [role="option"][data-value="${value}"]`).click();
  await expect(combobox).toHaveAttribute("data-value", value);
}
