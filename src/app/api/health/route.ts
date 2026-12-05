import { NextResponse } from "next/server";

/** Unauthenticated liveness probe for Fly / Docker health checks. */
export async function GET() {
  return NextResponse.json({ ok: true });
}
