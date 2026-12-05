import { NextRequest } from "next/server";
import { handlers } from "@/lib/auth";
import { getPublicOrigin } from "@/lib/public-origin";

/**
 * Rewrite the request URL from X-Forwarded-Host / X-Forwarded-Proto before
 * Auth.js runs. next-auth's reqWithEnvURL only applies AUTH_URL; when that is
 * unset (or sanitized away), Auth.js otherwise uses the internal request
 * origin (often http://localhost:3000 behind the custom server).
 */
function requestWithPublicOrigin(req: NextRequest): NextRequest {
  const origin = getPublicOrigin(req.headers);
  if (req.nextUrl.origin === origin) return req;
  const href = req.nextUrl.href.replace(req.nextUrl.origin, origin);
  return new NextRequest(href, req);
}

function withPublicOrigin(
  handler: (req: NextRequest) => Response | Promise<Response>
) {
  return (req: NextRequest) => handler(requestWithPublicOrigin(req));
}

export const GET = withPublicOrigin(handlers.GET);
export const POST = withPublicOrigin(handlers.POST);
