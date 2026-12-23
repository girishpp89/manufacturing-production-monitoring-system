import { expect, type Page } from "@playwright/test";
import { chooseOption } from "./select";

/** Values for the global filters drawer; "" selects "All". */
export interface FilterChoice {
  plant?: string;
  shift?: string;
  date?: string;
  /** Start from the defaults (the drawer's Reset) before applying the other choices. */
  reset?: boolean;
}

/** Opens the header's Filters drawer, stages the choices and applies them. */
export async function applyGlobalFilters(page: Page, choice: FilterChoice) {
  await page.getByRole("button", { name: /^Filters/ }).click();
  const drawer = page.getByRole("dialog", { name: "Filters" });
  await expect(drawer).toBeVisible();
  if (choice.reset) await drawer.getByRole("button", { name: "Reset" }).click();
  if (choice.plant !== undefined) await chooseOption(drawer.getByRole("combobox", { name: "Plant" }), choice.plant);
  if (choice.shift !== undefined) await chooseOption(drawer.getByRole("combobox", { name: /Shift/ }), choice.shift);
  if (choice.date !== undefined) await chooseOption(drawer.getByRole("combobox", { name: /Production date/ }), choice.date);
  await drawer.getByRole("button", { name: "Apply filters" }).click();
  await expect(drawer).toBeHidden();
}
