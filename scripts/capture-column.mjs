import { chromium } from "playwright";
import sharp from "sharp";
import { copyFile, mkdir } from "node:fs/promises";
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 2,
  });
  await page.goto("http://127.0.0.1:3000");
  await page.locator("canvas").waitFor({ state: "visible" });
  await page.addStyleTag({
    content: ".hero .column-art{width:320px!important;height:384px!important}",
  });
  await page.waitForTimeout(1500);
  const png = await page
    .locator("canvas")
    .evaluate((canvas) => canvas.toDataURL("image/png"));
  const buffer = Buffer.from(png.split(",")[1], "base64");
  const alpha = await sharp(buffer).extractChannel("alpha").raw().toBuffer();
  if (alpha[0] !== 0 || !alpha.includes(255)) {
    throw new Error(
      "A cena precisa ter uma coluna visível e fundo transparente.",
    );
  }
  await sharp(buffer)
    .resize(300, 360)
    .webp({ quality: 92 })
    .toFile("public/images/column-static.webp");
  await mkdir("out/images", { recursive: true });
  await copyFile(
    "public/images/column-static.webp",
    "out/images/column-static.webp",
  );
  console.log("Fallback estático gerado a partir da cena Three.js.");
} finally {
  await browser.close();
}
