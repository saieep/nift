import { NextResponse } from "next/server";
import { RequestStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const request = await prisma.request.findUnique({
    where: { id },
    include: {
      owner: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          department: true,
          semester: true,
          roles: true,
        },
      },
      applications: {
        include: {
          applicant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              department: true,
              portfolio: { include: { assets: { take: 3 } } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
      reviews: {
        include: {
          fromUser: { select: { id: true, firstName: true, lastName: true } },
          toUser: { select: { id: true, firstName: true, lastName: true } },
        },
      },
      conversations: {
        where: {
          OR: [{ ownerId: session.user.id }, { applicantId: session.user.id }],
        },
        select: { id: true, applicantId: true, ownerId: true },
      },
    },
  });

  if (!request) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    request: {
      ...request,
      requirements: JSON.parse(request.requirementsJson),
    },
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const action = String(body.action || "");

  const request = await prisma.request.findUnique({ where: { id } });
  if (!request) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (request.ownerId !== session.user.id) {
    return NextResponse.json({ error: "Only owner can update status" }, { status: 403 });
  }

  if (action === "complete") {
    if (request.status === RequestStatus.CANCELLED) {
      return NextResponse.json({ error: "Cancelled requests cannot be completed" }, { status: 400 });
    }
    const updated = await prisma.request.update({
      where: { id },
      data: { status: RequestStatus.COMPLETED, completedAt: new Date() },
    });
    return NextResponse.json({ request: updated });
  }

  if (action === "cancel") {
    if (request.status === RequestStatus.COMPLETED) {
      return NextResponse.json({ error: "Completed requests cannot be cancelled" }, { status: 400 });
    }
    // Cancel deletes related chats (cascade via deleting conversations)
    await prisma.$transaction([
      prisma.message.deleteMany({
        where: { conversation: { requestId: id } },
      }),
      prisma.conversation.deleteMany({ where: { requestId: id } }),
      prisma.request.update({
        where: { id },
        data: { status: RequestStatus.CANCELLED },
      }),
    ]);
    return NextResponse.json({ ok: true });
  }

  if (action === "in_progress") {
    const updated = await prisma.request.update({
      where: { id },
      data: { status: RequestStatus.IN_PROGRESS },
    });
    return NextResponse.json({ request: updated });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
