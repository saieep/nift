/** Shared helpers for campus feed ordering and filter query params. */

export type FeedAssetKind = "IMAGE" | "VIDEO" | string;

export function postHasImage(
  assets: { kind: FeedAssetKind }[] | undefined | null
): boolean {
  return Boolean(assets?.some((a) => a.kind === "IMAGE"));
}

/**
 * Sort key for a mixed feed stream:
 * - Bucket 0: posts with at least one IMAGE asset (visual-first)
 * - Bucket 1: everything else (requests, members, video-only / empty posts)
 * Within a bucket, newer `at` (ms) sorts first.
 */
export function compareFeedItems(
  a: { bucket: number; at: number },
  b: { bucket: number; at: number }
): number {
  if (a.bucket !== b.bucket) return a.bucket - b.bucket;
  return b.at - a.at;
}

export type CampusFeedFilters = {
  q?: string;
  role?: string;
  department?: string;
};

export function buildCampusFeedHref(filters: CampusFeedFilters): string {
  const params = new URLSearchParams();
  const q = filters.q?.trim();
  const role = filters.role?.trim();
  const department = filters.department?.trim();
  if (q) params.set("q", q);
  if (role) params.set("role", role);
  if (department) params.set("department", department);
  const qs = params.toString();
  return qs ? `/feed?${qs}` : "/feed";
}

export function buildSearchHref(filters: CampusFeedFilters): string {
  const params = new URLSearchParams();
  const q = filters.q?.trim();
  const role = filters.role?.trim();
  const department = filters.department?.trim();
  if (q) params.set("q", q);
  if (role) params.set("role", role);
  if (department) params.set("department", department);
  const qs = params.toString();
  return qs ? `/search?${qs}` : "/search";
}
