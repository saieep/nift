import { NextResponse } from "next/server";
import { ApplicationStatus, RequestStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: requestId } = await context.params;
  const body = await req.json().catch(() => ({}));
  const note = String(body.note || "").trim();

  const request = await prisma.request.findUnique({ where: { id: requestId } });
  if (!request || request.status === RequestStatus.CANCELLED) {
    return NextResponse.json({ error: "Request not available" }, { status: 404 });
  }
  if (request.status === RequestStatus.COMPLETED) {
    return NextResponse.json({ error: "Request already completed" }, { status: 400 });
  }
  if (request.ownerId === session.user.id) {
    return NextResponse.json({ error: "Cannot apply to your own request" }, { status: 400 });
  }

  const portfolio = await prisma.portfolio.findUnique({
    where: { userId: session.user.id },
    include: { assets: true },
  });
  if (!portfolio || portfolio.assets.length < 1) {
    return NextResponse.json(
      { error: "Portfolio with at least one asset is required before applying" },
      { status: 400 }
    );
  }

  const existing = await prisma.application.findUnique({
    where: {
      requestId_applicantId: { requestId, applicantId: session.user.id },
    },
  });
  if (existing) {
    return NextResponse.json({ error: "Already applied" }, { status: 409 });
  }

  const applicant = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { firstName: true, lastName: true },
  });

  const result = await prisma.$transaction(async (tx) => {
    const application = await tx.application.create({
      data: {
        requestId,
        applicantId: session.user.id,
        note,
        status: ApplicationStatus.PENDING,
      },
    });

    const conversation = await tx.conversation.create({
      data: {
        requestId,
        ownerId: request.ownerId,
        applicantId: session.user.id,
        messages: note
          ? {
              create: {
                senderId: session.user.id,
                body: note,
              },
            }
          : undefined,
      },
    });

    if (request.status === RequestStatus.OPEN) {
      await tx.request.update({
        where: { id: requestId },
        data: { status: RequestStatus.IN_PROGRESS },
      });
    }

    const who = applicant
      ? `${applicant.firstName} ${applicant.lastName}`
      : "Someone";
    await createNotification(
      {
        userId: request.ownerId,
        type: "APPLICATION_RECEIVED",
        title: "New application",
        body: `${who} applied to “${request.title}”`,
        href: `/requests/${requestId}`,
      },
      tx
    );

    if (note) {
      await createNotification(
        {
          userId: request.ownerId,
          type: "MESSAGE",
          title: "New chat message",
          body: `${who}: ${note.slice(0, 120)}`,
          href: `/chat/${conversation.id}`,
        },
        tx
      );
    }

    return { application, conversation };
  });

  return NextResponse.json(result, { status: 201 });
}
