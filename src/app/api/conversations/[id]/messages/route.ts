import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

async function canAccess(conversationId: string, userId: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
  });
  if (!conversation) return null;
  if (conversation.ownerId !== userId && conversation.applicantId !== userId) {
    return false;
  }
  return conversation;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const access = await canAccess(id, session.user.id);
  if (access === null) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (access === false) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const now = new Date();
  await prisma.conversation.update({
    where: { id },
    data:
      access.ownerId === session.user.id
        ? { ownerLastReadAt: now }
        : { applicantLastReadAt: now },
  });

  const messages = await prisma.message.findMany({
    where: { conversationId: id },
    include: {
      sender: {
        select: { id: true, firstName: true, lastName: true, avatarPath: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ conversation: access, messages });
}

const postSchema = z.object({
  body: z.string().min(1).max(4000),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const access = await canAccess(id, session.user.id);
  if (access === null) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (access === false) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const data = postSchema.parse(await req.json());
    const message = await prisma.message.create({
      data: {
        conversationId: id,
        senderId: session.user.id,
        body: data.body.trim(),
      },
      include: {
        sender: { select: { id: true, firstName: true, lastName: true, avatarPath: true } },
      },
    });
    const recipientId =
      access.ownerId === session.user.id ? access.applicantId : access.ownerId;
    await createNotification({
      userId: recipientId,
      type: "MESSAGE",
      title: "New chat message",
      body: `${message.sender.firstName}: ${data.body.trim().slice(0, 120)}`,
      href: `/chat/${id}`,
    });
    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || "Invalid" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
