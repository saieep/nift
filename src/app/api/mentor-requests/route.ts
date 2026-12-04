import { NextResponse } from "next/server";
import { MentorKind, MentorStatus } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

    const target = await prisma.user.findUnique({ where: { id: data.toUserId } });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const existing = await prisma.mentorRequest.findUnique({
      where: {
        fromUserId_toUserId_kind: {
          fromUserId: session.user.id,
          toUserId: data.toUserId,
          kind: data.kind as MentorKind,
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
        kind: data.kind as MentorKind,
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
