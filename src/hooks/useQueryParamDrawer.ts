"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect } from "react";

// Which drawer param this tab opened with router.push, so closing can go Back instead of
// leaving a duplicate history entry. Module-level: one drawer is open at a time.
let pushedParam: string | null = null;

/**
 * Drawer/sheet state kept in a query parameter (e.g. ?machine=M04), so details are
 * linkable and browser Back closes them.
 *  - open(id): pushes a history entry with the param.
 *  - close(): goes Back if this tab opened it; otherwise (deep link) removes the param in place.
 * Callers must sit inside <Suspense> (useSearchParams).
 */
export function useQueryParamDrawer(param: string) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const value = searchParams.get(param);

  useEffect(() => {
    // Closed by browser navigation (Back): forget the pushed entry.
    if (value === null && pushedParam === param) pushedParam = null;
  }, [param, value]);

  const hrefWith = useCallback(
    (id: string | null) => {
      const next = new URLSearchParams(searchParams.toString());
      if (id === null) next.delete(param);
      else next.set(param, id);
      const query = next.toString();
      return query ? `${pathname}?${query}` : pathname;
    },
    [param, pathname, searchParams],
  );

  const open = useCallback(
    (id: string) => {
      if (id === value) return;
      if (value === null) {
        pushedParam = param;
        router.push(hrefWith(id), { scroll: false });
      } else {
        router.replace(hrefWith(id), { scroll: false });
      }
    },
    [hrefWith, param, router, value],
  );

  const close = useCallback(() => {
    if (value === null) return;
    if (pushedParam === param) {
      pushedParam = null;
      router.back();
    } else {
      router.replace(hrefWith(null), { scroll: false });
    }
  }, [hrefWith, param, router, value]);

  return { value, open, close };
}
