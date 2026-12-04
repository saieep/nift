import { NextResponse } from "next/server";
import { ApplicationStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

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

  if (action === "accept" || action === "reject") {
    const updated = await prisma.application.update({
      where: { id },
      data: {
        status:
          action === "accept"
            ? ApplicationStatus.ACCEPTED
            : ApplicationStatus.REJECTED,
      },
    });
    await createNotification({
      userId: application.applicantId,
      type: action === "accept" ? "APPLICATION_ACCEPTED" : "APPLICATION_REJECTED",
      title: action === "accept" ? "Application accepted" : "Application rejected",
      body: `Your application to “${application.request.title}” was ${action === "accept" ? "accepted" : "rejected"}.`,
      href: `/requests/${application.requestId}`,
    });
    return NextResponse.json({ application: updated });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
