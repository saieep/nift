import { NextResponse } from "next/server";
import { ApplicationStatus, MentorStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type NotificationItem = {
  id: string;
  type: "message" | "mentor" | "application_new" | "application_status";
  title: string;
  body: string;
  href: string;
  createdAt: string;
};

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  const [conversations, pendingMentor, newApplications, myAppStatuses] =
    await Promise.all([
      prisma.conversation.findMany({
        where: { OR: [{ ownerId: userId }, { applicantId: userId }] },
        include: {
          request: { select: { title: true } },
          owner: { select: { id: true, firstName: true, lastName: true } },
          applicant: { select: { id: true, firstName: true, lastName: true } },
          messages: {
            where: { senderId: { not: userId } },
            orderBy: { createdAt: "desc" },
            take: 50,
          },
        },
        take: 20,
      }),
      prisma.mentorRequest.findMany({
        where: { toUserId: userId, status: MentorStatus.PENDING },
        include: {
          fromUser: {
            select: { id: true, firstName: true, lastName: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 12,
      }),
      prisma.application.findMany({
        where: {
          status: ApplicationStatus.PENDING,
          request: { ownerId: userId },
        },
        include: {
          applicant: {
            select: { id: true, firstName: true, lastName: true },
          },
          request: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 12,
      }),
      prisma.application.findMany({
        where: {
          applicantId: userId,
          status: {
            in: [ApplicationStatus.ACCEPTED, ApplicationStatus.REJECTED],
          },
        },
        include: {
          request: {
            select: {
              id: true,
              title: true,
              owner: { select: { firstName: true, lastName: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 12,
      }),
    ]);

  const items: NotificationItem[] = [];

  for (const c of conversations) {
    const lastRead =
      c.ownerId === userId ? c.ownerLastReadAt : c.applicantLastReadAt;
    const unreadMessages = c.messages.filter(
      (m) => !lastRead || m.createdAt > lastRead
    );
    if (unreadMessages.length === 0) continue;

    const peer = c.ownerId === userId ? c.applicant : c.owner;
    const unread = unreadMessages.length;
    items.push({
      id: `msg-${c.id}`,
      type: "message",
      title: `${peer.firstName} ${peer.lastName}`,
      body:
        unread === 1
          ? `New message about “${c.request.title}”`
          : `${unread} unread messages about “${c.request.title}”`,
      href: `/chat/${c.id}`,
      createdAt: unreadMessages[0].createdAt.toISOString(),
    });
  }

  for (const m of pendingMentor) {
    items.push({
      id: `mentor-${m.id}`,
      type: "mentor",
      title: `${m.fromUser.firstName} ${m.fromUser.lastName}`,
      body: `Wants to be your ${m.kind.toLowerCase()}`,
      href: "/network",
      createdAt: m.createdAt.toISOString(),
    });
  }

  for (const a of newApplications) {
    items.push({
      id: `app-new-${a.id}`,
      type: "application_new",
      title: `${a.applicant.firstName} ${a.applicant.lastName}`,
      body: `Applied to “${a.request.title}”`,
      href: `/requests/${a.request.id}`,
      createdAt: a.createdAt.toISOString(),
    });
  }

  for (const a of myAppStatuses) {
    const statusWord =
      a.status === ApplicationStatus.ACCEPTED ? "accepted" : "declined";
    items.push({
      id: `app-status-${a.id}`,
      type: "application_status",
      title: `Application ${statusWord}`,
      body: `“${a.request.title}” · ${a.request.owner.firstName} ${a.request.owner.lastName}`,
      href: `/requests/${a.request.id}`,
      createdAt: a.createdAt.toISOString(),
    });
  }

  items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return NextResponse.json({ items: items.slice(0, 30) });
}
