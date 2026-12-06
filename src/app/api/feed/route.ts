import { NextResponse } from "next/server";
import { RequestType } from "@prisma/client";
import { auth } from "@/lib/auth";
import { compareFeedItems, postHasImage } from "@/lib/feed-sort";
import { prisma } from "@/lib/prisma";
import { ALL_REQUEST_TYPES, REQUEST_TYPE_LABELS } from "@/lib/roles";

function matchRequestTypes(q: string): RequestType[] {
  const lower = q.toLowerCase();
  return ALL_REQUEST_TYPES.filter((type) => {
    const label = REQUEST_TYPE_LABELS[type].toLowerCase();
    return label.includes(lower) || type.toLowerCase().includes(lower);
  });
}

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const role = searchParams.get("role");
  const department = (searchParams.get("department") || "").trim();
  const requestTypes = q ? matchRequestTypes(q) : [];

  const [members, postsRaw, requests] = await Promise.all([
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
        createdAt: true,
        roles: { select: { role: true } },
        portfolio: { select: { bio: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.post.findMany({
      where: q
        ? {
            OR: [
              { caption: { contains: q } },
              {
                author: {
                  OR: [
                    { firstName: { contains: q } },
                    { lastName: { contains: q } },
                  ],
                },
              },
            ],
          }
        : undefined,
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
        _count: { select: { likes: true } },
        likes: {
          where: { userId: session.user.id },
          select: { id: true },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.request.findMany({
      where: {
        status: { in: ["OPEN", "IN_PROGRESS"] },
        ...(q
          ? {
              OR: [
                { title: { contains: q } },
                ...(requestTypes.length
                  ? [{ type: { in: requestTypes } }]
                  : []),
              ],
            }
          : {}),
      },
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

  // Image portfolio posts first (by recency), then non-image posts by recency.
  const postsSorted = [...postsRaw].sort((a, b) =>
    compareFeedItems(
      {
        bucket: postHasImage(a.assets) ? 0 : 1,
        at: a.createdAt.getTime(),
      },
      {
        bucket: postHasImage(b.assets) ? 0 : 1,
        at: b.createdAt.getTime(),
      }
    )
  );

  const postsWithLikes = postsSorted.map(({ likes, _count, ...post }) => ({
    ...post,
    likeCount: _count.likes,
    likedByMe: likes.length > 0,
  }));

  return NextResponse.json({ members, posts: postsWithLikes, requests });
}
