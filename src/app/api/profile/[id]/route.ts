import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      department: true,
      semester: true,
      createdAt: true,
      roles: true,
      portfolio: { include: { assets: { orderBy: { sortOrder: "asc" } } } },
      ownedGear: { orderBy: { name: "asc" } },
      reviewsReceived: {
        include: {
          fromUser: { select: { id: true, firstName: true, lastName: true } },
          request: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const avg =
    user.reviewsReceived.length === 0
      ? null
      : user.reviewsReceived.reduce((s, r) => s + r.stars, 0) / user.reviewsReceived.length;

  return NextResponse.json({ user, averageStars: avg });
}
