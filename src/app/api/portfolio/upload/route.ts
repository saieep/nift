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

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "file required" }, { status: 400 });
  }

  const imageOk = isImageMime(file.type) && isAllowedImageMime(file.type);
  const videoOk = isVideoMime(file.type) && isAllowedVideoMime(file.type);
  if (!imageOk && !videoOk) {
    return NextResponse.json(
      { error: "Only JPEG/PNG/WebP/GIF images or MP4/WebM videos allowed" },
      { status: 400 }
    );
  }

  try {
    const saved = await saveUpload(
      file,
      `portfolio/${session.user.id}`,
      mediaUploadOptions()
    );
    const kind = isVideoMime(file.type) ? AssetKind.VIDEO : AssetKind.IMAGE;

    const portfolio = await prisma.portfolio.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, bio: "" },
      update: {},
    });

    const count = await prisma.portfolioAsset.count({
      where: { portfolioId: portfolio.id },
    });
    const asset = await prisma.portfolioAsset.create({
      data: {
        portfolioId: portfolio.id,
        path: saved.path,
        mimeType: saved.mimeType,
        kind,
        sortOrder: count,
      },
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    if (err instanceof UploadError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
