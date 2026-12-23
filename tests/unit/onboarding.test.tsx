import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TourProvider } from "@/components/onboarding/TourProvider";
import { PageHeader } from "@/components/layout/PageHeader";
import { AppDataProvider } from "@/context/AppDataProvider";
import { ONBOARDING_STORAGE_KEY, readOnboarding, resetOnboardingSession, TOUR_STEPS, writeOnboarding } from "@/lib/onboarding";

const nav = vi.hoisted(() => ({
  pathname: "/",
  search: "",
  push: vi.fn<(href: string) => void>(),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
  useRouter: () => ({ push: nav.push, replace: vi.fn(), back: vi.fn(), prefetch: vi.fn(), refresh: vi.fn() }),
}));

beforeEach(() => {
  nav.pathname = "/";
  nav.search = "";
  nav.push.mockReset();
  resetOnboardingSession();
});

afterEach(() => {
  resetOnboardingSession();
});

function Providers({ children }: { children: ReactNode }) {
  return (
    <AppDataProvider>
      <TourProvider>{children}</TourProvider>
    </AppDataProvider>
  );
}

const renderConsole = () => render(<PageHeader title="Production Dashboard" />, { wrapper: Providers });
const welcome = () => screen.findByRole("dialog", { name: "Welcome to ProdMon OS" });
const tourDialog = () => document.querySelector<HTMLDialogElement>("dialog[data-tour-dialog]");

describe("onboarding storage", () => {
  it("reads only the known values and survives unavailable storage", () => {
    expect(readOnboarding()).toBeNull();
    writeOnboarding("dismissed");
    expect(readOnboarding()).toBe("dismissed");
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, "garbage");
    expect(readOnboarding()).toBeNull();

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(() => writeOnboarding("done")).not.toThrow();
    expect(readOnboarding()).toBeNull();
  });

  it("has eight steps with unique ids, a centred first step and the Help button last", () => {
    expect(TOUR_STEPS).toHaveLength(8);
    expect(new Set(TOUR_STEPS.map((step) => step.id)).size).toBe(8);
    expect(TOUR_STEPS[0]?.target).toBeNull();
    expect(TOUR_STEPS.at(-1)?.target).toBe('[data-tour="help"]');
  });
});

describe("first-run welcome", () => {
  it("shows on the first Dashboard visit; Not now stores dismissed and it stays closed", async () => {
    const user = userEvent.setup();
    const { rerender } = renderConsole();
    const dialog = await welcome();
    expect(within(dialog).getByText(/replay it any time/)).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Not now" }));
    expect(screen.queryByRole("dialog", { name: "Welcome to ProdMon OS" })).not.toBeInTheDocument();
    expect(window.localStorage.getItem(ONBOARDING_STORAGE_KEY)).toBe("dismissed");

    rerender(<PageHeader title="Production Dashboard" />);
    expect(screen.queryByRole("dialog", { name: "Welcome to ProdMon OS" })).not.toBeInTheDocument();
  });

  it("does not show once the tour was seen, or on other pages", async () => {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, "done");
    renderConsole();
    await screen.findByRole("button", { name: "Help: take the tour" });
    expect(screen.queryByRole("dialog", { name: "Welcome to ProdMon OS" })).not.toBeInTheDocument();
  });

  it("waits for the Dashboard: no welcome on Machines", async () => {
    nav.pathname = "/machines";
    renderConsole();
    await screen.findByRole("button", { name: "Help: take the tour" });
    expect(screen.queryByRole("dialog", { name: "Welcome to ProdMon OS" })).not.toBeInTheDocument();
  });
});

describe("guided tour", () => {
  it("Start tour walks all steps with Next/Back and Finish stores done", async () => {
    const user = userEvent.setup();
    renderConsole();
    await user.click(within(await welcome()).getByRole("button", { name: "Start tour" }));

    const dialog = tourDialog();
    expect(dialog).not.toBeNull();
    const tour = within(dialog!);
    // The card is placed (and shown) on the next animation frame.
    expect(await tour.findByRole("heading", { name: TOUR_STEPS[0]!.title })).toHaveFocus();
    expect(tour.getByText("Step 1 of 8")).toBeInTheDocument();
    expect(tour.getByRole("button", { name: "Back" })).toBeDisabled();

    for (let index = 1; index < TOUR_STEPS.length; index += 1) {
      await user.click(tour.getByRole("button", { name: "Next" }));
      expect(tour.getByText(`Step ${index + 1} of 8`)).toBeInTheDocument();
      expect(tour.getByRole("heading", { name: TOUR_STEPS[index]!.title })).toHaveFocus();
    }
    await user.click(tour.getByRole("button", { name: "Back" }));
    expect(tour.getByText("Step 7 of 8")).toBeInTheDocument();
    await user.click(tour.getByRole("button", { name: "Next" }));

    expect(tour.queryByRole("button", { name: "Skip tour" })).not.toBeInTheDocument();
    await user.click(tour.getByRole("button", { name: "Finish" }));
    expect(tourDialog()).toBeNull();
    expect(window.localStorage.getItem(ONBOARDING_STORAGE_KEY)).toBe("done");
    // Focus goes back to the Help button (the welcome dialog that opened the tour is gone).
    await waitFor(() => expect(screen.getByRole("button", { name: "Help: take the tour" })).toHaveFocus());
  });

  it("arrow keys move between steps; Escape (cancel) skips the tour", async () => {
    const user = userEvent.setup();
    renderConsole();
    await user.click(within(await welcome()).getByRole("button", { name: "Start tour" }));
    const dialog = tourDialog()!;

    fireEvent.keyDown(dialog, { key: "ArrowRight" });
    expect(within(dialog).getByText("Step 2 of 8")).toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: "ArrowLeft" });
    expect(within(dialog).getByText("Step 1 of 8")).toBeInTheDocument();

    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(tourDialog()).toBeNull();
    expect(window.localStorage.getItem(ONBOARDING_STORAGE_KEY)).toBe("done");
  });

  it("Help replays the tour on the Dashboard after it was seen", async () => {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, "done");
    const user = userEvent.setup();
    renderConsole();
    await user.click(await screen.findByRole("button", { name: "Help: take the tour" }));
    expect(within(tourDialog()!).getByText("Step 1 of 8")).toBeInTheDocument();
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("Help on another page goes to the Dashboard with the global filters kept", async () => {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, "done");
    window.history.replaceState(null, "", "/machines?plant=PB");
    nav.pathname = "/machines";
    nav.search = "plant=PB";
    const user = userEvent.setup();
    renderConsole();
    await user.click(await screen.findByRole("button", { name: "Help: take the tour" }));
    expect(nav.push).toHaveBeenCalledWith("/?plant=PB");
    // The tour only renders on the Dashboard; the mocked router doesn't navigate.
    expect(tourDialog()).toBeNull();
    window.history.replaceState(null, "", "/");
  });
});

describe("PageHeader without the tour provider", () => {
  it("renders no Help button", () => {
    render(<PageHeader title="Machine Overview" />, { wrapper: AppDataProvider });
    expect(screen.queryByRole("button", { name: "Help: take the tour" })).not.toBeInTheDocument();
  });
});
