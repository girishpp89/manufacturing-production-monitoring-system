/*
 * First-run walkthrough for the Shift Supervisor: the steps of the guided tour and whether
 * this browser has already seen it. Orientation only: the tour never changes data,
 * filters or alert state. Storage access is guarded; if it fails, the welcome dialog just
 * shows again on the next load (it isn't critical, so no error is shown).
 */

export const ONBOARDING_STORAGE_KEY = "prodmon-os:onboarding:v1";

export type OnboardingState = "done" | "dismissed";

export interface TourStep {
  id: string;
  /** CSS selector of the element to highlight (first visible match); null for a centred card. */
  target: string | null;
  title: string;
  body: string;
}

export const TOUR_STEPS: readonly TourStep[] = [
  {
    id: "welcome",
    target: null,
    title: "Your shift at a glance",
    body:
      "ProdMon OS shows one production shift, exceptions first: what is behind plan, overdue, faulted or rejected. " +
      "It uses fictional demo data for 22 December 2026, and your updates are saved in this browser only.",
  },
  {
    id: "filters",
    target: '[data-tour="filters"]',
    title: "Choose plant, shift and date",
    body: "Filters sets the plant, shift and production date for every page. Pick your choices, then select Apply filters.",
  },
  {
    id: "snapshot",
    target: 'section[aria-labelledby="snapshot-title"]',
    title: "Start with the exceptions",
    body:
      "Production shortfall, overdue orders, machine availability and quality rejection come first. " +
      "Select Review on a card to open the matching list.",
  },
  {
    id: "alerts",
    target: 'section[aria-labelledby="priority-alerts-title"]',
    title: "Review priority alerts",
    body:
      "The most severe unacknowledged alerts are listed here. Acknowledge records that you have reviewed an alert; " +
      "it does not resolve the fault or delay.",
  },
  {
    id: "orders",
    target: 'section[aria-labelledby="recent-orders-title"]',
    title: "Act on work orders",
    body:
      "Orders are ranked by urgency. View Details opens an order, where you can update its status or record a delay reason.",
  },
  {
    id: "floor",
    target: 'section[aria-labelledby="floor-title"]',
    title: "Inspect machines",
    body: "The floor diagram shows every machine by line. Select one, for example M04 in Fault, to see its condition and linked order.",
  },
  {
    id: "navigation",
    target: 'nav[aria-label="Primary"] ul',
    title: "Go to the full lists",
    body:
      "Machines, Work Orders and Alerts hold the complete lists with search, filters and sorting. " +
      "The bell shows how many alerts are unacknowledged for your filters.",
  },
  {
    id: "help",
    target: '[data-tour="help"]',
    title: "Replay this tour any time",
    body: "Select Help to take this tour again. You're ready to start your shift.",
  },
];

/* Shared store, so every subscriber (welcome dialog, tour) sees a change at once. The
 * in-memory value also covers browsers where localStorage is unavailable: the welcome
 * then shows once per page load instead of on every render. */
let sessionState: OnboardingState | null = null;
const listeners = new Set<() => void>();

export function subscribeOnboarding(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getOnboardingSnapshot(): OnboardingState | null {
  return sessionState ?? readOnboarding();
}

export function markOnboarding(state: OnboardingState): void {
  sessionState = state;
  writeOnboarding(state);
  listeners.forEach((listener) => listener());
}

/** Test helper: forget the in-memory state (localStorage is cleared separately). */
export function resetOnboardingSession(): void {
  sessionState = null;
}

export function readOnboarding(): OnboardingState | null {
  try {
    const value = window.localStorage.getItem(ONBOARDING_STORAGE_KEY);
    return value === "done" || value === "dismissed" ? value : null;
  } catch {
    return null;
  }
}

export function writeOnboarding(state: OnboardingState): void {
  try {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, state);
  } catch {
    // Storage unavailable: the welcome shows again next time, which is harmless.
  }
}
