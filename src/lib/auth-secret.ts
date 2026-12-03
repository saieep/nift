/**
 * Auth.js reads AUTH_SECRET (preferred) or NEXTAUTH_SECRET (legacy alias).
 * Local-dev fallback avoids MissingSecret when .env was not copied yet
 * (common on first Windows setup). Never rely on the fallback in production.
 */
const LOCAL_DEV_FALLBACK = "nift-local-dev-only-secret-change-me";

export function getAuthSecret(): string {
  const fromEnv =
    process.env.AUTH_SECRET?.trim() ||
    process.env.NEXTAUTH_SECRET?.trim() ||
    "";

  if (fromEnv) return fromEnv;

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Missing AUTH_SECRET. Set AUTH_SECRET (or NEXTAUTH_SECRET) in the environment."
    );
  }

  if (!(globalThis as { __niftAuthSecretWarned?: boolean }).__niftAuthSecretWarned) {
    (globalThis as { __niftAuthSecretWarned?: boolean }).__niftAuthSecretWarned = true;
    console.warn(
      "[nift] AUTH_SECRET / NEXTAUTH_SECRET not set — using local-dev fallback. Copy .env.example to .env and set AUTH_SECRET."
    );
  }

  return LOCAL_DEV_FALLBACK;
}
