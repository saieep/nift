import { NextResponse } from "next/server";
import { AssetKind } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isImageMime, isVideoMime, saveUpload } from "@/lib/uploads";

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

  if (!isImageMime(file.type) && !isVideoMime(file.type)) {
    return NextResponse.json({ error: "Only images or videos allowed" }, { status: 400 });
  }

  const saved = await saveUpload(file, `portfolio/${session.user.id}`);
  const kind = isVideoMime(file.type) ? AssetKind.VIDEO : AssetKind.IMAGE;

  const portfolio = await prisma.portfolio.upsert({
    where: { userId: session.user.id },
    create: { userId: session.user.id, bio: "" },
    update: {},
  });

  const count = await prisma.portfolioAsset.count({ where: { portfolioId: portfolio.id } });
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
}
