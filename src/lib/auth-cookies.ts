/**
 * Auth.js uses `__Secure-` / `__Host-` cookie prefixes when the request URL is
 * HTTPS (or useSecureCookies is true). Fly terminates TLS and forwards
 * `X-Forwarded-Proto: https`, so production session cookies are named
 * `__Secure-authjs.session-token`.
 *
 * `getToken()` defaults `secureCookie` to **false**, which looks for the
 * non-prefixed name and makes middleware think every visitor is signed out
 * (login appears to "fail": credentials work, then /feed bounces to /login).
 */
export function shouldUseSecureAuthCookies(req?: {
  headers: { get(name: string): string | null };
}): boolean {
  const proto = req?.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (proto === "https") return true;
  if (proto === "http") return false;

  const authUrl = process.env.AUTH_URL || process.env.NEXTAUTH_URL || "";
  if (authUrl.startsWith("https://")) return true;
  if (authUrl.startsWith("http://")) return false;

  // Custom server behind Fly/HTTPS proxies: production defaults to secure cookies.
  return process.env.NODE_ENV === "production";
}
