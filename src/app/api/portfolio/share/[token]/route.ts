import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mediaUrl } from "@/lib/media";
import { ROLE_LABELS } from "@/lib/roles";

export async function GET(
  _req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 16) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const link = await prisma.portfolioShareLink.findUnique({
    where: { token },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          department: true,
          semester: true,
          avatarPath: true,
          roles: { select: { role: true } },
          portfolio: {
            select: {
              bio: true,
              assets: {
                orderBy: { sortOrder: "asc" },
                select: { id: true, path: true, mimeType: true, kind: true },
              },
            },
          },
        },
      },
    },
  });

  if (!link || link.revokedAt) {
    return NextResponse.json({ error: "Share link not found or revoked" }, { status: 404 });
  }

  const { user } = link;
  const portfolio = user.portfolio;
  if (!portfolio) {
    return NextResponse.json({ error: "Portfolio not found" }, { status: 404 });
  }

  const firstImage = portfolio.assets.find((a) => a.kind === "IMAGE");
  const previewImageUrl = firstImage
    ? firstImage.path.startsWith("/")
      ? mediaUrl(firstImage.path) || null
      : `/api/portfolio/share/${token}/asset/${firstImage.id}`
    : null;

  const avatarUrl = user.avatarPath
    ? user.avatarPath.startsWith("/")
      ? mediaUrl(user.avatarPath) || null
      : `/api/portfolio/share/${token}/avatar`
    : null;

  return NextResponse.json({
    portfolio: {
      displayName: `${user.firstName} ${user.lastName}`,
      department: user.department,
      semester: user.semester,
      bio: portfolio.bio,
      roles: user.roles.map((r) => ROLE_LABELS[r.role]),
      avatarUrl,
      previewImageUrl,
      assets: portfolio.assets.map((a) => ({
        id: a.id,
        kind: a.kind,
        mimeType: a.mimeType,
        url: mediaUrl(a.path) || "",
        // Authenticated upload paths need the share media proxy for logged-out viewers
        mediaUrl: a.path.startsWith("/")
          ? mediaUrl(a.path) || ""
          : `/api/portfolio/share/${token}/asset/${a.id}`,
      })),
    },
  });
}
