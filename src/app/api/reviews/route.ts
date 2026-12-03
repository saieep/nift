import { NextResponse } from "next/server";
import { ApplicationStatus, RequestStatus } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  requestId: z.string().min(1),
  toUserId: z.string().min(1),
  stars: z.number().int().min(1).max(5),
  text: z.string().min(1).max(2000),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = schema.parse(await req.json());
    const request = await prisma.request.findUnique({
      where: { id: data.requestId },
      include: {
        applications: {
          where: { status: ApplicationStatus.ACCEPTED },
        },
      },
    });

    if (!request || request.status !== RequestStatus.COMPLETED) {
      return NextResponse.json(
        { error: "Reviews only allowed after request is completed" },
        { status: 400 }
      );
    }

    const fromId = session.user.id;
    const toId = data.toUserId;
    if (fromId === toId) {
      return NextResponse.json({ error: "Cannot review yourself" }, { status: 400 });
    }

    const acceptedIds = new Set(request.applications.map((a) => a.applicantId));
    const participants = new Set<string>([request.ownerId, ...acceptedIds]);
    if (!participants.has(fromId) || !participants.has(toId)) {
      return NextResponse.json(
        { error: "Reviews only between owner and accepted participants" },
        { status: 403 }
      );
    }

    const review = await prisma.review.create({
      data: {
        requestId: data.requestId,
        fromUserId: fromId,
        toUserId: toId,
        stars: data.stars,
        text: data.text.trim(),
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || "Invalid" }, { status: 400 });
    }
    if ((err as { code?: string })?.code === "P2002") {
      return NextResponse.json({ error: "Already reviewed this person for this request" }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
