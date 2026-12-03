import { notFound } from "next/navigation";
import { requireSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { ProfileClient } from "@/components/ProfileClient";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const me = await requireSessionUser();
  const { id } = await params;

  if (id === me.id) {
    // same page content; keep URL distinct but reuse query
  }

  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      roles: true,
      portfolio: { include: { assets: { orderBy: { sortOrder: "asc" } } } },
      ownedGear: { orderBy: { name: "asc" } },
      reviewsReceived: {
        include: { fromUser: { select: { firstName: true, lastName: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!user) notFound();

  const averageStars =
    user.reviewsReceived.length === 0
      ? null
      : user.reviewsReceived.reduce((s, r) => s + r.stars, 0) / user.reviewsReceived.length;

  return (
    <ProfileClient
      editable={user.id === me.id}
      user={user}
      averageStars={averageStars}
    />
  );
}
