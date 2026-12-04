import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ALL_ROLES } from "@/lib/roles";
import { Role } from "@prisma/client";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      roles: true,
      portfolio: { include: { assets: { orderBy: { sortOrder: "asc" } } } },
      ownedGear: { orderBy: { name: "asc" } },
      reviewsReceived: {
        include: { fromUser: { select: { id: true, firstName: true, lastName: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return NextResponse.json({ user });
}

const updateSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  department: z.string().min(1).optional(),
  semester: z.coerce.number().int().min(1).max(10).optional(),
  bio: z.string().optional(),
  roles: z.array(z.enum(ALL_ROLES as [Role, ...Role[]])).min(1).optional(),
});

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = updateSchema.parse(await req.json());
    const userId = session.user.id;

    if (data.roles) {
      await prisma.userRole.deleteMany({ where: { userId } });
      await prisma.userRole.createMany({
        data: data.roles.map((role) => ({ userId, role })),
      });
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        department: data.department,
        semester: data.semester,
      },
    });

    if (data.bio !== undefined) {
      await prisma.portfolio.upsert({
        where: { userId },
        create: { userId, bio: data.bio },
        update: { bio: data.bio },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || "Invalid" }, { status: 400 });
    }
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
