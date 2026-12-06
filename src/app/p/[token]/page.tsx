import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { mediaUrl } from "@/lib/media";
import { ROLE_LABELS } from "@/lib/roles";
import {
  PublicPortfolioShare,
  type PublicPortfolioPayload,
} from "@/components/PublicPortfolioShare";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Shared portfolio · NIFT Crew",
};

async function loadPortfolio(token: string): Promise<PublicPortfolioPayload | null> {
  const link = await prisma.portfolioShareLink.findUnique({
    where: { token },
    include: {
      user: {
        select: {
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

  if (!link || link.revokedAt) return null;
  const user = link.user;
  const portfolio = user.portfolio;
  if (!portfolio) return null;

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

  return {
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
      mediaUrl: a.path.startsWith("/")
        ? mediaUrl(a.path) || ""
        : `/api/portfolio/share/${token}/asset/${a.id}`,
    })),
  };
}

export default async function PublicPortfolioPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const portfolio = await loadPortfolio(token);
  if (!portfolio) notFound();

  return <PublicPortfolioShare portfolio={portfolio} />;
}
