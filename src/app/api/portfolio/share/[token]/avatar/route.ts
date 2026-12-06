import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { uploadRoot } from "@/lib/uploads";

export async function GET(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const link = await prisma.portfolioShareLink.findUnique({
    where: { token },
    select: {
      revokedAt: true,
      user: { select: { avatarPath: true } },
    },
  });

  if (!link || link.revokedAt || !link.user.avatarPath) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const avatarPath = link.user.avatarPath;
  if (avatarPath.startsWith("/")) {
    return NextResponse.redirect(new URL(avatarPath, req.url));
  }

  const full = path.join(uploadRoot(), avatarPath);
  try {
    const data = await fs.readFile(full);
    const ext = path.extname(full).toLowerCase();
    const type =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
          ? "image/webp"
          : ext === ".gif"
            ? "image/gif"
            : "image/jpeg";
    return new NextResponse(data, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=3600",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    return NextResponse.json({ error: "File missing" }, { status: 404 });
  }
}
