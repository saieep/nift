/**
 * Public site origin behind Fly (or any reverse proxy).
 *
 * Auth.js / Next may see an internal request URL (localhost / 0.0.0.0) when
 * AUTH_URL / NEXTAUTH_URL is unset or wrong. Prefer X-Forwarded-* so redirects
 * never send the browser to the container's bind address.
 *
 * Keep this module free of `next/server` imports so `server.ts` can call
 * sanitizeAuthUrlEnvForRuntime() at boot without hitting Next AsyncLocalStorage.
 */

const INTERNAL_HOST_RE =
  /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?$/i;

export function isInternalHost(host: string | null | undefined): boolean {
  if (!host) return true;
  return INTERNAL_HOST_RE.test(host.trim());
}

function firstHeaderValue(value: string | null | undefined): string | null {
  if (!value) return null;
  const first = value.split(",")[0]?.trim();
  return first || null;
}

/**
 * Drop AUTH_URL / NEXTAUTH_URL when they point at a loopback / bind address in
 * production. Auth.js prefers those env vars over X-Forwarded-* and would mint
 * redirects like https://localhost:3000/.
 */
export function sanitizeAuthUrlEnvForRuntime(): void {
  if (process.env.NODE_ENV !== "production") return;

  for (const key of ["AUTH_URL", "NEXTAUTH_URL"] as const) {
    const raw = process.env[key];
    if (!raw) continue;
    try {
      const host = new URL(raw).host;
      if (isInternalHost(host)) {
        console.warn(
          `[auth] Ignoring ${key}=${raw} in production (internal host); using X-Forwarded-* / Host instead`
        );
        delete process.env[key];
      }
    } catch {
      console.warn(`[auth] Ignoring invalid ${key}=${raw}`);
      delete process.env[key];
    }
  }
}

export function getPublicOrigin(headers: {
  get(name: string): string | null;
}): string {
  const forwardedHost = firstHeaderValue(headers.get("x-forwarded-host"));
  const hostHeader = firstHeaderValue(headers.get("host"));
  const host = forwardedHost || hostHeader;

  const forwardedProto = firstHeaderValue(headers.get("x-forwarded-proto"));
  const proto =
    forwardedProto ||
    (process.env.NODE_ENV === "production" && host && !isInternalHost(host)
      ? "https"
      : "http");

  if (host && !isInternalHost(host)) {
    return `${proto}://${host}`;
  }

  // Last resort: a correctly set public AUTH_URL (after sanitize, not localhost).
  const authUrl = process.env.AUTH_URL || process.env.NEXTAUTH_URL;
  if (authUrl) {
    try {
      const parsed = new URL(authUrl);
      if (!isInternalHost(parsed.host)) return parsed.origin;
    } catch {
      /* ignore */
    }
  }

  if (host) return `${proto}://${host}`;
  return "http://localhost:3000";
}

/**
 * Auth.js default redirect builds `${baseUrl}${path}`. If baseUrl was wrong
 * (localhost), the browser leaves the real domain. Keep same-origin navigations
 * relative so the browser stays on whatever host served the page.
 */
export function resolveAuthRedirect(url: string, baseUrl: string): string {
  if (url.startsWith("/") && !url.startsWith("//")) {
    return url;
  }

  try {
    const target = new URL(url);
    if (isInternalHost(target.host)) {
      return `${target.pathname}${target.search}${target.hash}` || "/";
    }
    if (target.origin === baseUrl) return url;
  } catch {
    /* fall through */
  }

  try {
    if (isInternalHost(new URL(baseUrl).host)) return "/";
  } catch {
    return "/";
  }

  return baseUrl;
}
