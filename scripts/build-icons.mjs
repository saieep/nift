import fs from "fs";
import path from "path";
import sharp from "sharp";
import toIco from "to-ico";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const svgPath = path.join(root, "public/brand/nift-crew-logo.svg");
const svg = fs.readFileSync(svgPath);

async function png(size, out, { maskable = false } = {}) {
  let pipeline = sharp(svg).resize(size, size);
  if (maskable) {
    // Safe-zone padding for maskable icons (~20%)
    const pad = Math.round(size * 0.1);
    const inner = size - pad * 2;
    const innerBuf = await sharp(svg).resize(inner, inner).png().toBuffer();
    pipeline = sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: { r: 26, g: 22, b: 53, alpha: 1 },
      },
    }).composite([{ input: innerBuf, left: pad, top: pad }]);
  }
  await pipeline.png().toFile(out);
  console.log("wrote", path.relative(root, out));
}

async function main() {
  await fs.promises.mkdir(path.join(root, "public/icons"), { recursive: true });
  await png(192, path.join(root, "public/icons/icon-192.png"));
  await png(512, path.join(root, "public/icons/icon-512.png"));
  await png(192, path.join(root, "public/icons/icon-192-maskable.png"), { maskable: true });
  await png(512, path.join(root, "public/icons/icon-512-maskable.png"), { maskable: true });

  const favSizes = [16, 32, 48];
  const favPngs = await Promise.all(
    favSizes.map((s) => sharp(svg).resize(s, s).png().toBuffer())
  );
  const ico = await toIco(favPngs);
  const favPath = path.join(root, "src/app/favicon.ico");
  fs.writeFileSync(favPath, ico);
  console.log("wrote", path.relative(root, favPath));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
