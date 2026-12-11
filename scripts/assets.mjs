import sharp from "sharp";
import { mkdir, copyFile, readFile, writeFile } from "node:fs/promises";
await mkdir("public/images", { recursive: true });
await mkdir("public/brand", { recursive: true });
await copyFile(
  "assets/brand/olimpus-logo-original.webp",
  "public/brand/olimpus-logo-original.webp",
);
const manifest = JSON.parse(await readFile("ASSETS_MANIFEST.json", "utf8"));
await sharp("assets/brand/olimpus-logo-transparent.png").resize(300,300).webp({quality:95}).toFile("public/brand/olimpus-logo-transparent.webp");
for (const asset of manifest.assets) {
  asset.focal_point = "50% 50%";
  if (!asset.path.includes("/photos/")) continue;
  const name = asset.path.split("/").pop().replace(".jpg", "");
  const sizes = asset.width === 624 ? [360, 624] : [480, 800, 1200];
  asset.variants = [];
  for (const width of sizes) {
    const path = `public/images/${name}-${width}.webp`;
    const info = await sharp(asset.path)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(path);
    asset.variants.push({
      path,
      width: info.width,
      height: info.height,
      bytes: info.size,
    });
  }
}
await writeFile(
  "ASSETS_MANIFEST.json",
  JSON.stringify(manifest, null, 2) + "\n",
);
const couple = await sharp("assets/photos/casamento-gustavo-rafa-01.jpg")
  .resize(420, 560, { fit: "contain" })
  .toBuffer();
const logo = await sharp("assets/brand/olimpus-logo-original.webp")
  .resize(150, 150)
  .toBuffer();
const svg = Buffer.from(
  `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="630" fill="#0b0b0d"/><text x="65" y="330" font-family="Georgia" font-size="52" fill="#f5f3ef">Cada grande momento</text><text x="65" y="397" font-family="Georgia" font-size="52" fill="#f5f3ef">merece cuidado.</text><text x="68" y="477" font-family="Arial" font-size="20" fill="#d4d2cf">Assessoria e cerimonial · Brasília</text></svg>`,
);
await sharp(svg)
  .composite([
    { input: couple, left: 735, top: 35 },
    { input: logo, left: 65, top: 70 },
  ])
  .jpeg({ quality: 88 })
  .toFile("public/images/og-olimpus.jpg");
console.log(
  "Imagens responsivas e Open Graph gerados. Originais preservados em assets/.",
);
