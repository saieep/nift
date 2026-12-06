import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { uploadRoot } from "@/lib/uploads";

function contentTypeFor(ext: string, mimeType?: string) {
  if (mimeType) return mimeType;
  switch (ext) {
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".mp4":
      return "video/mp4";
    case ".webm":
      return "video/webm";
    default:
      return "application/octet-stream";
  }
}

/**
 * Stream a portfolio asset for a valid (non-revoked) share token.
 * Lets logged-out viewers see uploaded media without opening all of /api/uploads.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ token: string; assetId: string }> }
) {
  const { token, assetId } = await context.params;

  const link = await prisma.portfolioShareLink.findUnique({
    where: { token },
    select: {
      revokedAt: true,
      userId: true,
      user: {
        select: {
          portfolio: {
            select: {
              assets: { where: { id: assetId }, take: 1 },
            },
          },
        },
      },
    },
  });

  if (!link || link.revokedAt) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const asset = link.user.portfolio?.assets[0];
  if (!asset) {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }

  // Public seed paths live under /public and are served statically — redirect.
  if (asset.path.startsWith("/")) {
    return NextResponse.redirect(new URL(asset.path, _req.url));
  }

  const full = path.join(uploadRoot(), asset.path);
  try {
    const data = await fs.readFile(full);
    return new NextResponse(data, {
      headers: {
        "Content-Type": contentTypeFor(path.extname(full).toLowerCase(), asset.mimeType),
        "Cache-Control": "public, max-age=3600",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    return NextResponse.json({ error: "File missing" }, { status: 404 });
  }
}
