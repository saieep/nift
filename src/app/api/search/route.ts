import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = new URL(req.url).searchParams.get("q")?.trim() || "";
  if (q.length < 1) {
    return NextResponse.json({ people: [], requests: [], posts: [] });
  }

  const [people, requests, posts] = await Promise.all([
    prisma.user.findMany({
      where: {
        OR: [
          { firstName: { contains: q } },
          { lastName: { contains: q } },
          { department: { contains: q } },
          { email: { contains: q } },
        ],
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        department: true,
        avatarPath: true,
        roles: { select: { role: true } },
      },
      take: 8,
    }),
    prisma.request.findMany({
      where: {
        status: { not: "CANCELLED" },
        OR: [{ title: { contains: q } }],
      },
      select: {
        id: true,
        title: true,
        type: true,
        status: true,
        owner: { select: { firstName: true, lastName: true } },
      },
      take: 8,
      orderBy: { createdAt: "desc" },
    }),
    prisma.post.findMany({
      where: { caption: { contains: q } },
      select: {
        id: true,
        caption: true,
        createdAt: true,
        author: {
          select: { id: true, firstName: true, lastName: true, avatarPath: true },
        },
      },
      take: 8,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({ people, requests, posts });
}
