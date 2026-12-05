import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import sharp from "sharp";

/** Max bytes accepted for a single upload (images and videos). */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const ALLOWED_IMAGE_MIMES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export const ALLOWED_VIDEO_MIMES = ["video/mp4", "video/webm"] as const;

const AVATAR_MAX_PX = 512;
const MEDIA_MAX_PX = 1600;

export type SaveUploadOptions = {
  /** Max longest edge for images. Avatars ~512; portfolio/posts ~1600. */
  maxDimension?: number;
};

export function uploadRoot() {
  const dir = process.env.UPLOAD_DIR || "uploads";
  return path.isAbsolute(dir) ? dir : path.join(process.cwd(), dir);
}

export function isAllowedImageMime(mime: string) {
  return (ALLOWED_IMAGE_MIMES as readonly string[]).includes(mime.toLowerCase());
}

export function isAllowedVideoMime(mime: string) {
  return (ALLOWED_VIDEO_MIMES as readonly string[]).includes(mime.toLowerCase());
}

export function isImageMime(mime: string) {
  return mime.startsWith("image/");
}

export function isVideoMime(mime: string) {
  return mime.startsWith("video/");
}

/**
 * Persist an upload. Images are auto-rotated, metadata-stripped, resized,
 * and written as WebP. Videos are stored as-is after MIME/size checks.
 */
export async function saveUpload(
  file: File,
  subdir = "portfolio",
  options: SaveUploadOptions = {}
) {
  if (file.size <= 0) {
    throw new UploadError("Empty file", 400);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new UploadError(
      `File too large (max ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))}MB)`,
      400
    );
  }

  const mime = (file.type || "").toLowerCase();
  const bytes = Buffer.from(await file.arrayBuffer());

  if (isImageMime(mime)) {
    if (!isAllowedImageMime(mime)) {
      throw new UploadError("Unsupported image type", 400);
    }
    const maxDimension = options.maxDimension ?? MEDIA_MAX_PX;
    const processed = await sharp(bytes)
      .rotate()
      .resize(maxDimension, maxDimension, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer();

    const rel = path.join(subdir, `${randomUUID()}.webp`);
    const full = path.join(uploadRoot(), rel);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, processed);
    return { path: rel.replace(/\\/g, "/"), mimeType: "image/webp" };
  }

  if (isVideoMime(mime)) {
    if (!isAllowedVideoMime(mime)) {
      throw new UploadError("Unsupported video type", 400);
    }
    const ext = path.extname(file.name) || guessExt(mime);
    const rel = path.join(subdir, `${randomUUID()}${ext}`);
    const full = path.join(uploadRoot(), rel);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, bytes);
    return { path: rel.replace(/\\/g, "/"), mimeType: mime };
  }

  throw new UploadError("Only images or videos allowed", 400);
}

/** Convenience defaults for avatar uploads. */
export function avatarUploadOptions(): SaveUploadOptions {
  return { maxDimension: AVATAR_MAX_PX };
}

/** Convenience defaults for portfolio / post media. */
export function mediaUploadOptions(): SaveUploadOptions {
  return { maxDimension: MEDIA_MAX_PX };
}

export class UploadError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "UploadError";
    this.status = status;
  }
}

function guessExt(mime: string) {
  if (mime.includes("png")) return ".png";
  if (mime.includes("jpeg") || mime.includes("jpg")) return ".jpg";
  if (mime.includes("webp")) return ".webp";
  if (mime.includes("gif")) return ".gif";
  if (mime.includes("mp4")) return ".mp4";
  if (mime.includes("webm")) return ".webm";
  return "";
}
