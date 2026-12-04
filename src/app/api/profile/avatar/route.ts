import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  UploadError,
  avatarUploadOptions,
  isAllowedImageMime,
  isImageMime,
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
  if (!isImageMime(file.type) || !isAllowedImageMime(file.type)) {
    return NextResponse.json({ error: "Avatar must be a JPEG, PNG, WebP, or GIF" }, { status: 400 });
  }

  try {
    const saved = await saveUpload(
      file,
      `avatars/${session.user.id}`,
      avatarUploadOptions()
    );
    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: { avatarPath: saved.path },
      select: { id: true, avatarPath: true },
    });
    return NextResponse.json({ user });
  } catch (err) {
    if (err instanceof UploadError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
