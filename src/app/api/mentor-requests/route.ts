import { NextResponse } from "next/server";
import { MentorKind, MentorStatus } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateMentorBuddyRelation } from "@/lib/tiers";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope") || "mine";
  const userId = session.user.id;

  if (scope === "pending_inbox") {
    const pending = await prisma.mentorRequest.findMany({
      where: { toUserId: userId, status: MentorStatus.PENDING },
      include: {
        fromUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            department: true,
            semester: true,
            avatarPath: true,
            roles: { select: { role: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ requests: pending });
  }

  const [sent, received, accepted] = await Promise.all([
    prisma.mentorRequest.findMany({
      where: { fromUserId: userId },
      include: {
        toUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            department: true,
            semester: true,
            avatarPath: true,
            roles: { select: { role: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.mentorRequest.findMany({
      where: { toUserId: userId },
      include: {
        fromUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            department: true,
            semester: true,
            avatarPath: true,
            roles: { select: { role: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.mentorRequest.findMany({
      where: {
        status: MentorStatus.ACCEPTED,
        OR: [{ fromUserId: userId }, { toUserId: userId }],
      },
      include: {
        fromUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            department: true,
            semester: true,
            avatarPath: true,
            roles: { select: { role: true } },
          },
        },
        toUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            department: true,
            semester: true,
            avatarPath: true,
            roles: { select: { role: true } },
          },
        },
      },
    }),
  ]);

  return NextResponse.json({ sent, received, accepted });
}

const createSchema = z.object({
  toUserId: z.string().min(1),
  kind: z.enum(["BUDDY", "MENTOR"]),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = createSchema.parse(await req.json());
    if (data.toUserId === session.user.id) {
      return NextResponse.json({ error: "Cannot request yourself" }, { status: 400 });
    }

    const [fromUser, target] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { id: true, semester: true },
      }),
      prisma.user.findUnique({
        where: { id: data.toUserId },
        select: { id: true, semester: true },
      }),
    ]);

    if (!fromUser || !target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const kind = data.kind as MentorKind;
    const eligibility = validateMentorBuddyRelation({
      kind,
      fromSemester: fromUser.semester,
      toSemester: target.semester,
    });
    if (!eligibility.ok) {
      return NextResponse.json({ error: eligibility.error }, { status: eligibility.status });
    }

    if (kind === MentorKind.MENTOR) {
      const existingMentor = await prisma.mentorRequest.findFirst({
        where: {
          fromUserId: session.user.id,
          kind: MentorKind.MENTOR,
          status: { in: [MentorStatus.PENDING, MentorStatus.ACCEPTED] },
        },
      });
      if (existingMentor) {
        return NextResponse.json(
          { error: "You already have a mentor request or mentor" },
          { status: 409 }
        );
      }
    }

    const existing = await prisma.mentorRequest.findUnique({
      where: {
        fromUserId_toUserId_kind: {
          fromUserId: session.user.id,
          toUserId: data.toUserId,
          kind,
        },
      },
    });

    if (existing) {
      if (existing.status === MentorStatus.PENDING || existing.status === MentorStatus.ACCEPTED) {
        return NextResponse.json(
          { error: `Already ${existing.status.toLowerCase()} for this ${data.kind.toLowerCase()}` },
          { status: 409 }
        );
      }
      // Re-request after decline: re-check one-mentor (already done above for MENTOR)
      const updated = await prisma.mentorRequest.update({
        where: { id: existing.id },
        data: { status: MentorStatus.PENDING, createdAt: new Date() },
      });
      return NextResponse.json({ request: updated }, { status: 200 });
    }

    const request = await prisma.mentorRequest.create({
      data: {
        fromUserId: session.user.id,
        toUserId: data.toUserId,
        kind,
        status: MentorStatus.PENDING,
      },
    });
    return NextResponse.json({ request }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || "Invalid" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
