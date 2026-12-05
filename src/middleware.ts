import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { shouldUseSecureAuthCookies } from "@/lib/auth-cookies";
import { getAuthSecret } from "@/lib/auth-secret";

const publicExactPaths = new Set(["/", "/login", "/register"]);

function isAlwaysAllowed(pathname: string) {
  return (
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/socketio") ||
    pathname.startsWith("/api/health") ||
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
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("callbackUrl", `${pathname}${req.nextUrl.search}`);
    return NextResponse.redirect(url);
  }

  if (token && (pathname === "/login" || pathname === "/register")) {
    const url = req.nextUrl.clone();
    url.pathname = "/feed";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (token && pathname === "/") {
    const url = req.nextUrl.clone();
    url.pathname = "/feed";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|gif|webp|svg)$).*)"],
};
