import fs from "fs";
import path from "path";
import sharp from "sharp";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcRoot = "/opt/cursor/artifacts/assets";
const outAvatars = path.join(root, "public/seed/avatars");
const outPortfolio = path.join(root, "public/seed/portfolio");

async function optimize(src, dest, size) {
  await sharp(src)
    .rotate()
    .resize(size, size, { fit: "cover", position: "attention" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(dest);
  const st = fs.statSync(dest);
  console.log(`${path.basename(dest)} ${(st.size / 1024).toFixed(1)}KB`);
}

async function optimizePortfolio(src, dest, maxEdge) {
  await sharp(src)
    .rotate()
    .resize({ width: maxEdge, height: maxEdge, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(dest);
  const st = fs.statSync(dest);
  console.log(`${path.basename(dest)} ${(st.size / 1024).toFixed(1)}KB`);
}

async function main() {
  fs.mkdirSync(outAvatars, { recursive: true });
  fs.mkdirSync(outPortfolio, { recursive: true });

  const avatars = fs
    .readdirSync(srcRoot)
    .filter((f) => f.startsWith("avatar-") && f.endsWith(".jpg"))
    .sort();
  for (const f of avatars) {
    await optimize(path.join(srcRoot, f), path.join(outAvatars, f), 512);
  }

  const portfolio = fs
    .readdirSync(srcRoot)
    .filter((f) => f.startsWith("portfolio-") && f.endsWith(".jpg"))
    .sort();
  for (const f of portfolio) {
    await optimizePortfolio(path.join(srcRoot, f), path.join(outPortfolio, f), 1200);
  }

  console.log(`Avatars: ${avatars.length}, portfolio: ${portfolio.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
