import { NextResponse } from "next/server";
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

  const [members, posts, requests] = await Promise.all([
    prisma.user.findMany({
      where: {
        id: { not: session.user.id },
        ...(q
          ? {
              OR: [
                { firstName: { contains: q } },
                { lastName: { contains: q } },
                { department: { contains: q } },
              ],
            }
          : {}),
        ...(department ? { department: { contains: department } } : {}),
        ...(role ? { roles: { some: { role: role as never } } } : {}),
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
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.post.findMany({
      include: {
        author: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            department: true,
            avatarPath: true,
            roles: { select: { role: true } },
          },
        },
        assets: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.request.findMany({
      where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
      include: {
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarPath: true,
          },
        },
        _count: { select: { applications: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
  ]);

  return NextResponse.json({ members, posts, requests });
}
