"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { applyGlobalFilters, DEFAULT_FILTERS, parseGlobalFilters, type GlobalFilters, type ParsedFilters } from "@/lib/filters";

export interface GlobalFiltersApi extends ParsedFilters {
  setFilters: (next: GlobalFilters) => void;
  resetFilters: () => void;
}

/**
 * Reads the global Plant / Shift / Date filters from the URL and updates them in place.
 * Uses router.replace (not push): changing a filter does not add a history entry, while
 * Back still returns to the previous page with the filters it had.
 * Callers must sit inside a <Suspense> boundary (useSearchParams / usePathname).
 */
export function useGlobalFilters(): GlobalFiltersApi {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const parsed = useMemo(() => parseGlobalFilters(searchParams), [searchParams]);

  const setFilters = useCallback(
    (next: GlobalFilters) => {
      const query = applyGlobalFilters(new URLSearchParams(searchParams.toString()), next).toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const resetFilters = useCallback(() => setFilters(DEFAULT_FILTERS), [setFilters]);

  return { ...parsed, setFilters, resetFilters };
}
