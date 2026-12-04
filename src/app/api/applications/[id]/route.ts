import { NextResponse } from "next/server";
import { ApplicationStatus } from "@prisma/client";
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

  const application = await prisma.application.findUnique({
    where: { id },
    include: { request: true },
  });

  if (!application) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (application.request.ownerId !== session.user.id) {
    return NextResponse.json({ error: "Only request owner can decide" }, { status: 403 });
  }

  if (action === "accept") {
    const updated = await prisma.application.update({
      where: { id },
      data: { status: ApplicationStatus.ACCEPTED },
    });
    return NextResponse.json({ application: updated });
  }

  if (action === "reject") {
    const updated = await prisma.application.update({
      where: { id },
      data: { status: ApplicationStatus.REJECTED },
    });
    return NextResponse.json({ application: updated });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
