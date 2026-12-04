import { NextResponse } from "next/server";
import { MentorStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

  const request = await prisma.mentorRequest.findUnique({ where: { id } });
  if (!request) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (request.toUserId !== session.user.id) {
    return NextResponse.json({ error: "Only the recipient can respond" }, { status: 403 });
  }
  if (request.status !== MentorStatus.PENDING) {
    return NextResponse.json({ error: "Request already decided" }, { status: 400 });
  }

  if (action !== "accept" && action !== "decline") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  const updated = await prisma.mentorRequest.update({
    where: { id },
    data: {
      status: action === "accept" ? MentorStatus.ACCEPTED : MentorStatus.DECLINED,
    },
  });

  return NextResponse.json({ request: updated });
}
