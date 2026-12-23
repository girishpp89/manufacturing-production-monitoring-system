import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/components/auth/LoginForm";
import { LogoutControl } from "@/components/auth/LogoutControl";
import { SIGNED_OUT_NOTICE_MS, SignedOutNotice } from "@/components/auth/SignedOutNotice";
import {
  DEMO_CREDENTIALS,
  SESSION_COOKIE,
  checkCredentials,
  endSession,
  hasSession,
  isValidSession,
  loginHref,
  safeNextPath,
  startSession,
} from "@/lib/auth";

// Full-page navigation can't run in jsdom; record where the app would go instead.
const navigation = vi.hoisted(() => ({ navigateTo: vi.fn<(url: string) => void>() }));
vi.mock("@/lib/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth")>()),
  navigateTo: navigation.navigateTo,
}));

// SignedOutNotice reads the query string; read it from the jsdom location.
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

beforeEach(() => {
  navigation.navigateTo.mockReset();
  window.history.replaceState({}, "", "/login");
});

afterEach(() => {
  endSession();
});

describe("checkCredentials", () => {
  it("accepts the demo account, ignoring username case and surrounding spaces", () => {
    expect(checkCredentials("supervisor", "Shift@2026")).toBe(true);
    expect(checkCredentials("  Supervisor ", "Shift@2026")).toBe(true);
  });

  it("rejects a wrong or differently cased password and unknown users", () => {
    expect(checkCredentials("supervisor", "shift@2026")).toBe(false);
    expect(checkCredentials("supervisor", " Shift@2026")).toBe(false);
    expect(checkCredentials("admin", "Shift@2026")).toBe(false);
    expect(checkCredentials("", "")).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("keeps same-origin paths with their query", () => {
    expect(safeNextPath("/machines?line=A-L1")).toBe("/machines?line=A-L1");
    expect(safeNextPath("/work-orders/WO-102")).toBe("/work-orders/WO-102");
  });

  it.each([null, "", "machines", "//evil.example", "/\\evil.example", "https://evil.example/", "/login", "/login?next=/alerts"])(
    "falls back to the dashboard for %j",
    (raw) => {
      expect(safeNextPath(raw)).toBe("/");
    },
  );

  it("builds login links that return to the page", () => {
    expect(loginHref("/alerts?date=2026-12-21")).toBe("/login?next=%2Falerts%3Fdate%3D2026-12-21");
    expect(loginHref("/")).toBe("/login");
  });
});

describe("session cookie", () => {
  it("starts and ends the demo session", () => {
    expect(hasSession()).toBe(false);
    startSession();
    expect(hasSession()).toBe(true);
    expect(document.cookie).toContain(`${SESSION_COOKIE}=`);
    endSession();
    expect(hasSession()).toBe(false);
  });

  it("only accepts the current session value", () => {
    expect(isValidSession("demo-supervisor-v1")).toBe(true);
    expect(isValidSession("demo-supervisor-v0")).toBe(false);
    expect(isValidSession(undefined)).toBe(false);
  });
});

describe("LoginForm", () => {
  const username = () => screen.getByRole("textbox", { name: /Username/ });
  const password = () => screen.getByLabelText(/^Password/, { selector: "input" });

  it("explains empty fields and moves focus to the first one", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByText("Enter your username.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(username()).toHaveAttribute("aria-invalid", "true");
    expect(username()).toHaveFocus();
    expect(navigation.navigateTo).not.toHaveBeenCalled();
    expect(hasSession()).toBe(false);
  });

  it("rejects wrong credentials with an alert pointing at the demo hint", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(username(), "supervisor");
    await user.type(password(), "wrong");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Username or password is incorrect");
    expect(password()).toHaveAttribute("aria-invalid", "true");
    expect(password().getAttribute("aria-describedby")).toContain(screen.getByRole("alert").id);
    expect(hasSession()).toBe(false);
    expect(navigation.navigateTo).not.toHaveBeenCalled();
  });

  it("shows and hides the password", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(password()).toHaveAttribute("type", "password");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await user.click(toggle);
    expect(password()).toHaveAttribute("type", "text");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
  });

  it("fills in the demo credentials, signs in and returns to the requested page", async () => {
    window.history.replaceState({}, "", `/login?next=${encodeURIComponent("/machines?line=A-L1")}`);
    const user = userEvent.setup();
    render(<LoginForm />);
    const trigger = screen.getByRole("button", { name: "Demo credentials" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("group", { name: "Demo credentials" })).toBeNull();
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const hint = screen.getByRole("group", { name: "Demo credentials" });
    expect(within(hint).getByText(DEMO_CREDENTIALS.username)).toBeInTheDocument();
    expect(within(hint).getByText(DEMO_CREDENTIALS.password)).toBeInTheDocument();
    await user.click(within(hint).getByRole("button", { name: "Fill in demo credentials" }));
    expect(screen.queryByRole("group", { name: "Demo credentials" })).toBeNull();
    expect(username()).toHaveValue("supervisor");
    expect(screen.getByRole("button", { name: "Sign in" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(hasSession()).toBe(true);
    expect(navigation.navigateTo).toHaveBeenCalledExactlyOnceWith("/machines?line=A-L1");
  });

  it("ignores an unsafe next parameter", async () => {
    window.history.replaceState({}, "", "/login?next=%2F%2Fevil.example");
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.click(screen.getByRole("button", { name: "Demo credentials" }));
    await user.click(screen.getByRole("button", { name: "Fill in demo credentials" }));
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(navigation.navigateTo).toHaveBeenCalledExactlyOnceWith("/");
  });
});

describe("Demo credentials popover", () => {
  it("opens on hover and keyboard focus, closes with Escape and returns focus", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    const trigger = screen.getByRole("button", { name: "Demo credentials" });
    await user.hover(trigger);
    expect(screen.getByRole("group", { name: "Demo credentials" })).toBeVisible();
    await user.unhover(trigger);
    await vi.waitFor(() => expect(screen.queryByRole("group", { name: "Demo credentials" })).toBeNull());

    act(() => trigger.focus());
    expect(screen.getByRole("group", { name: "Demo credentials" })).toBeVisible();
    await user.tab();
    expect(screen.getByRole("button", { name: "Fill in demo credentials" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("group", { name: "Demo credentials" })).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("a click pins it open until clicked again", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    const trigger = screen.getByRole("button", { name: "Demo credentials" });
    await user.click(trigger);
    await user.unhover(trigger);
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(screen.getByRole("group", { name: "Demo credentials" })).toBeVisible();
    await user.click(trigger);
    expect(screen.queryByRole("group", { name: "Demo credentials" })).toBeNull();
  });
});

describe("LogoutControl", () => {
  it("cancel keeps the session", async () => {
    startSession();
    const user = userEvent.setup();
    render(<LogoutControl trigger="sidebar" />);
    await user.click(screen.getByRole("button", { name: "Log out" }));
    const dialog = screen.getByRole("dialog", { name: "Log out of ProdMon OS?" });
    expect(within(dialog).getByText("Shift Supervisor")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(hasSession()).toBe(true);
    expect(navigation.navigateTo).not.toHaveBeenCalled();
  });

  it("confirm ends the session and opens the sign-in page; demo edits stay", async () => {
    startSession();
    window.localStorage.setItem("prodmon-os:demo-overrides", "{}");
    const user = userEvent.setup();
    render(<LogoutControl trigger="header" />);
    await user.click(screen.getByRole("button", { name: "Account: Shift Supervisor" }));
    const dialog = screen.getByRole("dialog", { name: "Log out of ProdMon OS?" });
    await user.click(within(dialog).getByRole("button", { name: "Log out" }));
    expect(hasSession()).toBe(false);
    expect(navigation.navigateTo).toHaveBeenCalledExactlyOnceWith("/login?signedOut=1");
    expect(window.localStorage.getItem("prodmon-os:demo-overrides")).toBe("{}");
  });

  it("the tablet rail trigger is a named icon button", () => {
    render(<LogoutControl trigger="rail" />);
    expect(screen.getByRole("button", { name: "Log out (Shift Supervisor)" })).toBeInTheDocument();
  });
});

describe("SignedOutNotice", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("confirms the sign-out, then hides itself and drops the flag from the address (keeping next)", () => {
    vi.useFakeTimers();
    window.history.replaceState({}, "", "/login?next=%2Falerts&signedOut=1");
    render(<SignedOutNotice />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("You have signed out. Your demo edits are kept.");

    act(() => vi.advanceTimersByTime(SIGNED_OUT_NOTICE_MS - 1));
    expect(status).toHaveTextContent("You have signed out.");

    act(() => vi.advanceTimersByTime(1));
    expect(status).toBeEmptyDOMElement();
    expect(window.location.pathname + window.location.search).toBe("/login?next=%2Falerts");
  });

  it("shows nothing on a normal visit", () => {
    render(<SignedOutNotice />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
