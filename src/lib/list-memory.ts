"use client";

import { useSyncExternalStore } from "react";
import { applyGlobalFilters, type GlobalFilters } from "./filters";

// Remembers a list's local query (search, filters, sort, page) for this tab, so an explicit
// "Back to …" link on a detail page returns to the same list. Browser Back already does this
// through the URL; this covers the on-page link. sessionStorage only: nothing is persisted
// beyond the tab, and failures (privacy mode, quota) silently fall back to the plain list.

const PREFIX = "prodmon-os:list-query:";
const listeners = new Set<() => void>();

function read(path: string): string | null {
  try {
    return window.sessionStorage.getItem(PREFIX + path);
  } catch {
    return null;
  }
}

/** Store the list's current query string (global filter params included; they are replaced on use). */
export function rememberListQuery(path: string, query: string): void {
  try {
    if (query) window.sessionStorage.setItem(PREFIX + path, query);
    else window.sessionStorage.removeItem(PREFIX + path);
  } catch {
    return;
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Href back to `path` with its remembered local query and the *current* global filters
 * (the filters on the detail page win, so context is never silently changed).
 * Before hydration this is the plain list href.
 */
export function useListHref(path: string, filters: GlobalFilters): string {
  const remembered = useSyncExternalStore(
    subscribe,
    () => read(path),
    () => null,
  );
  const params = applyGlobalFilters(new URLSearchParams(remembered ?? ""), filters);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}
