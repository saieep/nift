import { MentorStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const personSelect = {
  id: true,
  firstName: true,
  lastName: true,
  department: true,
  avatarPath: true,
} as const;

export async function getProfileBundle(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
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

  if (!user) return null;

  const relations = await prisma.mentorRequest.findMany({
    where: {
      OR: [{ fromUserId: userId }, { toUserId: userId }],
      status: { in: [MentorStatus.ACCEPTED, MentorStatus.PENDING] },
    },
    include: {
      fromUser: { select: personSelect },
      toUser: { select: personSelect },
    },
    orderBy: { createdAt: "desc" },
  });

  const averageStars =
    user.reviewsReceived.length === 0
      ? null
      : user.reviewsReceived.reduce((s, r) => s + r.stars, 0) / user.reviewsReceived.length;

  return { user, relations, averageStars };
}
