"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Content-box width of an element, updated with ResizeObserver. ResizeObserver delivers
 * its first measurement before the next paint, so layouts sized from it do not flash.
 * Returns null until measured.
 */
export function useElementWidth(ref: RefObject<HTMLElement | null>): number | null {
  const [width, setWidth] = useState<number | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width;
      if (next !== undefined) setWidth(Math.floor(next));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}
