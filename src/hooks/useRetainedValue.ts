"use client";

import { useState } from "react";

/**
 * Returns `value`, or while it is null, the last non-null value it had. Detail drawers
 * use it so their content stays in place during the slide-out animation after the record
 * ID leaves the URL, instead of the panel emptying mid-animation.
 * (Adjusting state during render is React's documented "store information from previous
 * renders" pattern; it never causes an extra commit.)
 */
export function useRetainedValue<T>(value: T | null): T | null {
  const [retained, setRetained] = useState<T | null>(value);
  if (value !== null && value !== retained) setRetained(value);
  return value ?? retained;
}
