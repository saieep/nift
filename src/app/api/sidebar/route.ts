import { NextResponse } from "next/server";
import { MentorStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  const me = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      department: true,
      semester: true,
      avatarPath: true,
      roles: { select: { role: true } },
      ownedGear: { take: 3, orderBy: { name: "asc" } },
      _count: { select: { ownedRequests: true, posts: true } },
    },
  });

  const conversations = await prisma.conversation.findMany({
    where: { OR: [{ ownerId: userId }, { applicantId: userId }] },
    include: {
      request: { select: { title: true } },
      owner: {
        select: { id: true, firstName: true, lastName: true, avatarPath: true },
      },
      applicant: {
        select: { id: true, firstName: true, lastName: true, avatarPath: true },
      },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
    take: 12,
  });

  const threads = await Promise.all(
    conversations.map(async (c) => {
      const lastRead =
        c.ownerId === userId ? c.ownerLastReadAt : c.applicantLastReadAt;
      const unread = await prisma.message.count({
        where: {
          conversationId: c.id,
          senderId: { not: userId },
          ...(lastRead ? { createdAt: { gt: lastRead } } : {}),
        },
      });
      const peer = c.ownerId === userId ? c.applicant : c.owner;
      return {
        id: c.id,
        requestTitle: c.request.title,
        peer,
        lastMessage: c.messages[0] || null,
        unread,
      };
    })
  );

  const pendingMentor = await prisma.mentorRequest.findMany({
    where: { toUserId: userId, status: MentorStatus.PENDING },
    include: {
      fromUser: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          department: true,
          avatarPath: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  const suggested = await prisma.user.findMany({
    where: {
      id: { not: userId },
      mentorRequestsReceived: {
        none: { fromUserId: userId, status: { in: [MentorStatus.PENDING, MentorStatus.ACCEPTED] } },
      },
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      department: true,
      avatarPath: true,
      roles: { select: { role: true } },
    },
    take: 6,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    me,
    threads,
    pendingMentor,
    suggested,
  });
}
