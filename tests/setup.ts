// Adds DOM matchers such as toBeInTheDocument() to Vitest's expect.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// jsdom (29) does not implement HTMLDialogElement.showModal/close. This minimal stand-in
// mirrors the parts our Dialog relies on (open attribute + "close" event). Real modal
// behaviour (inert background, top layer, Escape) is verified in Playwright.
if (typeof HTMLDialogElement !== "undefined" && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
}

// jsdom has no ResizeObserver. This stand-in reports a fixed 600px width once, which is
// enough for components that size SVG layouts from it (real sizing is checked in Playwright).
if (typeof window !== "undefined" && !("ResizeObserver" in window)) {
  class FixedResizeObserver {
    constructor(private readonly callback: ResizeObserverCallback) {}
    observe(target: Element) {
      const entry = { target, contentRect: { width: 600, height: 400 } } as unknown as ResizeObserverEntry;
      queueMicrotask(() => this.callback([entry], this as unknown as ResizeObserver));
    }
    unobserve() {}
    disconnect() {}
  }
  (window as unknown as { ResizeObserver: typeof FixedResizeObserver }).ResizeObserver = FixedResizeObserver;
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.style.overflow = "";
});
