import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { shouldUseSecureAuthCookies } from "@/lib/auth-cookies";
import { getAuthSecret } from "@/lib/auth-secret";
import { getPublicOrigin } from "@/lib/public-origin";

const publicExactPaths = new Set(["/", "/login", "/register"]);

function isAlwaysAllowed(pathname: string) {
  return (
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/socketio") ||
    pathname.startsWith("/api/health") ||
    pathname.startsWith("/api/portfolio/share/") ||
    pathname.startsWith("/p/") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/icons") ||
    pathname.startsWith("/brand") ||
    pathname.startsWith("/seed") ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/sw.js" ||
    pathname === "/favicon.ico" ||
    pathname === "/api/health" ||
    pathname === "/health" ||
    pathname === "/healthz"
  );
}

/** Absolute redirect using the public origin (X-Forwarded-*), never localhost. */
function redirectTo(req: NextRequest, pathname: string, search = "") {
  const dest = new URL(`${pathname}${search}`, getPublicOrigin(req.headers));
  return NextResponse.redirect(dest);
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (isAlwaysAllowed(pathname)) {
    return NextResponse.next();
  }

  const isPublic = publicExactPaths.has(pathname);
  const secret = getAuthSecret();
  const preferSecure = shouldUseSecureAuthCookies(req);
  // Try the expected cookie name first, then the other — covers Fly HTTPS
  // (__Secure-*) and local http:// Docker smoke tests (unprefixed).
  const token =
    (await getToken({ req, secret, secureCookie: preferSecure })) ??
    (await getToken({ req, secret, secureCookie: !preferSecure }));

  if (!token && !isPublic && !pathname.startsWith("/api/register")) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const callback = `${pathname}${req.nextUrl.search}`;
    const login = new URL("/login", getPublicOrigin(req.headers));
    login.searchParams.set("callbackUrl", callback);
    return NextResponse.redirect(login);
  }

  if (token && (pathname === "/login" || pathname === "/register")) {
    return redirectTo(req, "/feed");
  }

  if (token && pathname === "/") {
    return redirectTo(req, "/feed");
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|gif|webp|svg)$).*)"],
};
