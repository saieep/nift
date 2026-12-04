import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

export function uploadRoot() {
  return path.join(process.cwd(), process.env.UPLOAD_DIR || "uploads");
}

export async function saveUpload(file: File, subdir = "portfolio") {
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = path.extname(file.name) || guessExt(file.type);
  const rel = path.join(subdir, `${randomUUID()}${ext}`);
  const full = path.join(uploadRoot(), rel);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, bytes);
  return { path: rel.replace(/\\/g, "/"), mimeType: file.type || "application/octet-stream" };
}

function guessExt(mime: string) {
  if (mime.includes("png")) return ".png";
  if (mime.includes("jpeg") || mime.includes("jpg")) return ".jpg";
  if (mime.includes("webp")) return ".webp";
  if (mime.includes("mp4")) return ".mp4";
  if (mime.includes("webm")) return ".webm";
  return "";
}

export function isImageMime(mime: string) {
  return mime.startsWith("image/");
}

export function isVideoMime(mime: string) {
  return mime.startsWith("video/");
}
