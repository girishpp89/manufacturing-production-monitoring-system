import type { UserEvent } from "@testing-library/user-event";

/** Opens a themed Select (components/ui/Select.tsx) and returns its listbox element. */
export async function openSelect(user: UserEvent, combobox: HTMLElement): Promise<HTMLElement> {
  if (combobox.getAttribute("aria-expanded") !== "true") await user.click(combobox);
  const list = document.getElementById(combobox.getAttribute("aria-controls") ?? "");
  if (!list) throw new Error("listbox did not open");
  return list;
}

/** Chooses an option of a themed Select by value (replaces user.selectOptions for native selects). */
export async function pickOption(user: UserEvent, combobox: HTMLElement, value: string) {
  const list = await openSelect(user, combobox);
  const option = [...list.querySelectorAll<HTMLElement>('[role="option"]')].find((el) => el.dataset.value === value);
  if (!option) throw new Error(`no option with value "${value}"`);
  await user.click(option);
}
