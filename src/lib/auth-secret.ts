/**
 * Auth.js reads AUTH_SECRET (preferred) or NEXTAUTH_SECRET (legacy alias).
 * Local-dev fallback avoids MissingSecret when .env was not copied yet
 * (common on first Windows setup). Never rely on the fallback in production.
 *
 * During `next build`, NODE_ENV is production but Fly secrets are unavailable.
 * Return a throwaway placeholder only for that phase so page-data collection
 * can import auth modules. Runtime production still fails fast (see server.ts
 * and the throw below when NEXT_PHASE is not the build phase).
 */
const LOCAL_DEV_FALLBACK = "nift-local-dev-only-secret-change-me";
const BUILD_TIME_PLACEHOLDER = "nift-build-time-placeholder-not-used-at-runtime";

function isNextProductionBuild(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

export function getAuthSecret(): string {
  const fromEnv =
    process.env.AUTH_SECRET?.trim() ||
    process.env.NEXTAUTH_SECRET?.trim() ||
    "";

  if (fromEnv) return fromEnv;

  // Collecting page data during `next build` imports auth at module load.
  // Do not require a real secret there — Fly injects secrets only at runtime.
  if (isNextProductionBuild()) {
    return BUILD_TIME_PLACEHOLDER;
  }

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

/** Call at process start in production so missing secrets fail before listen. */
export function assertAuthSecretForRuntime(): void {
  if (process.env.NODE_ENV !== "production") return;
  if (isNextProductionBuild()) return;
  // Throws with the same clear message if unset.
  getAuthSecret();
}
