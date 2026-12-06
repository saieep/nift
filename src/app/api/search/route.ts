import { NextResponse } from "next/server";
import { Role, RequestStatus, RequestType } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ALL_ROLES, ALL_REQUEST_TYPES, ROLE_LABELS, REQUEST_TYPE_LABELS } from "@/lib/roles";

const TYPEAHEAD_LIMIT = 5;
const PAGE_LIMIT = 20;

function matchRoles(q: string): Role[] {
  const lower = q.toLowerCase();
  return ALL_ROLES.filter((role) => {
    const label = ROLE_LABELS[role].toLowerCase();
    return label.includes(lower) || role.toLowerCase().includes(lower);
  });
}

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
  const roleFilter = (searchParams.get("role") || "").trim();
  const departmentFilter = (searchParams.get("department") || "").trim();
  const scope = searchParams.get("scope") || "typeahead";
  const limit = scope === "page" ? PAGE_LIMIT : TYPEAHEAD_LIMIT;

  if (!q || q.length < 1) {
    return NextResponse.json({
      people: [],
      requests: [],
      posts: [],
      gear: [],
      query: q,
    });
  }

  const roles = matchRoles(q);
  const requestTypes = matchRequestTypes(q);

  // SQLite LIKE via Prisma `contains` is case-insensitive for ASCII.
  const [people, requests, posts, gear] = await Promise.all([
    prisma.user.findMany({
      where: {
        AND: [
          {
            OR: [
              { firstName: { contains: q } },
              { lastName: { contains: q } },
              { department: { contains: q } },
              { email: { contains: q } },
              ...(roles.length ? [{ roles: { some: { role: { in: roles } } } }] : []),
            ],
          },
          ...(departmentFilter
            ? [{ department: { contains: departmentFilter } }]
            : []),
          ...(roleFilter
            ? [{ roles: { some: { role: roleFilter as Role } } }]
            : []),
        ],
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        department: true,
        semester: true,
        avatarPath: true,
        roles: { select: { role: true } },
      },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      take: limit,
    }),
    prisma.request.findMany({
      where: {
        status: { in: [RequestStatus.OPEN, RequestStatus.IN_PROGRESS] },
        OR: [
          { title: { contains: q } },
          ...(requestTypes.length ? [{ type: { in: requestTypes } }] : []),
        ],
      },
      select: {
        id: true,
        title: true,
        type: true,
        status: true,
        createdAt: true,
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarPath: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    prisma.post.findMany({
      where: {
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
      },
      select: {
        id: true,
        caption: true,
        createdAt: true,
        author: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarPath: true,
          },
        },
        assets: {
          select: { id: true, path: true, kind: true },
          orderBy: { sortOrder: "asc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    prisma.ownedGear.findMany({
      where: {
        OR: [{ name: { contains: q } }, { description: { contains: q } }],
        ...(departmentFilter
          ? { user: { department: { contains: departmentFilter } } }
          : {}),
      },
      select: {
        id: true,
        name: true,
        description: true,
        available: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarPath: true,
            department: true,
          },
        },
      },
      orderBy: { name: "asc" },
      take: limit,
    }),
  ]);

  return NextResponse.json({
    people,
    requests,
    posts,
    gear,
    query: q,
  });
}
