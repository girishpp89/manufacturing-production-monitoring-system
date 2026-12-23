// Pagination after filtering and sorting. The requested page is clamped, so a page that no
// longer exists (rows filtered away) falls back to the last valid page instead of an empty one.

export interface PageSlice<T> {
  items: T[];
  /** 1-based page actually shown. */
  page: number;
  pageCount: number;
  totalItems: number;
  /** 1-based index of the first item shown (0 when empty). */
  start: number;
  /** 1-based index of the last item shown (0 when empty). */
  end: number;
}

export function paginate<T>(items: readonly T[], requestedPage: number, pageSize: number): PageSlice<T> {
  const size = Math.max(1, Math.floor(pageSize));
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(Math.max(1, Math.floor(Number.isFinite(requestedPage) ? requestedPage : 1)), pageCount);
  const offset = (page - 1) * size;
  const slice = items.slice(offset, offset + size);
  return {
    items: slice,
    page,
    pageCount,
    totalItems: items.length,
    start: slice.length ? offset + 1 : 0,
    end: offset + slice.length,
  };
}
