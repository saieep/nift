import { requireSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { ProfileClient } from "@/components/ProfileClient";

export default async function MyProfilePage() {
  const sessionUser = await requireSessionUser();
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: sessionUser.id },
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

  const averageStars =
    user.reviewsReceived.length === 0
      ? null
      : user.reviewsReceived.reduce((s, r) => s + r.stars, 0) / user.reviewsReceived.length;

  return <ProfileClient editable user={user} averageStars={averageStars} />;
}
