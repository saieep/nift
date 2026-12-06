import { NextResponse } from "next/server";
import { MentorKind, MentorStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateMentorBuddyRelation } from "@/lib/tiers";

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

  const request = await prisma.mentorRequest.findUnique({
    where: { id },
    include: {
      fromUser: { select: { id: true, semester: true } },
      toUser: { select: { id: true, semester: true } },
    },
  });
  if (!request) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (action === "leave") {
    // Mentee or mentor/buddy either side may leave an ACCEPTED link
    if (request.status !== MentorStatus.ACCEPTED) {
      return NextResponse.json({ error: "Only accepted links can be left" }, { status: 400 });
    }
    if (
      request.fromUserId !== session.user.id &&
      request.toUserId !== session.user.id
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const updated = await prisma.mentorRequest.update({
      where: { id },
      data: { status: MentorStatus.DECLINED },
    });
    return NextResponse.json({ request: updated });
  }

  if (action === "cancel") {
    // Requester can cancel their own PENDING request
    if (request.fromUserId !== session.user.id) {
      return NextResponse.json({ error: "Only the requester can cancel" }, { status: 403 });
    }
    if (request.status !== MentorStatus.PENDING) {
      return NextResponse.json({ error: "Only pending requests can be cancelled" }, { status: 400 });
    }
    const updated = await prisma.mentorRequest.update({
      where: { id },
      data: { status: MentorStatus.DECLINED },
    });
    return NextResponse.json({ request: updated });
  }

  if (action !== "accept" && action !== "decline") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  if (request.toUserId !== session.user.id) {
    return NextResponse.json({ error: "Only the recipient can respond" }, { status: 403 });
  }
  if (request.status !== MentorStatus.PENDING) {
    return NextResponse.json({ error: "Request already decided" }, { status: 400 });
  }

  if (action === "decline") {
    const updated = await prisma.mentorRequest.update({
      where: { id },
      data: { status: MentorStatus.DECLINED },
    });
    return NextResponse.json({ request: updated });
  }

  // accept — re-validate tiers and one-mentor rule at accept time
  const eligibility = validateMentorBuddyRelation({
    kind: request.kind,
    fromSemester: request.fromUser.semester,
    toSemester: request.toUser.semester,
  });
  if (!eligibility.ok) {
    return NextResponse.json({ error: eligibility.error }, { status: eligibility.status });
  }

  if (request.kind === MentorKind.MENTOR) {
    const otherAccepted = await prisma.mentorRequest.findFirst({
      where: {
        fromUserId: request.fromUserId,
        kind: MentorKind.MENTOR,
        status: MentorStatus.ACCEPTED,
        id: { not: request.id },
      },
    });
    if (otherAccepted) {
      return NextResponse.json(
        { error: "This person already has a mentor" },
        { status: 409 }
      );
    }
  }

  const updated = await prisma.mentorRequest.update({
    where: { id },
    data: { status: MentorStatus.ACCEPTED },
  });

  return NextResponse.json({ request: updated });
}
