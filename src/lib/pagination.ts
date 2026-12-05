export function normalizePage(
  rawPage: string | string[] | number | undefined
): number {
  const value = Array.isArray(rawPage) ? rawPage[0] : rawPage;
  const parsed =
    typeof value === "number"
      ? value
      : Number.parseInt(String(value ?? "1"), 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return 1;
  }
  return Math.floor(parsed);
}

export function getTotalPages(totalCount: number, pageSize: number): number {
  if (totalCount <= 0 || pageSize <= 0) {
    return 1;
  }
  return Math.max(1, Math.ceil(totalCount / pageSize));
}

export function getPaginationRange(
  page: number,
  pageSize: number
): { page: number; from: number; to: number } {
  const safePage = normalizePage(page);
  const safeSize = Math.max(1, Math.floor(pageSize));
  const from = (safePage - 1) * safeSize;
  const to = from + safeSize - 1;
  return { page: safePage, from, to };
}

export function slicePage<T>(
  items: readonly T[],
  page: number,
  pageSize: number
): {
  items: T[];
  page: number;
  totalPages: number;
  totalCount: number;
} {
  const totalCount = items.length;
  const totalPages = getTotalPages(totalCount, pageSize);
  const safePage = Math.min(normalizePage(page), totalPages);
  const { from } = getPaginationRange(safePage, pageSize);
  return {
    items: items.slice(from, from + pageSize),
    page: safePage,
    totalPages,
    totalCount,
  };
}
