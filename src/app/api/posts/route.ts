import { NextResponse } from "next/server";
import { AssetKind } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isImageMime, isVideoMime, saveUpload } from "@/lib/uploads";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const posts = await prisma.post.findMany({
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
    take: 50,
  });

  return NextResponse.json({ posts });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const form = await req.formData();
  const caption = String(form.get("caption") || "").trim();
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);

  if (files.length === 0) {
    return NextResponse.json({ error: "At least one image or video is required" }, { status: 400 });
  }

  const assets: { path: string; mimeType: string; kind: AssetKind; sortOrder: number }[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if (!isImageMime(file.type) && !isVideoMime(file.type)) {
      return NextResponse.json({ error: "Only images or videos allowed" }, { status: 400 });
    }
    const saved = await saveUpload(file, `posts/${session.user.id}`);
    assets.push({
      path: saved.path,
      mimeType: saved.mimeType,
      kind: isVideoMime(file.type) ? AssetKind.VIDEO : AssetKind.IMAGE,
      sortOrder: i,
    });
  }

  const post = await prisma.post.create({
    data: {
      authorId: session.user.id,
      caption,
      assets: { create: assets },
    },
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
  });

  return NextResponse.json({ post }, { status: 201 });
}
