import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const role = searchParams.get("role");
  const department = (searchParams.get("department") || "").trim();

  const members = await prisma.user.findMany({
    where: {
      ...(q
        ? {
            OR: [
              { firstName: { contains: q } },
              { lastName: { contains: q } },
              { email: { contains: q } },
              { department: { contains: q } },
            ],
          }
        : {}),
      ...(department ? { department: { contains: department } } : {}),
      ...(role
        ? { roles: { some: { role: role as Role } } }
        : {}),
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      department: true,
      semester: true,
      avatarPath: true,
      roles: { select: { role: true } },
      portfolio: { select: { bio: true } },
      _count: { select: { reviewsReceived: true } },
    },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    take: 100,
  });

  return NextResponse.json({ members });
}
