import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createShareToken, portfolioSharePath } from "@/lib/share-links";
import { getPublicOrigin } from "@/lib/public-origin";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const links = await prisma.portfolioShareLink.findMany({
    where: { userId: session.user.id, revokedAt: null },
    orderBy: { createdAt: "desc" },
    select: { id: true, token: true, createdAt: true },
  });

  return NextResponse.json({
    links: links.map((l) => ({
      id: l.id,
      token: l.token,
      path: portfolioSharePath(l.token),
      createdAt: l.createdAt.toISOString(),
    })),
  });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const portfolio = await prisma.portfolio.findUnique({
    where: { userId: session.user.id },
    select: { id: true, assets: { select: { id: true }, take: 1 } },
  });
  if (!portfolio || portfolio.assets.length === 0) {
    return NextResponse.json(
      { error: "Add at least one portfolio item before sharing" },
      { status: 400 }
    );
  }

  const token = createShareToken();
  const link = await prisma.portfolioShareLink.create({
    data: { userId: session.user.id, token },
  });

  const origin = getPublicOrigin(req.headers);
  const path = portfolioSharePath(token);
  return NextResponse.json(
    {
      link: {
        id: link.id,
        token: link.token,
        path,
        url: `${origin}${path}`,
        createdAt: link.createdAt.toISOString(),
      },
    },
    { status: 201 }
  );
}

const revokeSchema = z.object({
  id: z.string().min(1).optional(),
  token: z.string().min(1).optional(),
}).refine((d) => Boolean(d.id || d.token), { message: "id or token required" });

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = revokeSchema.parse(await req.json());
    const link = await prisma.portfolioShareLink.findFirst({
      where: {
        userId: session.user.id,
        revokedAt: null,
        ...(data.id ? { id: data.id } : { token: data.token }),
      },
    });
    if (!link) {
      return NextResponse.json({ error: "Share link not found" }, { status: 404 });
    }

    const updated = await prisma.portfolioShareLink.update({
      where: { id: link.id },
      data: { revokedAt: new Date() },
    });

    return NextResponse.json({
      link: {
        id: updated.id,
        token: updated.token,
        revokedAt: updated.revokedAt?.toISOString() ?? null,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || "Invalid" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
