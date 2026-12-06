import { randomBytes } from "crypto";

/** URL-safe share token for public portfolio links. */
export function createShareToken(): string {
  return randomBytes(24).toString("base64url");
}

/** Path pattern for public portfolio share pages: /p/<token> */
export const PORTFOLIO_SHARE_PATH_RE = /^\/p\/([A-Za-z0-9_-]{16,64})$/;

/**
 * Extract a portfolio share token from a message body URL.
 * Accepts absolute or relative `/p/<token>` links.
 */
export function extractPortfolioShareToken(text: string): string | null {
  const trimmed = text.trim();
  // Prefer first URL-looking segment
  const urlMatch = trimmed.match(/https?:\/\/[^\s]+/i) || trimmed.match(/(?:^|\s)(\/p\/[A-Za-z0-9_-]{16,64})(?:\s|$)/);
  const candidate = urlMatch
    ? urlMatch[0].trim()
    : trimmed.startsWith("/p/")
      ? trimmed
      : null;
  if (!candidate) return null;

  try {
    if (candidate.startsWith("http://") || candidate.startsWith("https://")) {
      const u = new URL(candidate);
      const m = u.pathname.match(PORTFOLIO_SHARE_PATH_RE);
      return m?.[1] ?? null;
    }
    const path = candidate.startsWith("/") ? candidate : `/${candidate}`;
    const m = path.match(PORTFOLIO_SHARE_PATH_RE);
    return m?.[1] ?? null;
  } catch {
    return null;
  }
}

export function portfolioSharePath(token: string): string {
  return `/p/${token}`;
}
