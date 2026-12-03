import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ ownerId: session.user.id }, { applicantId: session.user.id }],
    },
    include: {
      request: { select: { id: true, title: true, type: true, status: true } },
      owner: { select: { id: true, firstName: true, lastName: true } },
      applicant: { select: { id: true, firstName: true, lastName: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ conversations });
}
