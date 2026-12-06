import { NextResponse } from "next/server";
import { AssetKind } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  UploadError,
  isAllowedImageMime,
  isAllowedVideoMime,
  isImageMime,
  isVideoMime,
  mediaUploadOptions,
  saveUpload,
} from "@/lib/uploads";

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
      _count: { select: { likes: true } },
      likes: {
        where: { userId: session.user.id },
        select: { id: true },
        take: 1,
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({
    posts: posts.map(({ likes, _count, ...post }) => ({
      ...post,
      likeCount: _count.likes,
      likedByMe: likes.length > 0,
    })),
  });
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

  try {
    const assets: { path: string; mimeType: string; kind: AssetKind; sortOrder: number }[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const imageOk = isImageMime(file.type) && isAllowedImageMime(file.type);
      const videoOk = isVideoMime(file.type) && isAllowedVideoMime(file.type);
      if (!imageOk && !videoOk) {
        return NextResponse.json(
          { error: "Only JPEG/PNG/WebP/GIF images or MP4/WebM videos allowed" },
          { status: 400 }
        );
      }
      const saved = await saveUpload(
        file,
        `posts/${session.user.id}`,
        mediaUploadOptions()
      );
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
  } catch (err) {
    if (err instanceof UploadError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
